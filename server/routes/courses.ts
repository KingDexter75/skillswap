import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { checkLessonFile, MAX_LESSON_FILES, MAX_LESSON_SECONDS, validateCourse } from '@/domain/courses';
import { buyCourse, coursePrice } from '@/domain/rewards';
import type { Course, Lesson } from '@/types/courses';
import { commentsPage, openLesson } from '../courses';
import { one, rows, transaction, type Db } from '../db';
import { account, body, fail, integer, newId, oneOf, param, text, type Account, type Context } from '../http';
import { notifyUser, record, requireFunds, today } from '../ledger';
import { ownFile, releaseFiles } from './files';
import { LEVEL } from './profile';

const FILE_URL = '/api/files/';

const attach = async (db: Db, me: Account, lesson: Lesson) => {
  await db.query('DELETE FROM lesson_files WHERE lesson_id = $1', [lesson.id]);
  for (const [i, { id }] of lesson.files.entries()) {
    const file = await ownFile(db, id, me.id);
    const problem = checkLessonFile(file.name, file.size);
    if (problem) throw fail(400, problem);
    await db.query('INSERT INTO lesson_files (lesson_id, file_id, position) VALUES ($1, $2, $3)', [lesson.id, file.id, i]);
  }
};

const saveLessons = async (db: Db, me: Account, c: Course) => {
  const known = new Set((await rows<{ id: string }>(db, 'SELECT id FROM lessons WHERE course_id = $1', [c.id])).map((l) => l.id));
  const lessons = c.sections.flatMap((s, i) => s.lessons.map((lesson, j) => ({ lesson, place: [s.title, i, j, lesson.title, lesson.preview] })));
  await db.query('DELETE FROM lessons WHERE course_id = $1 AND id <> ALL($2)', [c.id, lessons.map(({ lesson }) => lesson.id)]);
  for (const { lesson: l, place } of lessons) {
    // La vidéo d'une leçon déjà publiée ne change pas : sa progression, ses votes et ses gains s'y rapportent.
    if (known.has(l.id)) await db.query('UPDATE lessons SET section = $2, section_position = $3, position = $4, title = $5, preview = $6 WHERE id = $1', [l.id, ...place]);
    else {
      const file = await ownFile(db, l.src.replace(FILE_URL, ''), me.id);
      if (!file.mime.startsWith('video/')) throw fail(400, 'Chaque leçon doit être une vidéo.');
      await db.query('INSERT INTO lessons (id, section, section_position, position, title, preview, course_id, seconds, src, file_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)', [l.id, ...place, c.id, l.seconds, FILE_URL + file.id, file.id]);
    }
    await attach(db, me, l);
  }
};

const saveCourse = async (db: Db, me: Account, c: Course, isNew: boolean) => {
  const problem = validateCourse(c);
  if (problem) throw fail(400, problem);
  if (!(await one(db, 'SELECT 1 FROM topics WHERE id = $1', [c.topic]))) throw fail(400, 'Domaine inconnu.');
  const cover = c.coverUrl ? await ownFile(db, c.coverUrl.replace(FILE_URL, ''), me.id) : null;
  if (cover && !cover.mime.startsWith('image/')) throw fail(400, 'La couverture doit être une image.');
  await db.query(isNew
    ? 'INSERT INTO courses (id, title, subtitle, description, objectives, topic, level, cover_id, author_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)'
    : 'UPDATE courses SET title = $2, subtitle = $3, description = $4, objectives = $5, topic = $6, level = $7, cover_id = $8 WHERE id = $1 AND author_id = $9',
  [c.id, c.title, c.subtitle, c.description, c.objectives, c.topic, c.level, cover?.id, me.id]);
  await saveLessons(db, me, c);
};

const requireOwn = async (db: Db, me: Account, id: string) => {
  if (!(await one(db, 'SELECT 1 FROM courses WHERE id = $1 AND author_id = $2 FOR UPDATE', [id, me.id]))) throw fail(403, 'Seul l’auteur peut modifier ou supprimer cette formation.');
};

const filesOf = async (db: Db, course: string): Promise<string[]> =>
  (await rows<{ id: string }>(db, `
    SELECT cover_id AS id FROM courses WHERE id = $1 AND cover_id IS NOT NULL
    UNION SELECT file_id FROM lessons WHERE course_id = $1 AND file_id IS NOT NULL
    UNION SELECT x.file_id FROM lesson_files x JOIN lessons l ON l.id = x.lesson_id WHERE l.course_id = $1`, [course])).map((f) => f.id);

const changeCourse = async ({ pool, filesDir }: Context, me: Account, id: string, change: (db: Db) => Promise<unknown>) => {
  const unused = await transaction(pool, async (db) => {
    await requireOwn(db, me, id);
    const before = await filesOf(db, id);
    await change(db);
    return releaseFiles(db, before);
  });
  // Après l'enregistrement seulement : une transaction annulée ne rend pas un fichier effacé.
  await Promise.all(unused.map((file) => rm(join(filesDir, file), { force: true })));
};

