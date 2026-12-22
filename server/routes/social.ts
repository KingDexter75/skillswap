import { messagesBefore } from '../conversations';
import { one, transaction, type Db } from '../db';
import { account, body, fail, newId, oneOf, param, text, type Account, type Context } from '../http';
import { notifyUser } from '../ledger';
import { ownFile } from './files';

const partnerIn = async (db: Db, conversation: string, me: Account): Promise<string> => {
  const c = await one<{ partner: string }>(db, 'SELECT CASE WHEN user_a = $2 THEN user_b ELSE user_a END AS partner FROM conversations WHERE id = $1 AND $2 IN (user_a, user_b)', [conversation, me.id]);
  if (!c) throw fail(404, 'Conversation introuvable.');
  return c.partner;
};

interface NewMessage { id: string; text: string; fileId?: string }

const sendMessage = async (db: Db, me: Account, conversation: string, m: NewMessage) => {
  const partner = await partnerIn(db, conversation, me);
  const file = m.fileId ? await ownFile(db, m.fileId, me.id) : null;
  if (!m.text.trim() && !file) throw fail(400, 'Le message est vide.');
  await db.query('INSERT INTO messages (id, conversation_id, sender_id, body, file_id) VALUES ($1, $2, $3, $4, $5)', [m.id, conversation, me.id, m.text.trim(), file?.id]);
  await notifyUser(db, partner, 'message', 'Nouveau message', `${me.shortName} : « ${(m.text.trim() || file!.name).slice(0, 80)} »`);
};

export const socialRoutes = ({ app, pool }: Context) => {
  app.post<{ Body: { id: string; partnerId: string } }>('/api/conversations', body({ id: newId, partnerId: text(40) }), async (request) => {
    const me = account(request).id;
    const { id, partnerId } = request.body;
    if (partnerId === me || !(await one(pool, `SELECT 1 FROM users WHERE id = $1 AND role = 'student'`, [partnerId]))) throw fail(404, 'Étudiant introuvable.');
    await pool.query('INSERT INTO conversations (id, user_a, user_b) VALUES ($1, least($2, $3), greatest($2, $3)) ON CONFLICT (user_a, user_b) DO NOTHING', [id, me, partnerId]);
    return { ok: true };
  });

  app.post<{ Body: NewMessage }>('/api/conversations/:id/messages', body({ id: newId, text: text(2000, 0), fileId: text(40) }, ['fileId']), async (request) => {
    await transaction(pool, (db) => sendMessage(db, account(request), param(request), request.body));
    return { ok: true };
  });

  app.get<{ Querystring: { before: string } }>('/api/conversations/:id/messages', { schema: { querystring: { type: 'object', required: ['before'], properties: { before: text(40) } } } }, async (request) => {
    const me = account(request);
    await partnerIn(pool, param(request), me);
    return messagesBefore(pool, me.id, param(request), request.query.before);
  });

  app.post('/api/conversations/:id/read', async (request) => {
    const me = account(request);
    await partnerIn(pool, param(request), me);
    await pool.query('UPDATE messages SET read_at = now() WHERE conversation_id = $1 AND sender_id <> $2 AND read_at IS NULL', [param(request), me.id]);
    return { ok: true };
  });

  app.post<{ Body: { id?: string } }>('/api/notifications/read', body({ id: text(40) }, ['id']), async (request) => {
    await pool.query('UPDATE notifications SET read = true WHERE user_id = $1 AND ($2::text IS NULL OR id = $2)', [account(request).id, request.body.id]);
    return { ok: true };
  });

  app.post<{ Body: { id: string; reason: string; target: string; severity: string } }>('/api/reports', body({ id: newId, reason: text(600), target: text(200), severity: oneOf('Faible', 'Moyenne', 'Élevée') }), async (request) => {
    const r = request.body;
    await pool.query('INSERT INTO reports (id, reporter_id, reason, target, severity) VALUES ($1, $2, $3, $4, $5)', [r.id, account(request).id, r.reason, r.target, r.severity]);
    return { ok: true };
  });
};
