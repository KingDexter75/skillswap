import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AppState } from '@/context/reducer';
import { mergeState, type Catalog, type Personal } from '@/lib/state';
import { buildApp } from '../../server/app';
import { connect, transaction } from '../../server/db';
import schema from '../../server/schema.sql?raw';
import type { AskQuestions } from '../../server/questions';
import { seed } from '../../server/seed';
import { seedDemo } from './demo';

export const ADMIN = { email: 'admin@univ-test.cm', password: 'admin-test-1' };
export const PASSWORD = 'motdepasse-test';

// Premiers octets attendus pour chaque format.
const START: Record<string, string> = { pdf: '%PDF-1.7', zip: 'PK\x03\x04', rar: 'Rar!\x1a\x07', webp: 'RIFF....WEBP', mp4: '\0\0\0\x20ftypisom' };

/** PDF valide de n pages vides. */
export const pdf = (n: number) => {
  const kids = Array.from({ length: n }, (_, i) => `${i + 3} 0 R`);
  const objects = ['<</Type/Catalog/Pages 2 0 R>>', `<</Type/Pages/Count ${n}/Kids[${kids.join(' ')}]>>`, ...kids.map(() => '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>')];
  return `%PDF-1.7\n${objects.map((o, i) => `${i + 1} 0 obj${o}endobj\n`).join('')}trailer<</Root 1 0 R/Size ${n + 3}>>\n%%EOF`;
};

let count = 0;
export const id = (prefix: string) => `${prefix}-test${String((count += 1)).padStart(6, '0')}`;

export const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toLocaleDateString('sv-SE');

const form = (name: string, email: string, university: string) => ({
  account: { fullName: name, email, password: PASSWORD, confirm: PASSWORD },
  profile: { university, faculty: 'Sciences', field: 'Informatique', level: 'Licence 3', city: 'Douala', bio: '', terms: true },
});

/** Serveur complet sur une base remise à zéro. */
export const start = async (demoPassword?: string, askQuestions?: AskQuestions) => {
  const pool = connect(process.env.TEST_DATABASE_URL ?? 'postgres://postgres@127.0.0.1:5433/postgres');
  await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public');
  await pool.query(schema);
  await seed(pool, { adminEmail: ADMIN.email, adminPassword: ADMIN.password });
  if (demoPassword) await transaction(pool, (db) => seedDemo(db, demoPassword));
  const filesDir = mkdtempSync(join(tmpdir(), 'skillswap-'));
  const app = await buildApp({ pool, askQuestions, filesDir });

  const client = (cookie = '') => {
    const call = (method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', url: string, payload?: object, headers = {}) =>
      app.inject({ method, url: `/api${url}`, headers: { cookie, ...headers }, payload });
    return {
      cookie, call,
      status: async (...args: Parameters<typeof call>) => (await call(...args)).statusCode,
      state: async (): Promise<AppState> => mergeState((await call('GET', '/state')).json<Personal>(), (await call('GET', '/catalog')).json<Catalog>()),
      upload: async (purpose: string, name: string, content: BlobPart = START[name.split('.').pop()!] ?? 'contenu') => {
        const body = new FormData();
        body.append('file', new Blob([content]), name);
        const encoded = new Response(body);
        return app.inject({ method: 'POST', url: `/api/files/${purpose}`, headers: { cookie, 'content-type': encoded.headers.get('content-type')! }, payload: Buffer.from(await encoded.arrayBuffer()) });
      },
    };
  };
  const signIn = async (url: string, payload: object) => client(String((await app.inject({ method: 'POST', url: `/api/auth/${url}`, payload })).headers['set-cookie']).split(';')[0]);

  return {
    app, pool, client, filesDir,
    register: (name: string, university = 'Université de Douala') => signIn('register', form(name, `${name.toLowerCase().replace(/ /g, '.')}@univ-test.cm`, university)),
    login: (email: string, password: string) => signIn('login', { email, password }),
    form,
    stop: async () => { await app.close(); await pool.end(); },
  };
};

export type Server = Awaited<ReturnType<typeof start>>;
export type Client = ReturnType<Server['client']>;

export const coinsOf = (s: AppState) => s.ledger.filter((t) => t.account === s.userId).reduce((sum, t) => sum + t.amount, 0);