const buy = async (db: Db, me: Account, id: string) => {
  const c = await one<{ id: string; title: string; authorId: string; seconds: number }>(db, `
    SELECT id, title, author_id AS "authorId", (SELECT coalesce(sum(seconds), 0)::int FROM lessons WHERE course_id = courses.id) AS seconds FROM courses WHERE id = $1 FOR SHARE`, [id]);
  if (!c) throw fail(404, 'Formation introuvable.');
  const price = coursePrice(c.seconds);
  if (c.authorId !== me.id) await requireFunds(db, me.id, price);
  await record(db, [me.id, c.authorId], (ledger) => buyCourse(ledger, c, me.id, today()));
  await notifyUser(db, c.authorId, 'credit', `+${price} SkillCoins`, `${me.shortName} a acheté « ${c.title} ».`);
};

const communityRoutes = ({ app, pool }: Context) => {
  app.put<{ Body: { vote: 'like' | 'dislike' | 'none' } }>('/api/lessons/:id/vote', body({ vote: oneOf('like', 'dislike', 'none') }), async (request) => {
    const [me, id, { vote }] = [account(request).id, param(request), request.body];
    if ((await openLesson(pool, id, me)).authorId === me) throw fail(403, 'Vous ne pouvez pas voter pour votre propre vidéo.');
    if (vote === 'none') await pool.query('DELETE FROM lesson_votes WHERE lesson_id = $1 AND user_id = $2', [id, me]);
    else await pool.query('INSERT INTO lesson_votes (lesson_id, user_id, liked) VALUES ($1, $2, $3) ON CONFLICT (lesson_id, user_id) DO UPDATE SET liked = excluded.liked', [id, me, vote === 'like']);
    return { ok: true };
  });

  app.get<{ Querystring: { page: number } }>('/api/lessons/:id/comments', { schema: { querystring: { type: 'object', properties: { page: { ...integer(1, 10_000), default: 1 } } } } }, (request) => {
    account(request);
    return commentsPage(pool, param(request), request.query.page);
  });

  app.post<{ Body: { id: string; text: string } }>('/api/lessons/:id/comments', body({ id: newId, text: text(1000) }), async (request) => {
    const me = account(request);
    const comment = request.body.text.trim();
    if (!comment) throw fail(400, 'Le commentaire est vide.');
    await transaction(pool, async (db) => {
      const lesson = await openLesson(db, param(request), me.id);
      await db.query('INSERT INTO lesson_comments (id, lesson_id, user_id, body) VALUES ($1, $2, $3, $4)', [request.body.id, param(request), me.id, comment]);
      if (lesson.authorId !== me.id) await notifyUser(db, lesson.authorId, 'message', 'Nouveau commentaire', `${me.shortName} a commenté « ${lesson.title} ».`);
    });
    return { ok: true };
  });

  app.delete('/api/comments/:id', async (request) => {
    const { rowCount } = await pool.query('DELETE FROM lesson_comments WHERE id = $1 AND user_id = $2', [param(request), account(request).id]);
    if (!rowCount) throw fail(404, 'Commentaire introuvable.');
    return { ok: true };
  });
};

const file = { type: 'object', required: ['id'], properties: { id: text(40) } };
// Les vidéos de démonstration sont servies par le site ; une nouvelle vidéo vient toujours d'un envoi.
const src = { type: 'string', pattern: '^/(api/files/[a-f0-9-]{36}|videos/[a-z0-9-]+\\.mp4)$' };
const lesson = { type: 'object', required: ['id', 'title', 'seconds', 'src', 'preview'], properties: { id: text(40), title: text(200), seconds: integer(1, MAX_LESSON_SECONDS), src, preview: { type: 'boolean' }, files: { type: 'array', maxItems: MAX_LESSON_FILES, items: file, default: [] } } };
const section = { type: 'object', required: ['title', 'lessons'], properties: { title: text(120), lessons: { type: 'array', maxItems: 100, items: lesson } } };
const course = {
  title: text(80), subtitle: text(120, 0), description: text(1000), objectives: { type: 'array', maxItems: 20, items: text(600) }, topic: text(60), level: LEVEL,
  coverUrl: { type: 'string', pattern: '^/api/files/[a-f0-9-]{36}$' }, sections: { type: 'array', maxItems: 50, items: section },
};

export const courseRoutes = (context: Context) => {
  const { app, pool } = context;
  communityRoutes(context);

  app.post<{ Body: Course }>('/api/courses', body({ id: newId, ...course }, ['coverUrl']), async (request) => {
    await transaction(pool, (db) => saveCourse(db, account(request), request.body, true));
    return { ok: true };
  });

  app.put<{ Body: Omit<Course, 'id'> }>('/api/courses/:id', body(course, ['coverUrl']), async (request) => {
    const [me, id] = [account(request), param(request)];
    await changeCourse(context, me, id, (db) => saveCourse(db, me, { ...request.body, id }, false));
    return { ok: true };
  });

  app.post('/api/courses/:id/purchase', async (request) => {
    await transaction(pool, (db) => buy(db, account(request), param(request)));
    return { ok: true };
  });

  app.delete('/api/courses/:id', async (request) => {
    const id = param(request);
    await changeCourse(context, account(request), id, (db) => db.query('DELETE FROM courses WHERE id = $1', [id]));
    return { ok: true };
  });
};
