import type { AppState } from '@/context/reducer';
import { overallRating } from '@/domain/rating';
import type { ValidationRequest } from '@/types/admin';
import type { AdminActivity, AdminStats, AdminUserRow, ReportItem, Review } from '@/types/skillswap';
import { one, rows, type Db } from './db';
import { today } from './ledger';
import { allSessions } from './sessions';

const MONTHS = ['Janv.', 'Févr.', 'Mars', 'Avr.', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.'];

const growth = (now: number, before: number): number => (before ? Math.round(((now - before) / before) * 1000) / 10 : 0);

const monthly = async (db: Db): Promise<AdminStats['monthly']> => {
  const list = await rows<{ month: string; sessions: number; hours: number }>(db, `
    SELECT to_char(m, 'YYYY-MM') AS month, count(s.id)::int AS sessions, coalesce(sum(s.hours), 0)::real AS hours
    FROM generate_series(date_trunc('month', $1::date) - interval '5 months', date_trunc('month', $1::date), interval '1 month') m
    LEFT JOIN tutoring_sessions s ON s.status = 'completed' AND date_trunc('month', s.date) = m GROUP BY m ORDER BY m`, [today()]);
  return list.map((r) => ({ ...r, month: MONTHS[Number(r.month.slice(5)) - 1]! }));
};

// Compare les 30 derniers jours aux 30 précédents, chaque valeur étant un total cumulé.
const totals = async (db: Db) =>
  (await one<Record<'students' | 'studentsBefore' | 'sessions' | 'sessionsBefore' | 'coins' | 'coinsBefore', number>>(db, `
    SELECT (SELECT count(*)::int FROM users WHERE role = 'student') AS students,
      (SELECT count(*)::int FROM users WHERE role = 'student' AND joined_at < $1::date - 30) AS "studentsBefore",
      (SELECT count(*)::int FROM tutoring_sessions WHERE status = 'completed') AS sessions,
      (SELECT count(*)::int FROM tutoring_sessions WHERE status = 'completed' AND date < $1::date - 30) AS "sessionsBefore",
      (SELECT coalesce(sum(amount), 0)::int FROM transactions WHERE amount > 0) AS coins,
      (SELECT coalesce(sum(amount), 0)::int FROM transactions WHERE amount > 0 AND date < $1::date - 30) AS "coinsBefore"`, [today()]))!;

const activities = (db: Db): Promise<AdminActivity[]> =>
  rows(db, `
    SELECT id, type, message, actor, floor(extract(epoch FROM now() - at) / 60)::int AS "minutesAgo" FROM (
      SELECT 'u' || id AS id, 'signup' AS type, 'Nouvelle inscription' AS message, full_name || ' — ' || university AS actor, joined_at AS at FROM users WHERE role = 'student'
      UNION ALL SELECT 's' || s.id, 'session', 'Séance terminée : ' || s.topic, t.short_name || ' & ' || l.short_name, s.updated_at FROM tutoring_sessions s JOIN users t ON t.id = s.tutor_id JOIN users l ON l.id = s.learner_id WHERE s.status = 'completed'
      UNION ALL SELECT 'r' || r.id, 'resource', 'Ressource déposée : ' || r.title, u.short_name, r.created_at FROM resources r JOIN users u ON u.id = r.author_id
      UNION ALL SELECT 'p' || id, 'report', 'Signalement : ' || reason, target, created_at FROM reports
      UNION ALL SELECT 'v' || r.id, 'review', 'Nouvel avis', a.short_name || ' → ' || t.short_name, r.created_at FROM reviews r JOIN users a ON a.id = r.author_id JOIN users t ON t.id = r.target_id
    ) x ORDER BY at DESC LIMIT 6`);

const stats = async (db: Db): Promise<AdminStats> => {
  const t = await totals(db);
  const reviews = await rows<Review & { recent: boolean }>(db, 'SELECT criteria, created_at >= $1::date - 30 AS recent FROM reviews', [today()]);
  const rating = overallRating(reviews);
  const before = reviews.filter((r) => !r.recent);
  return {
    studentsCount: t.students, studentsTrend: growth(t.students, t.studentsBefore), sessionsDone: t.sessions, sessionsTrend: growth(t.sessions, t.sessionsBefore),
    coinsExchanged: t.coins, coinsTrend: growth(t.coins, t.coinsBefore), globalRating: rating, ratingTrend: before.length ? Math.round((rating - overallRating(before)) * 10) / 10 : 0,
    monthly: await monthly(db), activities: await activities(db),
  };
};

export const adminView = async (db: Db): Promise<Partial<AppState>> => ({
  sessions: await allSessions(db),
  ledger: await rows(db, `SELECT ref || ':' || account AS id, account, ref, kind, date, label, amount FROM transactions WHERE kind = 'session'`),
  users: await rows<AdminUserRow>(db, `
    SELECT u.id, u.full_name AS name, u.initials, u.email, u.university, u.status, to_char(u.joined_at, 'YYYY-MM-DD') AS "joinedAt",
      (SELECT count(*)::int FROM tutoring_sessions s WHERE s.status = 'completed' AND u.id IN (s.tutor_id, s.learner_id)) AS sessions
    FROM users u WHERE u.role = 'student' ORDER BY u.joined_at DESC`),
  reports: await rows<ReportItem>(db, `
    SELECT r.id, r.reason, r.target, u.short_name AS reporter, r.severity, floor(extract(epoch FROM now() - r.created_at) / 60)::int AS "minutesAgo"
    FROM reports r JOIN users u ON u.id = r.reporter_id WHERE NOT r.resolved ORDER BY r.created_at DESC`),
  peerValidations: await rows<ValidationRequest>(db, `
    SELECT s.id, u.short_name AS student, s.name AS skill, s.topic, 'Test de la plateforme réussi' AS proof FROM skills s JOIN users u ON u.id = s.user_id WHERE s.certification_requested`),
  stats: await stats(db),
});
