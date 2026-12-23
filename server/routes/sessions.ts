import { randomUUID } from 'node:crypto';
import { endTime } from '@/domain/booking';
import { isCompleteRating, RATING_CRITERIA } from '@/domain/rating';
import { canTransition } from '@/domain/sessionFlow';
import { visioLink } from '@/domain/visio';
import { isPaid, sessionCost } from '@/domain/wallet';
import { shortDate } from '@/lib/format';
import type { RatingCriterion, SessionItem, SessionStatus } from '@/types/skillswap';
import { one, transaction, type Db } from '../db';
import { account, body, fail, newId, oneOf, param, text, type Account, type Context } from '../http';
import { ledgerOf, notifyUser, paySession, requireFunds, today } from '../ledger';
import { lockSession } from '../sessions';

interface NewSession { id: string; partnerId: string; role: 'tutor' | 'learner'; subject: string; topic: string; icon: string; date: string; startTime: string; hours: number; mode: string }

const NEW_SESSION = {
  id: newId, partnerId: text(40), role: oneOf('tutor', 'learner'), subject: text(100), topic: text(500), icon: text(20),
  date: { type: 'string', format: 'date' }, startTime: { type: 'string', pattern: '^([01]\\d|2[0-3]):[0-5]\\d$' }, hours: { type: 'number', minimum: 0.5, maximum: 8 }, mode: oneOf('Distanciel', 'Présentiel'),
};

const mine = async (db: Db, id: string, me: Account): Promise<SessionItem> => {
  const s = await lockSession(db, id, me.id);
  if (!s || ![s.tutorId, s.learnerId].includes(me.id)) throw fail(404, 'Séance introuvable.');
  return s;
};

