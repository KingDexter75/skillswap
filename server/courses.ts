import type { Course, CourseProgress, Lesson, LessonComment } from '@/types/courses';
import type { Page } from '@/types/skillswap';
import { pageOf } from './adminLists';
import { one, rows, type Db } from './db';
import { fail } from './http';

type LessonRow = Lesson & { courseId: string; section: string; sectionPosition: number };

export const coursesOf = async (db: Db): Promise<Course[]> => {
  const courses = await rows<Omit<Course, 'sections'>>(db, `
    SELECT c.id, c.title, c.subtitle, c.description, c.objectives, c.topic, c.level, c.author_id AS "authorId", u.short_name AS "authorName", u.initials AS "authorInitials", '/api/files/' || c.cover_id AS "coverUrl",
      (SELECT count(DISTINCT p.user_id)::int FROM lesson_progress p JOIN lessons l ON l.id = p.lesson_id WHERE l.course_id = c.id) AS learners, to_char(c.created_at, 'YYYY-MM-DD') AS "createdAt"
    FROM courses c JOIN users u ON u.id = c.author_id ORDER BY c.created_at DESC`);
  const lessons = await rows<LessonRow>(db, `
    SELECT l.id, l.course_id AS "courseId", l.section, l.section_position AS "sectionPosition", l.title, l.seconds, l.src, l.preview,
      (SELECT count(*)::int FROM lesson_votes v WHERE v.lesson_id = l.id AND v.liked) AS likes, (SELECT count(*)::int FROM lesson_votes v WHERE v.lesson_id = l.id AND NOT v.liked) AS dislikes,
      coalesce((SELECT json_agg(json_build_object('id', f.id, 'name', f.name, 'size', f.size) ORDER BY x.position) FROM lesson_files x JOIN files f ON f.id = x.file_id WHERE x.lesson_id = l.id), '[]') AS files
    FROM lessons l ORDER BY l.section_position, l.position`);
  return courses.map((c) => {
    const own = lessons.filter((l) => l.courseId === c.id);
    const positions = [...new Set(own.map((l) => l.sectionPosition))];
    return {
      ...c,
      coverUrl: c.coverUrl ?? undefined,
      sections: positions.map((n) => {
        const inSection = own.filter((l) => l.sectionPosition === n);
        return { id: `${c.id}-${n}`, title: inSection[0]!.section, lessons: inSection.map(({ id, title, seconds, src, preview, likes, dislikes, files }) => ({ id, title, seconds, src, preview, likes, dislikes, files })) };
      }),
    };
  });
};

/** $2 a-t-il droit à la leçon `l` de la formation `c` ? Aperçu gratuit, auteur ou acheteur. */
export const CAN_WATCH = `(l.preview OR c.author_id = $2 OR EXISTS (SELECT 1 FROM transactions WHERE account = $2 AND ref = 'purchase:' || c.id || ':' || $2))`;

export const openLesson = async (db: Db, id: string, me: string): Promise<{ title: string; authorId: string }> => {
  const l = await one<{ title: string; authorId: string; open: boolean }>(db, `
    SELECT l.title, c.author_id AS "authorId", ${CAN_WATCH} AS open FROM lessons l JOIN courses c ON c.id = l.course_id WHERE l.id = $1`, [id, me]);
  if (!l) throw fail(404, 'Vidéo introuvable.');
  if (!l.open) throw fail(403, 'Achetez d’abord cette formation.');
  return l;
};

export const votesOf = async (db: Db, userId: string): Promise<Record<string, boolean>> =>
  Object.fromEntries((await rows<{ id: string; liked: boolean }>(db, 'SELECT lesson_id AS id, liked FROM lesson_votes WHERE user_id = $1', [userId])).map((v) => [v.id, v.liked]));

export const commentsPage = (db: Db, lesson: string, page: number): Promise<Page<LessonComment>> =>
  pageOf(db, `
    SELECT c.id, c.user_id AS "authorId", u.full_name AS author, u.initials AS "authorInitials", c.body AS text, to_char(c.created_at, 'YYYY-MM-DD') AS date, count(*) OVER ()::int AS total
    FROM lesson_comments c JOIN users u ON u.id = c.user_id WHERE c.lesson_id = $1 ORDER BY c.created_at DESC, c.id`, [lesson], page);

export const progressOf = async (db: Db, userId: string): Promise<Record<string, CourseProgress>> => {
  const list = await rows<{ courseId: string; lessonId: string; completed: boolean; seconds: number }>(db, `
    SELECT l.course_id AS "courseId", p.lesson_id AS "lessonId", p.completed, p.seconds FROM lesson_progress p JOIN lessons l ON l.id = p.lesson_id WHERE p.user_id = $1 ORDER BY p.updated_at`, [userId]);
  const progress: Record<string, CourseProgress> = {};
  for (const r of list) {
    const p = (progress[r.courseId] ??= { completed: [], positions: {} });
    if (r.completed) p.completed.push(r.lessonId);
    if (r.seconds) p.positions[r.lessonId] = r.seconds;
    p.lastLessonId = r.lessonId;
  }
  return progress;
};
