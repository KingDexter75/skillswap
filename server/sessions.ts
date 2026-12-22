import type { SessionItem } from '@/types/skillswap';
import { rows, type Db } from './db';

const SELECT = `
  SELECT s.id, s.subject, s.topic, s.icon, s.tutor_id AS "tutorId", s.learner_id AS "learnerId", s.requested_by AS "requestedBy",
    s.date, s.start_time AS "startTime", s.end_time AS "endTime", s.mode, s.location, s.hours, s.status, s.notes,
    json_build_object('tutor', s.tutor_validated, 'learner', s.learner_validated) AS "validatedBy",
    p.id AS "partnerId", p.short_name AS "partnerName", p.initials AS "partnerInitials", r.criteria AS "myRating"
  FROM tutoring_sessions s
  JOIN users p ON p.id = CASE WHEN s.tutor_id = $1 THEN s.learner_id ELSE s.tutor_id END
  LEFT JOIN reviews r ON r.session_id = s.id AND r.author_id = $1`;

export const sessionsOf = (db: Db, userId: string): Promise<SessionItem[]> =>
  rows(db, `${SELECT} WHERE $1 IN (s.tutor_id, s.learner_id) ORDER BY s.date DESC, s.start_time DESC`, [userId]);

export const allSessions = (db: Db): Promise<SessionItem[]> =>
  rows(db, `
    SELECT x.*, t.short_name || ' · ' || l.short_name AS "partnerName"
    FROM (${SELECT}) x JOIN users t ON t.id = x."tutorId" JOIN users l ON l.id = x."learnerId"
    ORDER BY x.date DESC, x."startTime" DESC`, ['']);

// Le verrou évite que deux clics simultanés fassent avancer deux fois la même séance.
export const lockSession = async (db: Db, id: string, userId: string): Promise<SessionItem | undefined> => {
  await db.query('SELECT 1 FROM tutoring_sessions WHERE id = $1 FOR UPDATE', [id]);
  return (await rows<SessionItem>(db, `${SELECT} WHERE s.id = $2`, [userId, id]))[0];
};
