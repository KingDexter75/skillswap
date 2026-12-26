import type { WebVital } from '@/types/admin';
import { rows, type Db } from '../db';
import { body, fail, oneOf, text, type Context } from '../http';

const KEPT_DAYS = 30;

/** 75e centile sur 30 jours : trois visites sur quatre font mieux. */
export const vitalsOf = (db: Db): Promise<WebVital[]> =>
  rows(db, `
    SELECT name, percentile_cont(0.75) WITHIN GROUP (ORDER BY value)::real AS p75, count(*)::int AS visits
    FROM web_vitals WHERE created_at > now() - make_interval(days => $1) GROUP BY name ORDER BY name`, [KEPT_DAYS]);

// Aucun compte ni adresse n'est enregistré : la mesure reste anonyme.
export const vitalRoutes = ({ app, pool }: Context) => {
  const metric = { type: 'object', required: ['name', 'value'], properties: { name: oneOf('LCP', 'INP', 'CLS'), value: { type: 'number', minimum: 0, maximum: 600_000 } } };
  app.post<{ Body: { route: string; metrics: { name: string; value: number }[] } }>('/api/vitals', body({ route: text(40), metrics: { type: 'array', minItems: 1, maxItems: 3, items: metric } }), async (request) => {
    // Mesure anonyme, mais seulement depuis une page du site : un script hors navigateur ne peut pas fausser le tableau de bord.
    if (request.headers['sec-fetch-site'] !== 'same-origin') throw fail(403, 'Demande refusée : elle ne vient pas de SkillSwap.');
    const { route, metrics } = request.body;
    await pool.query('INSERT INTO web_vitals (name, value, route) SELECT name, value, $2 FROM jsonb_to_recordset($1::jsonb) AS x(name text, value real)', [JSON.stringify(metrics), route]);
    return { ok: true };
  });
};

export const purge = async (db: Db) => {
  await db.query('DELETE FROM web_vitals WHERE created_at < now() - make_interval(days => $1)', [KEPT_DAYS]);
  await db.query(`DELETE FROM idempotency_keys WHERE created_at < now() - interval '1 day'`);
  await db.query(`DELETE FROM skill_tests WHERE created_at < now() - interval '30 days'`);
  await db.query('DELETE FROM auth_sessions WHERE expires_at < now()');
};