const createSession = async (db: Db, me: Account, s: NewSession) => {
  if (s.date < today()) throw fail(400, 'La date ne peut pas être passée.');
  if (s.partnerId === me.id) throw fail(400, 'Choisissez un autre étudiant que vous.');
  if (!(await one(db, `SELECT 1 FROM users WHERE id = $1 AND role = 'student' AND status = 'Actif'`, [s.partnerId]))) throw fail(404, 'Étudiant introuvable.');
  if (s.role === 'learner') await requireFunds(db, me.id, sessionCost(s.hours));
  const [tutor, learner] = s.role === 'tutor' ? [me.id, s.partnerId] : [s.partnerId, me.id];
  const location = s.mode === 'Distanciel' ? 'Lien de visio partagé dans la messagerie' : 'Présentiel (Bibliothèque)';
  await db.query(
    `INSERT INTO tutoring_sessions (id, tutor_id, learner_id, requested_by, subject, topic, icon, date, start_time, end_time, mode, location, hours)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
    [s.id, tutor, learner, me.id, s.subject, s.topic, s.icon, s.date, s.startTime, endTime(s.startTime, s.hours), s.mode, location, s.hours],
  );
  await notifyUser(db, s.partnerId, 'session', 'Nouvelle demande', `${me.shortName} vous propose « ${s.subject} ».`);
};

const MESSAGES: Partial<Record<SessionStatus, string>> = {
  accepted: 'Demande acceptée', declined: 'Demande refusée', confirmed: 'Réservation confirmée', ongoing: 'Séance démarrée',
  completed: 'Séance terminée, à valider', cancelled: 'Séance annulée', disputed: 'Séance contestée',
};

const sendVisioLink = async (db: Db, s: SessionItem) => {
  const pair = [s.tutorId, s.learnerId];
  await db.query('INSERT INTO conversations (id, user_a, user_b) VALUES ($1, least($2, $3), greatest($2, $3)) ON CONFLICT (user_a, user_b) DO NOTHING', [randomUUID(), ...pair]);
  const when = `${shortDate(s.date)}, ${s.startTime} – ${s.endTime}`;
  await db.query(
    `INSERT INTO messages (id, conversation_id, sender_id, body) SELECT $1, id, $2, $4 FROM conversations WHERE user_a = least($2, $3) AND user_b = greatest($2, $3)`,
    [randomUUID(), ...pair, `Visio « ${s.subject} », ${when} ${visioLink(s.id)}`],
  );
  await notifyUser(db, s.learnerId, 'session', 'Lien de visio reçu', `« ${s.subject} », ${when}. Le lien est dans vos messages et s’ouvre à l’heure de la séance.`);
};

const changeStatus = async (db: Db, me: Account, id: string, status: SessionStatus) => {
  const s = await mine(db, id, me);
  // Une séance contestée n'est tranchée que par l'administrateur.
  if (s.status === 'disputed' || !canTransition(s.status, status)) throw fail(409, 'Cette action n’est plus possible pour cette séance.');
  const requester = s.requestedBy === me.id;
  if (['accepted', 'declined'].includes(status) && requester) throw fail(403, 'Seul le destinataire peut répondre à la demande.');
  if (status === 'confirmed' && !requester) throw fail(403, 'Seul l’auteur de la demande peut la confirmer.');
  if (status === 'accepted' && s.learnerId === me.id) await requireFunds(db, me.id, sessionCost(s.hours));
  if (status === 'disputed' && isPaid(await ledgerOf(db, [me.id]), s.id)) throw fail(409, 'Cette séance est déjà validée et payée.');
  await db.query('UPDATE tutoring_sessions SET status = $2, updated_at = now() WHERE id = $1', [id, status]);
  await notifyUser(db, s.partnerId, 'session', MESSAGES[status]!, `${me.shortName} · « ${s.subject} ».`);
  if (status === 'accepted' && s.mode === 'Distanciel') await sendVisioLink(db, s);
};

const validateSession = async (db: Db, me: Account, id: string) => {
  const s = await mine(db, id, me);
  if (s.status !== 'completed') throw fail(409, "La séance n'est pas terminée.");
  const role = s.tutorId === me.id ? 'tutor' : 'learner';
  if (s.validatedBy[role]) throw fail(409, 'Vous avez déjà validé cette séance.');
  await db.query(
    `UPDATE tutoring_sessions SET tutor_validated = tutor_validated OR $2, learner_validated = learner_validated OR NOT $2, updated_at = now() WHERE id = $1`,
    [id, role === 'tutor'],
  );
  await paySession(db, { ...s, validatedBy: { ...s.validatedBy, [role]: true } });
};

const rateSession = async (db: Db, me: Account, id: string, criteria: Record<RatingCriterion, number>) => {
  const s = await mine(db, id, me);
  if (s.status !== 'completed' || s.myRating || !isCompleteRating(criteria)) throw fail(409, 'Cette séance ne peut pas être évaluée.');
  const kept = Object.fromEntries(RATING_CRITERIA.map((c) => [c.id, criteria[c.id]]));
  await db.query('INSERT INTO reviews (id, session_id, author_id, target_id, subject, criteria) VALUES ($1, $2, $3, $4, $5, $6)', [randomUUID(), id, me.id, s.partnerId, s.subject, kept]);
  await notifyUser(db, s.partnerId, 'review', 'Nouvelle évaluation', `${me.shortName} vous a évalué après « ${s.subject} ».`);
};

export const sessionRoutes = ({ app, pool }: Context) => {
  app.post<{ Body: NewSession }>('/api/sessions', body(NEW_SESSION), async (request) => {
    await transaction(pool, (db) => createSession(db, account(request), request.body));
    return { ok: true };
  });

  app.patch<{ Body: { status: SessionStatus } }>('/api/sessions/:id', body({ status: oneOf(...Object.keys(MESSAGES)) }), async (request) => {
    await transaction(pool, (db) => changeStatus(db, account(request), param(request), request.body.status));
    return { ok: true };
  });

  app.post('/api/sessions/:id/validation', async (request) => {
    await transaction(pool, (db) => validateSession(db, account(request), param(request)));
    return { ok: true };
  });

  app.post<{ Body: { criteria: Record<RatingCriterion, number> } }>('/api/sessions/:id/rating', body({ criteria: { type: 'object' } }), async (request) => {
    await transaction(pool, (db) => rateSession(db, account(request), param(request), request.body.criteria));
    return { ok: true };
  });
};
