import type { AdminSessionRow, AdminUserRow, Page } from '@/types/skillswap';
import { rows, type Db } from './db';

const PAGE_SIZE = 20;

// Le total est compté avant LIMIT : une seule requête donne la page et le nombre de lignes.
export const pageOf = async <T>(db: Db, sql: string, params: unknown[], page: number): Promise<Page<T>> => {
  const list = await rows<T & { total: number }>(db, `${sql} LIMIT ${PAGE_SIZE} OFFSET $${params.length + 1}`, [...params, (page - 1) * PAGE_SIZE]);
  const total = list[0]?.total ?? 0;
  return { items: list, total, pages: Math.ceil(total / PAGE_SIZE) };
};

export const usersPage = (db: Db, q: string, status: string, page: number) =>
  pageOf<AdminUserRow>(db, `
    SELECT u.id, u.full_name AS name, u.initials, '/api/files/' || u.photo_id AS "photoUrl", u.email, u.university, u.status, to_char(u.joined_at, 'YYYY-MM-DD') AS "joinedAt", count(*) OVER ()::int AS total,
      (SELECT count(*)::int FROM tutoring_sessions s WHERE s.status = 'completed' AND (s.tutor_id = u.id OR s.learner_id = u.id)) AS sessions
    FROM users u WHERE u.role = 'student' AND ($2 = '' OR u.status = $2) AND strpos(lower(concat_ws(' ', u.full_name, u.email, u.university)), lower($1)) > 0
    ORDER BY u.joined_at DESC, u.id`, [q.trim(), status], page);

export const sessionsPage = (db: Db, disputed: boolean, page: number) =>
  pageOf<AdminSessionRow>(db, `
    SELECT s.id, s.subject, s.topic, s.date, s.start_time AS "startTime", s.end_time AS "endTime", s.hours, s.status, t.short_name || ' · ' || l.short_name AS participants, count(*) OVER ()::int AS total,
      EXISTS (SELECT 1 FROM transactions x WHERE x.kind = 'session' AND x.ref = s.id) AS paid
    FROM tutoring_sessions s JOIN users t ON t.id = s.tutor_id JOIN users l ON l.id = s.learner_id
    WHERE NOT $1 OR s.status = 'disputed' ORDER BY s.date DESC, s.start_time DESC, s.id`, [disputed], page);
