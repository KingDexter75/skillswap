import type pg from 'pg';
import { courses, currentStudent, conversations, adminReports, institutions, peers, resources, sessions, initialLedger, TOPICS, tutoringOffers } from '@/data/mockData';
import { hashPassword } from './auth';
import { one, transaction, type Db } from './db';
import { today } from './ledger';
import { demoHistory } from './seedHistory';

interface SeedOptions { adminEmail: string; adminPassword: string; demoPassword?: string }

// Les données de démonstration sont écrites autour de cette date ; elles sont décalées pour rester actuelles.
const WRITTEN_ON = '2026-12-22';
const DAY = 86_400_000;
const offset = Math.round((Date.parse(today()) - Date.parse(WRITTEN_ON)) / DAY);
const shift = (iso: string): string => new Date(Date.parse(iso) + offset * DAY).toISOString().slice(0, 10);

const insertAll = (db: Db, sql: string, list: object[]) => db.query(sql, [JSON.stringify(list)]);

const people = [currentStudent, ...peers];

const seedPeople = async (db: Db, password: string) => {
  const hash = await hashPassword(password);
  await insertAll(db, `
    INSERT INTO users (id, email, password_hash, full_name, short_name, initials, university, faculty, field, level, city, bio, slots, learning_mode, joined_at)
    SELECT * FROM jsonb_to_recordset($1::jsonb) AS x(id text, email text, hash text, "fullName" text, "shortName" text, initials text, university text, faculty text, field text, level text, city text, bio text, slots text[], "learningMode" text, "joinedAt" timestamptz)`,
    people.map((p) => ({ ...p, hash, joinedAt: shift(p.joinedAt) })));
  await insertAll(db, `
    INSERT INTO skills (id, user_id, list, name, topic, level, experience, availability, mode, rate, validation)
    SELECT id, "userId", list, name, topic, level, experience, availability, mode, rate, validation
    FROM jsonb_to_recordset($1::jsonb) AS x(id text, "userId" text, list text, name text, topic text, level text, experience text, availability text, mode text, rate int, validation text)`,
    people.flatMap((p) => (['offers', 'wants'] as const).flatMap((list) => p[list].map((s) => ({ ...s, userId: p.id, list })))));
  await insertAll(db, `
    INSERT INTO listings (id, user_id, kind, subject, level, mode, description, hours, skill_id)
    SELECT * FROM jsonb_to_recordset($1::jsonb) AS x(id text, "userId" text, kind text, subject text, level text, mode text, description text, hours real, "skillId" text)`,
    tutoringOffers.map((o) => ({ ...o, userId: o.student.id, skillId: o.kind === 'offer' ? o.student.offers.find((s) => s.name === o.subject)!.id : null })));
};

const seedExchanges = async (db: Db) => {
  const history = demoHistory(shift(WRITTEN_ON));
  await insertAll(db, `
    INSERT INTO tutoring_sessions (id, tutor_id, learner_id, requested_by, subject, topic, icon, date, start_time, end_time, mode, location, hours, status, tutor_validated, learner_validated, notes, updated_at)
    SELECT id, "tutorId", "learnerId", "requestedBy", subject, topic, icon, date, "startTime", "endTime", mode, location, hours, status, "validatedBy" = '{"tutor":true,"learner":true}', "validatedBy" = '{"tutor":true,"learner":true}', notes, least(date, now())
    FROM jsonb_to_recordset($1::jsonb) AS x(id text, "tutorId" text, "learnerId" text, "requestedBy" text, subject text, topic text, icon text, date date, "startTime" text, "endTime" text, mode text, location text, hours real, status text, "validatedBy" jsonb, notes text)`,
    [...sessions.map((s) => ({ ...s, date: shift(s.date) })), ...history.sessions]);
  const reviews = currentStudent.reviews.map((r) => ({ ...r, date: shift(r.date), targetId: currentStudent.id, authorId: peers.find((p) => p.fullName === r.author)!.id }));
  await insertAll(db, `
    INSERT INTO reviews (id, session_id, author_id, target_id, subject, criteria, comment, created_at)
    SELECT id, "sessionId", "authorId", "targetId", subject, criteria, comment, date
    FROM jsonb_to_recordset($1::jsonb) AS x(id text, "sessionId" text, "authorId" text, "targetId" text, subject text, criteria jsonb, comment text, date timestamptz)`,
    [...reviews, ...history.reviews]);
  await insertAll(db, `
    INSERT INTO transactions (ref, account, kind, date, label, amount)
    SELECT * FROM jsonb_to_recordset($1::jsonb) AS x(ref text, account text, kind text, date date, label text, amount int)`,
    [...initialLedger.map((t) => ({ ...t, date: shift(t.date) })), ...history.ledger]);
};

