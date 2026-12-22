import { SLOTS } from '@/data/catalog';
import { gradeTest } from '@/domain/skillTest';
import type { Skill } from '@/types/skillswap';
import { one, rows, type Db } from '../db';
import { account, body, fail, integer, newId, oneOf, param, text, type Context } from '../http';
import { ownFile } from './files';

export const LEVEL = oneOf('Débutant', 'Intermédiaire', 'Avancé');

const SKILL = {
  name: text(80), topic: text(60), level: LEVEL, experience: text(40, 0), availability: oneOf(...SLOTS), mode: oneOf('En ligne', 'Présentiel', 'Les deux'), rate: integer(1, 600),
};

const requireTopic = async (db: Db, topic: string) => {
  if (!(await one(db, 'SELECT 1 FROM topics WHERE id = $1', [topic]))) throw fail(400, 'Domaine inconnu.');
};

const changed = (list: unknown[], message: string) => {
  if (!list.length) throw fail(409, message);
  return { ok: true };
};

interface ProfileChange { faculty?: string; field?: string; level?: string; city?: string; bio?: string; slots?: string[]; photoId?: string }

const skillRoutes = ({ app, pool }: Context) => {
  app.post<{ Body: Skill & { list: string } }>('/api/skills', body({ id: newId, list: oneOf('offers', 'wants'), ...SKILL }), async (request) => {
    const s = request.body;
    await requireTopic(pool, s.topic);
    await pool.query(
      `INSERT INTO skills (id, user_id, list, name, topic, level, experience, availability, mode, rate) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [s.id, account(request).id, s.list, s.name, s.topic, s.level, s.experience, s.availability, s.mode, s.rate],
    );
    return { ok: true };
  });

  // Changer de domaine annule la validation : le test réussi portait sur l'ancien.
  app.put<{ Body: Skill }>('/api/skills/:id', body(SKILL), async (request) => {
    const s = request.body;
    await requireTopic(pool, s.topic);
    return changed(await rows(pool, `
      UPDATE skills SET name = $3, level = $5, experience = $6, availability = $7, mode = $8, rate = $9, topic = $4,
        validation = CASE WHEN topic = $4 THEN validation ELSE 'declared' END,
        certification_requested = certification_requested AND topic = $4
      WHERE id = $1 AND user_id = $2 RETURNING id`, [param(request), account(request).id, s.name, s.topic, s.level, s.experience, s.availability, s.mode, s.rate]), 'Compétence introuvable.');
  });

  app.delete('/api/skills/:id', async (request) =>
    changed(await rows(pool, 'DELETE FROM skills WHERE id = $1 AND user_id = $2 RETURNING id', [param(request), account(request).id]), 'Compétence introuvable.'));

  app.post<{ Body: { answers: Record<string, string> } }>('/api/skills/:id/test', body({ answers: { type: 'object', additionalProperties: text(200, 0) } }), async (request) => {
    const skill = await one<{ topic: string }>(pool, 'SELECT topic FROM skills WHERE id = $1 AND user_id = $2', [param(request), account(request).id]);
    if (!skill) throw fail(404, 'Compétence introuvable.');
    if (gradeTest(skill.topic, request.body.answers).passed) await pool.query(`UPDATE skills SET validation = 'evaluated' WHERE id = $1 AND validation = 'declared'`, [param(request)]);
    return { ok: true };
  });

  app.post('/api/skills/:id/certification-request', async (request) =>
    changed(await rows(pool, `UPDATE skills SET certification_requested = true WHERE id = $1 AND user_id = $2 AND validation = 'evaluated' RETURNING id`, [param(request), account(request).id]), 'Réussissez d’abord le test de cette compétence.'));
};

export const profileRoutes = (context: Context) => {
  const { app, pool } = context;
  skillRoutes(context);

  const fields = { faculty: text(80), field: text(80), level: text(30), city: text(80), bio: text(400, 0), slots: { type: 'array', items: oneOf(...SLOTS), minItems: 1, uniqueItems: true }, photoId: text(40) };
  app.patch<{ Body: ProfileChange }>('/api/profile', body(fields, Object.keys(fields)), async (request) => {
    const me = account(request).id;
    const c = request.body;
    if (c.photoId && !(await ownFile(pool, c.photoId, me)).mime.startsWith('image/')) throw fail(400, 'La photo doit être une image.');
    await pool.query(
      `UPDATE users SET faculty = coalesce($2, faculty), field = coalesce($3, field), level = coalesce($4, level), city = coalesce($5, city),
         bio = coalesce($6, bio), slots = coalesce($7, slots), photo_id = coalesce($8, photo_id) WHERE id = $1`,
      [me, c.faculty, c.field, c.level, c.city, c.bio, c.slots, c.photoId],
    );
    return { ok: true };
  });

  app.put<{ Body: { teachHours: number; learnHours: number } }>('/api/goals', body({ teachHours: integer(0, 200), learnHours: integer(0, 200) }), async (request) => {
    await pool.query('UPDATE users SET teach_goal = $2, learn_goal = $3 WHERE id = $1', [account(request).id, request.body.teachHours, request.body.learnHours]);
    return { ok: true };
  });

  app.post<{ Body: Record<string, string> & { hours: number } }>('/api/listings', body({
    id: newId, kind: oneOf('offer', 'request'), subject: text(100, 3), level: LEVEL, mode: oneOf('Distanciel', 'Présentiel'), description: text(500, 10), hours: { type: 'number', minimum: 0.5, maximum: 8 },
  }), async (request) => {
    const l = request.body;
    await pool.query('INSERT INTO listings (id, user_id, kind, subject, level, mode, description, hours) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)', [l.id, account(request).id, l.kind, l.subject, l.level, l.mode, l.description, l.hours]);
    return { ok: true };
  });
};
