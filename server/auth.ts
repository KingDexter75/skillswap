import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import type { FastifyReply } from 'fastify';
import { withInstitution } from '@/domain/institutions';
import { toProfile, validateAccount, validateProfile, type AccountForm, type ProfileForm } from '@/domain/registration';
import { grantWelcome } from '@/domain/rewards';
import type { Institution } from '@/types/admin';
import { one, rows, transaction, type Db } from './db';
import { account, body, fail, text, type Account, type Context } from './http';
import { record, today } from './ledger';

const COOKIE = 'skillswap_session';
const SESSION_DAYS = 7;
const derive = promisify(scrypt) as (password: string, salt: string, length: number) => Promise<Buffer>;

const digest = (token: string) => createHash('sha256').update(token).digest('hex');

export const hashPassword = async (password: string): Promise<string> => {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${(await derive(password, salt, 64)).toString('hex')}`;
};

const checkPassword = async (password: string, stored: string): Promise<boolean> => {
  const [salt = '', hash = ''] = stored.split(':');
  return timingSafeEqual(Buffer.from(hash, 'hex'), await derive(password, salt, 64));
};

const openSession = async (db: Db, reply: FastifyReply, userId: string, secure: boolean) => {
  const token = randomBytes(32).toString('base64url');
  await db.query(`INSERT INTO auth_sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + make_interval(days => $3))`, [digest(token), userId, SESSION_DAYS]);
  reply.setCookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure, path: '/', maxAge: SESSION_DAYS * 86_400 });
};

const createUser = async (db: Db, a: AccountForm, p: ProfileForm): Promise<string> => {
  const profile = toProfile(a, p);
  const id = randomUUID();
  if (await one(db, 'SELECT 1 FROM users WHERE email = $1', [profile.email])) throw fail(409, 'Un compte existe déjà avec cet email.');
  await db.query(
    `INSERT INTO users (id, email, password_hash, full_name, short_name, initials, university, faculty, field, level, city, bio)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
    [id, profile.email, await hashPassword(a.password), profile.fullName, profile.shortName, profile.initials, profile.university, profile.faculty, profile.field, profile.level, profile.city, profile.bio],
  );
  const known = await rows<Institution>(db, 'SELECT id, name, domain, city, status FROM institutions');
  for (const i of withInstitution(known, profile).slice(known.length)) {
    await db.query('INSERT INTO institutions (id, name, domain, city) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING', [i.id, i.name, i.domain, i.city]);
  }
  await record(db, [id], (ledger) => grantWelcome(ledger, id, today()));
  return id;
};

const PROFILE = { university: text(100, 0), faculty: text(80, 0), field: text(80, 0), level: text(30, 0), city: text(80, 0), bio: text(300, 0), terms: { type: 'boolean' } };

export const authRoutes = ({ app, pool }: Context, secureCookie: boolean) => {
  app.decorateRequest('account', null);
  app.addHook('onRequest', async (request) => {
    const token = request.cookies[COOKIE];
    if (!token) return;
    request.account = (await one<Account>(pool, `
      SELECT u.id, u.role, u.short_name AS "shortName" FROM auth_sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > now() AND u.status = 'Actif'`, [digest(token)])) ?? null;
  });

  app.post<{ Body: { account: AccountForm; profile: ProfileForm } }>('/api/auth/register', body({
    account: { type: 'object', properties: { fullName: text(80, 0), email: text(120, 0), password: text(200, 0), confirm: text(200, 0) }, required: ['fullName', 'email', 'password', 'confirm'] },
    profile: { type: 'object', properties: PROFILE, required: Object.keys(PROFILE) },
  }), async (request, reply) => {
    const { account, profile } = request.body;
    const problem = [...Object.values(validateAccount(account)), ...Object.values(validateProfile(profile))][0];
    if (problem) throw fail(400, problem);
    await openSession(pool, reply, await transaction(pool, (db) => createUser(db, account, profile)), secureCookie);
    return { ok: true };
  });

  app.post<{ Body: { email: string; password: string } }>('/api/auth/login', body({ email: text(120), password: text(200) }), async (request, reply) => {
    const { email, password } = request.body;
    const user = await one<{ id: string; hash: string; status: string }>(pool, 'SELECT id, password_hash AS hash, status FROM users WHERE email = $1', [email.trim().toLowerCase()]);
    // Le calcul a lieu même sans compte : le temps de réponse ne révèle pas quels emails sont inscrits.
    const valid = await checkPassword(password, user?.hash ?? `${'0'.repeat(32)}:${'0'.repeat(128)}`);
    if (!user || !valid) throw fail(401, 'Email ou mot de passe incorrect.');
    if (user.status !== 'Actif') throw fail(403, 'Ce compte est suspendu. Contactez un administrateur.');
    await openSession(pool, reply, user.id, secureCookie);
    return { ok: true };
  });

  app.put<{ Body: { current: string; password: string } }>('/api/auth/password', body({ current: text(200), password: text(200, 8) }), async (request) => {
    const { id } = account(request);
    const user = await one<{ hash: string }>(pool, 'SELECT password_hash AS hash FROM users WHERE id = $1', [id]);
    if (!user || !(await checkPassword(request.body.current, user.hash))) throw fail(403, 'Le mot de passe actuel est incorrect.');
    const hash = await hashPassword(request.body.password);
    await transaction(pool, async (db) => {
      await db.query('UPDATE users SET password_hash = $2 WHERE id = $1', [id, hash]);
      // Un appareil perdu ou un intrus déjà connecté doit perdre l'accès.
      await db.query('DELETE FROM auth_sessions WHERE user_id = $1 AND token_hash <> $2', [id, digest(request.cookies[COOKIE] ?? '')]);
    });
    return { ok: true };
  });

  app.post('/api/auth/logout', async (request, reply) => {
    await pool.query('DELETE FROM auth_sessions WHERE token_hash = $1', [digest(request.cookies[COOKIE] ?? '')]);
    reply.clearCookie(COOKIE, { path: '/' });
    return { ok: true };
  });
};
