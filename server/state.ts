import type { Personal } from '@/lib/state';
import type { NotificationItem, Review } from '@/types/skillswap';
import { adminView } from './adminState';
import { resourcesOf, skillsOf } from './catalog';
import { conversationsOf } from './conversations';
import { progressOf, votesOf } from './courses';
import { one, rows, type Db } from './db';
import type { Account } from './http';
import { ledgerOf, today } from './ledger';
import { sessionsOf } from './sessions';

const reviewsOf = (db: Db, me: string): Promise<Review[]> =>
  rows(db, `
    SELECT r.id, u.full_name AS author, u.initials AS "authorInitials", r.criteria, r.comment, to_char(r.created_at, 'YYYY-MM-DD') AS date, r.subject
    FROM reviews r JOIN users u ON u.id = r.author_id WHERE r.target_id = $1 ORDER BY r.created_at DESC`, [me]);

const notificationsOf = (db: Db, me: string): Promise<NotificationItem[]> =>
  rows(db, `SELECT id, kind, title, body, read, floor(extract(epoch FROM now() - created_at) / 60)::int AS "minutesAgo" FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50`, [me]);

// Nombre de jours consécutifs, jusqu'à aujourd'hui, où l'étudiant s'est connecté.
const streakOf = async (db: Db, me: string): Promise<number> => {
  await db.query('INSERT INTO activity_days (user_id, day) VALUES ($1, $2) ON CONFLICT DO NOTHING', [me, today()]);
  const row = await one<{ days: number }>(db, `
    SELECT count(*)::int AS days FROM (SELECT day + (row_number() OVER (ORDER BY day DESC))::int AS run FROM activity_days WHERE user_id = $1) d WHERE run = $2::date + 1`, [me, today()]);
  return row?.days ?? 0;
};

const profileOf = async (db: Db, me: string) =>
  (await one<Pick<Personal, 'profile' | 'goals'>>(db, `
    SELECT json_build_object('fullName', full_name, 'shortName', short_name, 'initials', initials, 'email', email, 'university', university, 'faculty', faculty, 'field', field, 'level', level, 'city', city, 'bio', bio, 'slots', slots,
      'joinedAt', to_char(joined_at, 'YYYY-MM-DD'), 'photoUrl', '/api/files/' || photo_id) AS profile, json_build_object('teachHours', teach_goal, 'learnHours', learn_goal) AS goals FROM users WHERE id = $1`, [me]))!;

export const personalState = async (db: Db, me: Account): Promise<Personal> => {
  const [user, reviews, skills, sessions, ledger, resources, conversations, notifications, progress, votes, streakDays, admin] = await Promise.all([
    profileOf(db, me.id), reviewsOf(db, me.id), skillsOf(db, me.id), sessionsOf(db, me.id), ledgerOf(db, [me.id]),
    // En plus des siennes : celles qu'on a payées puis qui ont été retirées, et pour l'administrateur celles à valider.
    resourcesOf(db, `r.author_id = $1 OR ($2 AND r.status <> 'approved')
      OR (r.status = 'rejected' AND EXISTS (SELECT 1 FROM transactions WHERE account = $1 AND ref = 'purchase:' || r.id || ':' || $1))`, [me.id, me.role === 'admin']),
    conversationsOf(db, me.id), notificationsOf(db, me.id), progressOf(db, me.id), votesOf(db, me.id), streakOf(db, me.id),
    me.role === 'admin' ? adminView(db) : { reports: [], stats: null },
  ]);
  return {
    userId: me.id, role: me.role, profile: { ...user.profile, photoUrl: user.profile.photoUrl ?? undefined }, goals: user.goals, engagement: { referrals: 0, streakDays },
    offers: skills.filter((s) => s.list === 'offers'), wants: skills.filter((s) => s.list === 'wants'),
    reviews, sessions, ledger, resources, conversations, notifications, progress, votes, ...admin,
  };
};
