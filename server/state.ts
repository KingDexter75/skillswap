import type { AppState } from '@/context/reducer';
import { isInstitutionVerified } from '@/domain/institutions';
import { DEFAULT_WEIGHTS, type Weights } from '@/domain/matching';
import { overallRating } from '@/domain/rating';
import { COINS_PER_HOUR } from '@/domain/wallet';
import type { Institution, Topic, ValidationRequest } from '@/types/admin';
import type { ConversationItem, NotificationItem, ResourceItem, Review, Skill, Student, TutoringOffer } from '@/types/skillswap';
import { adminView } from './adminState';
import { coursesOf, progressOf } from './courses';
import { one, rows, type Db } from './db';
import type { Account } from './http';
import { ledgerOf, today } from './ledger';
import { sessionsOf } from './sessions';

type ReviewRow = Review & { targetId: string };
type SkillRow = Skill & { userId: string; list: 'offers' | 'wants' };
type UserRow = Omit<Student, 'verified' | 'rating' | 'reviewsCount' | 'offers' | 'wants' | 'reviews'>;

export const students = async (db: Db, me: string, institutions: Institution[]): Promise<Student[]> => {
  const users = await rows<UserRow>(db, `
    SELECT id, full_name AS "fullName", short_name AS "shortName", initials, CASE WHEN id = $1 THEN email ELSE '' END AS email, university, faculty, field, level, city, bio,
      '/api/files/' || photo_id AS "photoUrl", 'Disponible' AS availability, slots, learning_mode AS "learningMode", to_char(joined_at, 'YYYY-MM-DD') AS "joinedAt"
    FROM users WHERE role = 'student' AND (status = 'Actif' OR id = $1) ORDER BY joined_at`, [me]);
  const skills = await rows<SkillRow>(db, `
    SELECT s.id, s.user_id AS "userId", s.list, s.name, s.topic, s.level, t.icon, s.experience, s.availability, s.mode, s.rate, s.validation, s.certification_requested AS "certificationRequested"
    FROM skills s JOIN topics t ON t.id = s.topic ORDER BY s.position`);
  const reviews = await rows<ReviewRow>(db, `
    SELECT r.id, r.target_id AS "targetId", u.full_name AS author, u.initials AS "authorInitials", r.criteria, r.comment, to_char(r.created_at, 'YYYY-MM-DD') AS date, r.subject
    FROM reviews r JOIN users u ON u.id = r.author_id ORDER BY r.created_at DESC`);
  return users.map((u) => {
    const own = reviews.filter((r) => r.targetId === u.id);
    const list = (name: SkillRow['list']) => skills.filter((s) => s.userId === u.id && s.list === name);
    return { ...u, photoUrl: u.photoUrl ?? undefined, verified: isInstitutionVerified(institutions, u.university), rating: overallRating(own), reviewsCount: own.length, reviews: u.id === me ? own : [], offers: list('offers'), wants: list('wants') };
  });
};

const listingsOf = async (db: Db, people: Student[]): Promise<TutoringOffer[]> => {
  const list = await rows<Omit<TutoringOffer, 'student' | 'institution' | 'availabilityLabel' | 'rate'> & { userId: string }>(db, 'SELECT id, user_id AS "userId", kind, subject, level, mode, description, hours FROM listings ORDER BY created_at DESC');
  return list.flatMap(({ userId, ...l }) => {
    const student = people.find((p) => p.id === userId);
    return student ? [{ ...l, student, institution: student.university, availabilityLabel: student.slots.join(', '), rate: COINS_PER_HOUR }] : [];
  });
};

const conversationsOf = (db: Db, me: string): Promise<ConversationItem[]> =>
  rows(db, `
    SELECT c.id, p.id AS "partnerId", p.short_name AS name, p.initials,
      coalesce((array_agg(coalesce(nullif(m.body, ''), f.name) ORDER BY m.created_at DESC) FILTER (WHERE m.id IS NOT NULL))[1], '') AS "lastMessage",
      floor(extract(epoch FROM now() - coalesce(max(m.created_at), c.created_at)) / 60)::int AS "minutesAgo",
      count(m.id) FILTER (WHERE m.sender_id <> $1 AND m.read_at IS NULL)::int AS unread,
      coalesce(json_agg(json_build_object('id', m.id, 'fromMe', m.sender_id = $1, 'text', m.body, 'time', to_char(m.created_at AT TIME ZONE $2, 'HH24:MI'),
        'attachment', CASE WHEN f.id IS NOT NULL THEN json_build_object('name', f.name, 'size', f.size, 'url', '/api/files/' || f.id,
          'kind', CASE WHEN f.mime LIKE 'image/%' THEN 'image' WHEN f.mime = 'application/pdf' THEN 'pdf' ELSE 'document' END) END) ORDER BY m.created_at) FILTER (WHERE m.id IS NOT NULL), '[]') AS messages
    FROM conversations c JOIN users p ON p.id = CASE WHEN c.user_a = $1 THEN c.user_b ELSE c.user_a END
    LEFT JOIN messages m ON m.conversation_id = c.id LEFT JOIN files f ON f.id = m.file_id
    WHERE $1 IN (c.user_a, c.user_b) GROUP BY c.id, p.id ORDER BY coalesce(max(m.created_at), c.created_at) DESC`, [me, process.env.TZ ?? 'Africa/Douala']);