const seedContent = async (db: Db) => {
  await insertAll(db, `
    INSERT INTO resources (id, author_id, title, subject, description, file_type, pages, size_mb, rating, downloads, status, created_at)
    SELECT * FROM jsonb_to_recordset($1::jsonb) AS x(id text, "authorId" text, title text, subject text, description text, "fileType" text, pages int, "sizeMb" real, rating real, downloads int, status text, "uploadedAt" timestamptz)`,
    resources.map((r) => ({ ...r, uploadedAt: shift(r.uploadedAt) })));
  await insertAll(db, `
    INSERT INTO courses (id, author_id, title, subtitle, description, objectives, topic, level, created_at)
    SELECT * FROM jsonb_to_recordset($1::jsonb) AS x(id text, "authorId" text, title text, subtitle text, description text, objectives text[], topic text, level text, "createdAt" timestamptz)`,
    courses.map((c) => ({ ...c, createdAt: shift(c.createdAt) })));
  await insertAll(db, `
    INSERT INTO lessons (id, course_id, section, section_position, position, title, seconds, src, preview)
    SELECT * FROM jsonb_to_recordset($1::jsonb) AS x(id text, "courseId" text, section text, i int, j int, title text, seconds int, src text, preview boolean)`,
    courses.flatMap((c) => c.sections.flatMap((s, i) => s.lessons.map((l, j) => ({ ...l, courseId: c.id, section: s.title, i, j })))));
  await db.query(`INSERT INTO lesson_progress (user_id, lesson_id, completed) SELECT split_part(ref, ':', 3), split_part(ref, ':', 2), true FROM transactions WHERE kind = 'view'`);
  await db.query('INSERT INTO lesson_votes (user_id, lesson_id, liked) SELECT user_id, lesson_id, hashtext(user_id || lesson_id) % 5 <> 0 FROM lesson_progress');
};

const seedInbox = async (db: Db) => {
  const me = currentStudent.id;
  for (const c of conversations) {
    await db.query('INSERT INTO conversations (id, user_a, user_b) VALUES ($1, least($2, $3), greatest($2, $3))', [c.id, me, c.partnerId]);
    for (const [i, m] of c.messages.entries()) {
      const age = c.minutesAgo + (c.messages.length - 1 - i) * 5;
      const unread = !m.fromMe && i >= c.messages.length - c.unread;
      await db.query(`INSERT INTO messages (id, conversation_id, sender_id, body, created_at, read_at) VALUES ($1, $2, $3, $4, now() - make_interval(mins => $5), CASE WHEN $6 THEN NULL ELSE now() END)`, [`${c.id}-${m.id}`, c.id, m.fromMe ? me : c.partnerId, m.text, age, unread]);
    }
  }
  for (const r of adminReports) {
    const reporter = peers.find((p) => p.shortName === r.reporter)!.id;
    await db.query('INSERT INTO reports (id, reporter_id, reason, target, severity, created_at) VALUES ($1, $2, $3, $4, $5, now() - make_interval(mins => $6))', [r.id, reporter, r.reason, r.target, r.severity, r.minutesAgo]);
  }
};

const seedReference = async (db: Db, o: SeedOptions) => {
  await insertAll(db, 'INSERT INTO topics (id, label, icon) SELECT * FROM jsonb_to_recordset($1::jsonb) AS x(id text, label text, icon text)', TOPICS);
  await insertAll(db, 'INSERT INTO institutions SELECT * FROM jsonb_to_recordset($1::jsonb) AS x(id text, name text, domain text, city text, status text)', institutions);
  // Le parrainage n'existe pas encore : son badge serait impossible à obtenir.
  await db.query(`INSERT INTO settings (key, value) VALUES ('disabledBadges', '["ambassador"]')`);
  await db.query(
    `INSERT INTO users (id, email, password_hash, role, full_name, short_name, initials, university, faculty, field, level, city)
     VALUES ('admin', $1, $2, 'admin', 'Admin SkillSwap', 'Admin', 'AS', '', '', '', '', '')`, [o.adminEmail.toLowerCase(), await hashPassword(o.adminPassword)]);
};

export const seed = async (pool: pg.Pool, options: SeedOptions): Promise<void> => {
  if (await one(pool, 'SELECT 1 FROM users LIMIT 1')) return;
  await transaction(pool, async (db) => {
    await seedReference(db, options);
    if (!options.demoPassword) return;
    await seedPeople(db, options.demoPassword);
    await seedExchanges(db);
    await seedContent(db);
    await seedInbox(db);
  });
};
