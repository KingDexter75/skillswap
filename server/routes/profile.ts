import { SLOTS } from '@/data/catalog';
import { COINS_PER_HOUR } from '@/domain/wallet';
import type { Skill } from '@/types/skillswap';
import { one, rows, type Db } from '../db';
import { account, body, fail, integer, newId, oneOf, param, text, type Context } from '../http';
import { ownFile } from './files';

export const LEVEL = oneOf('Débutant', 'Intermédiaire', 'Avancé');

const SKILL = {
  name: text(80), topic: text(60), level: LEVEL, experience: text(40, 0), availability: oneOf(...SLOTS), mode: oneOf('En ligne', 'Présentiel', 'Les deux'),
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
      [s.id, account(request).id, s.list, s.name, s.topic, s.level, s.experience, s.availability, s.mode, COINS_PER_HOUR],
    );
    return { ok: true };
  });

  // Le test réussi portait sur ce nom, ce domaine et ce niveau : en changer annule la validation.
  app.put<{ Body: Skill }>('/api/skills/:id', body(SKILL), async (request) => {
    const s = request.body;
    await requireTopic(pool, s.topic);
    return changed(await rows(pool, `
      UPDATE skills SET name = $3, level = $5, experience = $6, availability = $7, mode = $8, topic = $4,
        validation = CASE WHEN name = $3 AND topic = $4 AND level = $5 THEN validation ELSE 'declared' END
      WHERE id = $1 AND user_id = $2 RETURNING id`, [param(request), account(request).id, s.name, s.topic, s.level, s.experience, s.availability, s.mode]), 'Compétence introuvable.');
  });

  app.delete('/api/skills/:id', async (request) =>
    changed(await rows(pool, 'DELETE FROM skills WHERE id = $1 AND user_id = $2 RETURNING id', [param(request), account(request).id]), 'Compétence introuvable.'));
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
    id: newId, kind: oneOf('offer', 'request'), subject: text(100, 3), level: LEVEL, mode: oneOf('Distanciel', 'Présentiel'), description: text(500, 10), hours: { type: 'number', minimum: 0.5, maximum: 8 }, skillId: text(40),
  }, ['skillId']), async (request) => {
    const l = request.body;
    const me = account(request).id;
    const skill = l.kind === 'offer' ? await one<{ id: string }>(pool, `SELECT id FROM skills WHERE id = $1 AND user_id = $2 AND list = 'offers' AND validation = 'certified'`, [l.skillId, me]) : null;
    if (skill === undefined) throw fail(403, 'Réussissez d’abord le test de cette compétence : seules les compétences certifiées peuvent être proposées en tutorat.');
    await pool.query('INSERT INTO listings (id, user_id, kind, subject, level, mode, description, hours, skill_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)', [l.id, me, l.kind, l.subject, l.level, l.mode, l.description, l.hours, skill?.id]);
    return { ok: true };
  });
};