const notificationsOf = (db: Db, me: string): Promise<NotificationItem[]> =>
  rows(db, `SELECT id, kind, title, body, read, floor(extract(epoch FROM now() - created_at) / 60)::int AS "minutesAgo" FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50`, [me]);

// Un étudiant ne voit pas les ressources des autres tant qu'elles ne sont pas validées.
const resourcesOf = (db: Db, me: Account): Promise<ResourceItem[]> =>
  rows(db, `
    SELECT r.id, r.title, r.subject, u.short_name AS author, r.author_id AS "authorId", r.status, r.file_type AS "fileType", r.pages, r.size_mb AS "sizeMb", r.rating, r.downloads,
      to_char(r.created_at, 'YYYY-MM-DD') AS "uploadedAt", r.description
    FROM resources r JOIN users u ON u.id = r.author_id WHERE r.status = 'approved' OR r.author_id = $1 OR $2 ORDER BY r.created_at DESC`, [me.id, me.role === 'admin']);

// Nombre de jours consécutifs, jusqu'à aujourd'hui, où l'étudiant s'est connecté.
const streakOf = async (db: Db, me: string): Promise<number> => {
  await db.query('INSERT INTO activity_days (user_id, day) VALUES ($1, $2) ON CONFLICT DO NOTHING', [me, today()]);
  const row = await one<{ days: number }>(db, `
    SELECT count(*)::int AS days FROM (SELECT day + (row_number() OVER (ORDER BY day DESC))::int AS run FROM activity_days WHERE user_id = $1) d WHERE run = $2::date + 1`, [me, today()]);
  return row?.days ?? 0;
};

export const leaderboard = (db: Db) =>
  rows<Omit<AppState['leaderboard'][number], 'rating'>>(db, `
    SELECT u.id, u.short_name AS name, u.initials, coalesce(sum(s.hours) FILTER (WHERE s.tutor_id = u.id), 0)::real AS "hoursTaught", count(s.id)::int AS sessions
    FROM users u LEFT JOIN tutoring_sessions s ON s.status = 'completed' AND u.id IN (s.tutor_id, s.learner_id)
    WHERE u.role = 'student' AND u.status = 'Actif' GROUP BY u.id`);

export const stateFor = async (db: Db, me: Account): Promise<AppState> => {
  const institutions = await rows<Institution>(db, 'SELECT id, name, domain, city, status FROM institutions ORDER BY status, name');
  const people = await students(db, me.id, institutions);
  const own = people.find((p) => p.id === me.id);
  const user = (await one<{ profile: AppState['profile']; goals: AppState['goals'] }>(db, `
    SELECT json_build_object('fullName', full_name, 'shortName', short_name, 'initials', initials, 'email', email, 'university', university, 'faculty', faculty, 'field', field, 'level', level, 'city', city, 'bio', bio, 'slots', slots,
      'joinedAt', to_char(joined_at, 'YYYY-MM-DD'), 'photoUrl', '/api/files/' || photo_id) AS profile, json_build_object('teachHours', teach_goal, 'learnHours', learn_goal) AS goals FROM users WHERE id = $1`, [me.id]))!;
  const settings = new Map((await rows<{ key: string; value: unknown }>(db, 'SELECT key, value FROM settings')).map((s) => [s.key, s.value]));
  const state: AppState = {
    userId: me.id, role: me.role, profile: { ...user.profile, photoUrl: user.profile.photoUrl ?? undefined }, goals: user.goals,
    reviews: own?.reviews ?? [], offers: own?.offers ?? [], wants: own?.wants ?? [], peers: people.filter((p) => p.id !== me.id),
    listings: await listingsOf(db, people), sessions: await sessionsOf(db, me.id), ledger: await ledgerOf(db, [me.id]), resources: await resourcesOf(db, me),
    conversations: await conversationsOf(db, me.id), notifications: await notificationsOf(db, me.id), courses: await coursesOf(db), progress: await progressOf(db, me.id),
    topics: await rows<Topic>(db, 'SELECT id, label, icon FROM topics ORDER BY position'), institutions,
    weights: (settings.get('weights') as Weights | undefined) ?? DEFAULT_WEIGHTS, disabledBadges: (settings.get('disabledBadges') as string[] | undefined) ?? [],
    engagement: { referrals: 0, streakDays: await streakOf(db, me.id) },
    leaderboard: (await leaderboard(db)).map((r) => ({ ...r, rating: people.find((p) => p.id === r.id)?.rating ?? 0 })),
    reports: [], peerValidations: [] as ValidationRequest[], users: [], stats: null,
  };
  return me.role === 'admin' ? { ...state, ...(await adminView(db)) } : state;
};
