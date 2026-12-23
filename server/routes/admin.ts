import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { BADGE_RULES } from '@/domain/badges';
import { CRITERIA, validateWeights, type Weights } from '@/domain/matching';
import { revokePublish } from '@/domain/rewards';
import { sessionsPage, usersPage } from '../adminLists';
import { one, rows, transaction, type Db } from '../db';
import { textOf } from '../duplicates';
import { account, body, fail, oneOf, param, text, type Context } from '../http';
import { notifyUser, payPublication, paySession, record, today } from '../ledger';
import { lockSession } from '../sessions';

const resolveDispute = async (db: Db, id: string, outcome: 'pay' | 'cancel') => {
  const s = await lockSession(db, id, '');
  if (s?.status !== 'disputed') throw fail(409, 'Cette séance n’est pas en litige.');
  const paid = outcome === 'pay';
  await db.query('UPDATE tutoring_sessions SET status = $2, tutor_validated = $3, learner_validated = $3, updated_at = now() WHERE id = $1', [id, paid ? 'completed' : 'cancelled', paid]);
  if (paid) return paySession(db, { ...s, status: 'completed', validatedBy: { tutor: true, learner: true } });
  for (const user of [s.tutorId, s.learnerId]) await notifyUser(db, user, 'session', 'Litige tranché', `La séance « ${s.subject} » est annulée, sans transfert.`);
};

const reviewResource = async (db: Db, id: string, approve: boolean) => {
  const r = await one<{ id: string; authorId: string; title: string; pages: number }>(db, `
    UPDATE resources SET status = $2 WHERE id = $1 AND status = 'pending' RETURNING id, author_id AS "authorId", title, pages`, [id, approve ? 'approved' : 'rejected']);
  if (!r) throw fail(409, 'Cette ressource a déjà été traitée.');
  if (approve) return payPublication(db, r);
  await notifyUser(db, r.authorId, 'credit', 'Ressource refusée', `« ${r.title} » n’a pas été retenue.`);
};

const withdrawResource = async (db: Db, id: string) => {
  const r = await one<{ id: string; authorId: string; title: string }>(db, `
    UPDATE resources SET status = 'rejected' WHERE id = $1 AND status = 'approved' RETURNING id, author_id AS "authorId", title`, [id]);
  if (!r) throw fail(409, 'Cette ressource n’est pas publiée.');
  await record(db, [r.authorId], (ledger) => revokePublish(ledger, r, today()));
  await notifyUser(db, r.authorId, 'credit', 'Ressource retirée', `« ${r.title} » a été retirée par un administrateur. Les SkillCoins de sa publication sont repris.`);
};

// Assez pour juger un document, sans envoyer un roman au navigateur.
const PREVIEW_CHARS = 100_000;

const previewText = async ({ pool, filesDir }: Context, id: string): Promise<string> => {
  const r = await one<{ fileId: string | null; type: string }>(pool, 'SELECT file_id AS "fileId", lower(file_type) AS type FROM resources WHERE id = $1', [id]);
  if (!r) throw fail(404, 'Ressource introuvable.');
  return r.fileId ? (await textOf(await readFile(join(filesDir, r.fileId)), r.type)).trim().slice(0, PREVIEW_CHARS) : '';
};

const setUserStatus = async (db: Db, id: string, status: string) => {
  if (!(await one(db, `UPDATE users SET status = $2 WHERE id = $1 AND role = 'student' RETURNING id`, [id, status]))) throw fail(404, 'Étudiant introuvable.');
  if (status === 'Suspendu') await db.query('DELETE FROM auth_sessions WHERE user_id = $1', [id]);
};

const saveSetting = (db: Db, key: string, value: unknown) =>
  db.query('INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = excluded.value', [key, JSON.stringify(value)]);

const query = (properties: Record<string, object>) => ({ schema: { querystring: { type: 'object', required: ['page'], properties: { page: { type: 'integer', minimum: 1, maximum: 100_000 }, ...properties } } } });

