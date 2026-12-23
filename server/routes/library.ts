import { join } from 'node:path';
import { MAX_LESSON_SECONDS } from '@/domain/courses';
import { buyResource, FULL_VIEW_RATIO, hasBought, resourcePrice, rewardView } from '@/domain/rewards';
import { openLesson } from '../courses';
import { one, transaction, type Db } from '../db';
import { examine, fingerprint, type Fingerprint } from '../duplicates';
import { account, body, fail, newId, param, text, type Account, type Context } from '../http';
import { ledgerOf, notifyUser, payPublication, record, requireFunds, today } from '../ledger';
import { countPages } from '../pages';
import { extension, ownFile, sendFile, type StoredFile } from './files';

interface ResourceRow { id: string; authorId: string; title: string; pages: number; status: string; fileId: string | null; description: string }

const resource = async (db: Db, id: string): Promise<ResourceRow> => {
  const r = await one<ResourceRow>(db, 'SELECT id, author_id AS "authorId", title, pages, status, file_id AS "fileId", description FROM resources WHERE id = $1', [id]);
  if (!r) throw fail(404, 'Ressource introuvable.');
  return r;
};

interface NewResource { id: string; authorId: string; fileId: string; title: string; subject: string; description: string; type: string; pages: number; sizeMb: number }

const publish = async (db: Db, r: NewResource, print: Fingerprint) => {
  // Deux copies envoyées au même instant se croiraient toutes deux nouvelles.
  await db.query(`SELECT pg_advisory_xact_lock(hashtext('resources'))`);
  const { status, note } = await examine(db, print);
  await db.query(`INSERT INTO resources (id, author_id, file_id, title, subject, description, file_type, pages, size_mb, status, note, digest, prints)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`, [r.id, r.authorId, r.fileId, r.title, r.subject, r.description, r.type, r.pages, r.sizeMb, status, note, print.digest, print.prints]);
  if (status === 'approved') await payPublication(db, r);
};

const buy = async (db: Db, me: Account, id: string) => {
  const r = await resource(db, id);
  if (r.status !== 'approved') throw fail(409, 'Cette ressource n’est pas encore validée.');
  if (r.authorId !== me.id) await requireFunds(db, me.id, resourcePrice(r.pages));
  await record(db, [me.id, r.authorId], (ledger) => buyResource(ledger, r, me.id, today()));
  await notifyUser(db, r.authorId, 'credit', `+${resourcePrice(r.pages)} SkillCoins`, `${me.shortName} a obtenu « ${r.title} ».`);
};

// Le temps lu est déclaré par le navigateur : on exige aussi qu'il ait pu s'écouler, même en lecture accélérée à 2x.
const MAX_SPEED = 2;
const SAVE_DELAY_SECONDS = 6;

const viewLesson = async (db: Db, me: Account, id: string, played: number): Promise<boolean> => {
  await openLesson(db, id, me.id);
  const l = (await one<{ id: string; title: string; seconds: number; authorId: string; elapsed: number }>(db, `
    SELECT l.id, l.title, l.seconds, c.author_id AS "authorId", coalesce(extract(epoch FROM now() - p.started_at), -1)::real AS elapsed
    FROM lessons l JOIN courses c ON c.id = l.course_id LEFT JOIN lesson_progress p ON p.lesson_id = l.id AND p.user_id = $2 WHERE l.id = $1`, [id, me.id]))!;
  const needed = Math.max(0, (l.seconds * FULL_VIEW_RATIO) / MAX_SPEED - SAVE_DELAY_SECONDS);
  // Revoir une vidéo n'est pas une erreur : la vue n'est simplement pas payée une seconde fois.
  if (l.elapsed < needed || !rewardView(await ledgerOf(db, [l.authorId]), l, l.authorId, me.id, played, today()).ok) return false;
  await record(db, [l.authorId], (ledger) => rewardView(ledger, l, l.authorId, me.id, played, today()));
  return true;
};

const lessonRoutes = ({ app, pool }: Context) => {
  app.put<{ Body: { seconds: number } }>('/api/lessons/:id/position', body({ seconds: { type: 'number', minimum: 0, maximum: MAX_LESSON_SECONDS } }), async (request) => {
    await openLesson(pool, param(request), account(request).id);
    await pool.query(
      `INSERT INTO lesson_progress (user_id, lesson_id, seconds) SELECT $1, id, $3 FROM lessons WHERE id = $2
       ON CONFLICT (user_id, lesson_id) DO UPDATE SET seconds = excluded.seconds, updated_at = now()`, [account(request).id, param(request), request.body.seconds]);
    return { ok: true };
  });

  app.post('/api/lessons/:id/completion', async (request) => {
    await openLesson(pool, param(request), account(request).id);
    await pool.query(
      `INSERT INTO lesson_progress (user_id, lesson_id, completed) SELECT $1, id, true FROM lessons WHERE id = $2
       ON CONFLICT (user_id, lesson_id) DO UPDATE SET completed = true, updated_at = now()`, [account(request).id, param(request)]);
    return { ok: true };
  });

  app.post<{ Body: { played: number } }>('/api/lessons/:id/view', body({ played: { type: 'number', minimum: 0 } }), async (request) => {
    return { rewarded: await transaction(pool, (db) => viewLesson(db, account(request), param(request), request.body.played)) };
  });
};

export const libraryRoutes = (context: Context) => {
  const { app, pool, filesDir } = context;
  lessonRoutes(context);

  app.post<{ Body: { id: string; fileId: string; title: string; subject: string; description: string } }>('/api/resources', body({
    id: newId, fileId: text(40), title: text(200), subject: text(60), description: text(1000),
  }), async (request) => {
    const r = request.body;
    const me = account(request).id;
    const file = await ownFile(pool, r.fileId, me);
    const type = extension(file.name).toUpperCase();
    if (!['PDF', 'DOC', 'DOCX', 'TXT', 'PPTX', 'XLSX'].includes(type)) throw fail(400, 'Format de document non pris en charge.');
    const path = join(filesDir, file.id);
    const pages = await countPages(path, extension(file.name));
    const print = await fingerprint(path, extension(file.name));
    await transaction(pool, (db) => publish(db, { ...r, authorId: me, type, pages, sizeMb: Math.max(0.1, file.size / 1_048_576) }, print));
    return { ok: true };
  });

  app.post('/api/resources/:id/purchase', async (request) => {
    await transaction(pool, (db) => buy(db, account(request), param(request)));
    return { ok: true };
  });

  app.get('/api/resources/:id/file', async (request, reply) => {
    const me = account(request);
    const r = await resource(pool, param(request));
    if (r.authorId !== me.id && me.role !== 'admin' && !hasBought(await ledgerOf(pool, [me.id]), r.id, me.id)) throw fail(403, 'Obtenez d’abord cette ressource.');
    if (me.role !== 'admin') await pool.query('UPDATE resources SET downloads = downloads + 1 WHERE id = $1', [r.id]);
    const file = r.fileId && (await one<StoredFile>(pool, 'SELECT id, name, mime, size::int FROM files WHERE id = $1', [r.fileId]));
    if (file) return sendFile(reply, file);
    // Les ressources de démonstration n'ont pas de fichier déposé.
    return reply.header('Content-Type', 'text/plain; charset=utf-8').header('Content-Disposition', "attachment; filename*=UTF-8''exemple.txt").send(`${r.title}\n\n${r.description}\n\n(Fichier de démonstration SkillSwap)`);
  });

};
