import type { FastifyRequest } from 'fastify';
import { one } from './db';
import { fail, type Context } from './http';

const keyOf = (request: FastifyRequest): string[] | null => {
  const key = request.headers['idempotency-key'];
  return request.account && typeof key === 'string' && /^[\w-]{8,64}$/.test(key) ? [request.account.id, key] : null;
};

// Le site renvoie une demande dont la réponse s'est perdue : la même clé rend la première réponse sans rien refaire.
export const idempotency = ({ app, pool }: Context) => {
  app.decorateRequest('keyTaken', false);

  app.addHook('preHandler', async (request, reply) => {
    const key = keyOf(request);
    if (!key) return;
    request.keyTaken = Boolean(await one(pool, 'INSERT INTO idempotency_keys (user_id, key) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING key', key));
    if (request.keyTaken) return;
    const known = await one<{ response: string | null }>(pool, 'SELECT response FROM idempotency_keys WHERE user_id = $1 AND key = $2', key);
    if (!known?.response) throw fail(503, 'Cette opération est déjà en cours.');
    return reply.type('application/json; charset=utf-8').send(known.response);
  });

  // Après un refus, la clé est libérée : la même demande pourra réussir plus tard.
  app.addHook('onSend', async (request, reply, payload) => {
    const key = request.keyTaken ? keyOf(request) : null;
    if (key && reply.statusCode < 400) await pool.query('UPDATE idempotency_keys SET response = $3 WHERE user_id = $1 AND key = $2', [...key, payload]);
    else if (key) await pool.query('DELETE FROM idempotency_keys WHERE user_id = $1 AND key = $2', key);
    return payload;
  });
};

declare module 'fastify' {
  interface FastifyRequest { keyTaken: boolean }
}