const listRoutes = ({ app, pool }: Context) => {
  app.get<{ Querystring: { page: number; q: string; status: string } }>('/api/admin/users', query({ q: { ...text(100, 0), default: '' }, status: { ...oneOf('', 'Actif', 'Suspendu'), default: '' } }), async ({ query: { q, status, page } }) => usersPage(pool, q, status, page));
  app.get<{ Querystring: { page: number; disputed: boolean } }>('/api/admin/sessions', query({ disputed: { type: 'boolean', default: false } }), async ({ query: { disputed, page } }) => sessionsPage(pool, disputed, page));
};

const peopleRoutes = ({ app, pool }: Context) => {
  app.patch<{ Body: { status: string } }>('/api/admin/users/:id', body({ status: oneOf('Actif', 'Suspendu') }), async (request) => {
    await transaction(pool, (db) => setUserStatus(db, param(request), request.body.status));
    return { ok: true };
  });

  app.patch<{ Body: { status: string } }>('/api/admin/institutions/:id', body({ status: oneOf('Vérifié', 'En attente', 'Refusé') }), async (request) => {
    await pool.query('UPDATE institutions SET status = $2 WHERE id = $1', [param(request), request.body.status]);
    return { ok: true };
  });

  app.delete('/api/admin/reports/:id', async (request) => {
    await pool.query('UPDATE reports SET resolved = true WHERE id = $1', [param(request)]);
    return { ok: true };
  });
};

const settingRoutes = ({ app, pool }: Context) => {
  app.put<{ Body: { weights: Weights } }>('/api/admin/weights', body({ weights: { type: 'object', required: CRITERIA.map((c) => c.id), additionalProperties: false, properties: Object.fromEntries(CRITERIA.map((c) => [c.id, { type: 'number' }])) } }), async (request) => {
    const problem = validateWeights(request.body.weights);
    if (problem) throw fail(400, problem);
    await saveSetting(pool, 'weights', request.body.weights);
    return { ok: true };
  });

  app.put<{ Body: { enabled: boolean } }>('/api/admin/badges/:id', body({ enabled: { type: 'boolean' } }), async (request) => {
    if (!BADGE_RULES.some((b) => b.id === param(request))) throw fail(404, 'Badge inconnu.');
    const current = (await one<{ value: string[] }>(pool, `SELECT value FROM settings WHERE key = 'disabledBadges'`))?.value ?? [];
    const others = current.filter((b) => b !== param(request));
    await saveSetting(pool, 'disabledBadges', request.body.enabled ? others : [...others, param(request)]);
    return { ok: true };
  });

  app.post<{ Body: { id: string; label: string; icon: string } }>('/api/admin/topics', body({ id: { type: 'string', pattern: '^[a-z0-9-]{1,60}$' }, label: text(60), icon: text(20) }), async (request) => {
    const { id, label, icon } = request.body;
    if (!(await rows(pool, 'INSERT INTO topics (id, label, icon) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING RETURNING id', [id, label, icon])).length) throw fail(409, 'Cette compétence existe déjà.');
    return { ok: true };
  });
};

export const adminRoutes = (context: Context) => {
  const { app, pool } = context;
  // L'adresse brute peut être encodée (%61dmin) : on teste la route réellement choisie.
  app.addHook('onRequest', async (request) => {
    if (request.routeOptions.url?.startsWith('/api/admin/') && account(request).role !== 'admin') throw fail(403, 'Réservé aux administrateurs.');
  });
  listRoutes(context);
  peopleRoutes(context);
  settingRoutes(context);

  app.post<{ Body: { outcome: 'pay' | 'cancel' } }>('/api/admin/sessions/:id/resolution', body({ outcome: oneOf('pay', 'cancel') }), async (request) => {
    await transaction(pool, (db) => resolveDispute(db, param(request), request.body.outcome));
    return { ok: true };
  });

  app.post<{ Body: { approve: boolean } }>('/api/admin/resources/:id/review', body({ approve: { type: 'boolean' } }), async (request) => {
    await transaction(pool, (db) => reviewResource(db, param(request), request.body.approve));
    return { ok: true };
  });

  app.get('/api/admin/resources/:id/text', async (request) => ({ text: await previewText(context, param(request)) }));

  app.post('/api/admin/resources/:id/withdraw', async (request) => {
    await transaction(pool, (db) => withdrawResource(db, param(request)));
    return { ok: true };
  });
};
