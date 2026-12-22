import type { Course, CourseProgress, Lesson } from '@/types/courses';
import { rows, type Db } from './db';

type LessonRow = Lesson & { courseId: string; section: string; sectionPosition: number };

export const coursesOf = async (db: Db): Promise<Course[]> => {
  const courses = await rows<Omit<Course, 'sections'>>(db, `
    SELECT c.id, c.title, c.subtitle, c.description, c.objectives, c.topic, c.level, c.author_id AS "authorId", u.short_name AS "authorName", u.initials AS "authorInitials", c.rating,
      (SELECT count(DISTINCT p.user_id)::int FROM lesson_progress p JOIN lessons l ON l.id = p.lesson_id WHERE l.course_id = c.id) AS learners, to_char(c.created_at, 'YYYY-MM-DD') AS "createdAt"
    FROM courses c JOIN users u ON u.id = c.author_id ORDER BY c.created_at DESC`);
  const lessons = await rows<LessonRow>(db, 'SELECT id, course_id AS "courseId", section, section_position AS "sectionPosition", title, seconds, src, preview FROM lessons ORDER BY section_position, position');
  return courses.map((c) => {
    const own = lessons.filter((l) => l.courseId === c.id);
    const positions = [...new Set(own.map((l) => l.sectionPosition))];
    return {
      ...c,
      sections: positions.map((n) => {
        const inSection = own.filter((l) => l.sectionPosition === n);
        return { id: `${c.id}-${n}`, title: inSection[0]!.section, lessons: inSection.map(({ id, title, seconds, src, preview }) => ({ id, title, seconds, src, preview })) };
      }),
    };
  });
};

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
