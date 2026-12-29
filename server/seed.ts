import type pg from 'pg';
import { institutions, TOPICS } from '@/data/catalog';
import { hashPassword } from './auth';
import { one, transaction, type Db } from './db';

interface SeedOptions { adminEmail: string; adminPassword: string }

export const insertAll = (db: Db, sql: string, list: object[]) => db.query(sql, [JSON.stringify(list)]);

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
  await transaction(pool, (db) => seedReference(db, options));
};
