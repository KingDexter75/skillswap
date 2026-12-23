import type pg from 'pg';
import { isInstitutionVerified } from '@/domain/institutions';
import { DEFAULT_WEIGHTS, type Weights } from '@/domain/matching';
import { overallRating } from '@/domain/rating';
import type { Catalog } from '@/lib/state';
import type { Institution, Topic } from '@/types/admin';
import type { ResourceItem, Review, Skill, Student } from '@/types/skillswap';
import { coursesOf } from './courses';
import { rows, type Db } from './db';
import { tag, type Tagged } from './http';

type SkillRow = Skill & { userId: string; list: 'offers' | 'wants' };
type UserRow = Omit<Student, 'verified' | 'rating' | 'reviewsCount' | 'offers' | 'wants' | 'reviews'>;

const groupBy = <T>(list: T[], key: (item: T) => string): Map<string, T[]> => {
  const groups = new Map<string, T[]>();
  for (const item of list) {
    const group = groups.get(key(item));
    if (group) group.push(item);
    else groups.set(key(item), [item]);
  }
  return groups;
};

export const skillsOf = (db: Db, userId?: string): Promise<SkillRow[]> =>
  rows(db, `
    SELECT s.id, s.user_id AS "userId", s.list, s.name, s.topic, s.level, t.icon, s.experience, s.availability, s.mode, s.rate, s.validation
    FROM skills s JOIN topics t ON t.id = s.topic WHERE $1::text IS NULL OR s.user_id = $1 ORDER BY s.position`, [userId]);

// Les emails restent vides : ce catalogue est lu par tous les étudiants.
const studentsOf = async (db: Db, institutions: Institution[]): Promise<Student[]> => {
  const [users, skills, reviews] = await Promise.all([
    rows<UserRow>(db, `
      SELECT id, full_name AS "fullName", short_name AS "shortName", initials, '' AS email, university, faculty, field, level, city, bio,
        '/api/files/' || photo_id AS "photoUrl", 'Disponible' AS availability, slots, learning_mode AS "learningMode", to_char(joined_at, 'YYYY-MM-DD') AS "joinedAt"
      FROM users WHERE role = 'student' AND status = 'Actif' ORDER BY joined_at`),
    skillsOf(db),
    rows<Pick<Review, 'criteria'> & { targetId: string }>(db, 'SELECT target_id AS "targetId", criteria FROM reviews'),
  ]);
  const skillsByUser = groupBy(skills, (s) => s.userId);
  const reviewsByUser = groupBy(reviews, (r) => r.targetId);
  return users.map((u) => {
    const own = reviewsByUser.get(u.id) ?? [];
    const list = (name: SkillRow['list']) => (skillsByUser.get(u.id) ?? []).filter((s) => s.list === name);
    // Seul un étudiant dont la compétence est certifiée est proposé comme formateur.
    return { ...u, photoUrl: u.photoUrl ?? undefined, verified: isInstitutionVerified(institutions, u.university), rating: overallRating(own), reviewsCount: own.length, reviews: [], offers: list('offers').filter((s) => s.validation === 'certified'), wants: list('wants') };
  });
};

export const resourcesOf = (db: Db, where: string, params: unknown[] = []): Promise<ResourceItem[]> =>
  rows(db, `
    SELECT r.id, r.title, r.subject, u.short_name AS author, r.author_id AS "authorId", r.status, r.file_type AS "fileType", r.pages, r.size_mb AS "sizeMb", r.rating, r.downloads,
      to_char(r.created_at, 'YYYY-MM-DD') AS "uploadedAt", r.description,
      CASE WHEN r.status = 'pending' THEN r.note ELSE '' END AS note
    FROM resources r JOIN users u ON u.id = r.author_id WHERE ${where} ORDER BY r.created_at DESC`, params);

const leaderboardOf = (db: Db) =>
  rows<Omit<Catalog['leaderboard'][number], 'rating'>>(db, `
    WITH done AS (
      SELECT tutor_id AS user_id, hours FROM tutoring_sessions WHERE status = 'completed'
      UNION ALL SELECT learner_id, 0 FROM tutoring_sessions WHERE status = 'completed')
    SELECT u.id, u.short_name AS name, u.initials, coalesce(sum(d.hours), 0)::real AS "hoursTaught", count(d.user_id)::int AS sessions
    FROM users u LEFT JOIN done d ON d.user_id = u.id WHERE u.role = 'student' AND u.status = 'Actif' GROUP BY u.id`);

const loadCatalog = async (db: Db): Promise<Catalog> => {
  const institutions = await rows<Institution>(db, 'SELECT id, name, domain, city, status FROM institutions ORDER BY status, name');
  const [students, listings, resources, courses, topics, leaders, settings] = await Promise.all([
    studentsOf(db, institutions),
    rows<Catalog['listings'][number]>(db, `
      SELECT l.id, l.user_id AS "userId", l.kind, coalesce(s.name, l.subject) AS subject, coalesce(s.level, l.level) AS level, l.mode, l.description, l.hours
      FROM listings l LEFT JOIN skills s ON s.id = l.skill_id WHERE l.kind = 'request' OR s.validation = 'certified' ORDER BY l.created_at DESC`),
    resourcesOf(db, `r.status = 'approved'`),
    coursesOf(db),
    rows<Topic>(db, 'SELECT id, label, icon FROM topics ORDER BY position'),
    leaderboardOf(db),
    rows<{ key: string; value: unknown }>(db, 'SELECT key, value FROM settings'),
  ]);
  const ratings = new Map(students.map((s) => [s.id, s.rating]));
  const setting = (key: string) => settings.find((s) => s.key === key)?.value;
  return {
    students, listings, resources, courses, topics, institutions,
    leaderboard: leaders.map((l) => ({ ...l, rating: ratings.get(l.id) ?? 0 })),
    weights: (setting('weights') as Weights | undefined) ?? DEFAULT_WEIGHTS,
    disabledBadges: (setting('disabledBadges') as string[] | undefined) ?? [],
  };
};

const TTL_MS = 10_000;

/** Identique pour tous : calculé une fois, puis gardé jusqu'à la prochaine écriture. */
export const catalogCache = (pool: pg.Pool) => {
  let entry: Promise<Tagged> | undefined;
  let loadedAt = 0;
  return {
    clear: () => { entry = undefined; },
    get: (): Promise<Tagged> => {
      if (entry && Date.now() - loadedAt < TTL_MS) return entry;
      loadedAt = Date.now();
      const next = loadCatalog(pool).then(tag);
      next.catch(() => { if (entry === next) entry = undefined; });
      entry = next;
      return next;
    },
  };
};
