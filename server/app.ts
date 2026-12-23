import cookie from '@fastify/cookie';
import multipart from '@fastify/multipart';
import Fastify from 'fastify';
import type pg from 'pg';
import { authRoutes } from './auth';
import { catalogCache } from './catalog';
import { account, fail, sendTagged, tag, type Context } from './http';
import { idempotency } from './idempotency';
import type { AskQuestions } from './questions';
import { adminRoutes } from './routes/admin';
import { courseRoutes } from './routes/courses';
import { fileRoutes } from './routes/files';
import { libraryRoutes } from './routes/library';
import { profileRoutes } from './routes/profile';
import { skillTestRoutes } from './routes/skillTests';
import { sessionRoutes } from './routes/sessions';
import { socialRoutes } from './routes/social';
import { visioRoutes } from './routes/visio';
import { vitalRoutes } from './routes/vitals';
import { personalState } from './state';

export interface Options { pool: pg.Pool; filesDir: string; askQuestions?: AskQuestions; secureCookie?: boolean; logger?: boolean }

const UNIQUE_VIOLATION = '23505';
// Ces écritures ne changent pas le catalogue, ou seulement un compteur qui peut attendre 10 s.
const PRIVATE_WRITES = /^\/api\/(auth\/(log|password)|conversations|files|notifications|lessons\/[^/]+\/(position|completion|view|comments)|comments|vitals|goals|sessions\/[^/]+\/visio)/;

export const buildApp = async ({ pool, filesDir, askQuestions, secureCookie = false, logger = false }: Options) => {
  const app = Fastify({ logger, trustProxy: true });
  await app.register(cookie);
  await app.register(multipart, { limits: { files: 1 } });

  app.setErrorHandler<Error & { statusCode?: number; validation?: unknown; code?: string }>((error, request, reply) => {
    if (error.validation) return reply.status(400).send({ message: 'Données invalides : vérifiez les champs du formulaire.' });
    if (error.code === UNIQUE_VIOLATION) return reply.status(409).send({ message: 'Cette opération a déjà été enregistrée.' });
    if (error.statusCode && (error.statusCode < 500 || error.statusCode === 503)) return reply.status(error.statusCode).send({ message: error.message });
    request.log.error(error);
    return reply.status(500).send({ message: 'Erreur du serveur. Réessayez dans un instant.' });
  });

  const context: Context = { app, pool, filesDir, askQuestions };
  const catalog = catalogCache(pool);
  app.addHook('onRequest', async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    // Le navigateur indique lui-même d'où part la demande : un autre site ne peut pas agir au nom de l'étudiant connecté.
    if (request.method !== 'GET' && ['cross-site', 'same-site'].includes(String(request.headers['sec-fetch-site']))) throw fail(403, 'Demande refusée : elle ne vient pas de SkillSwap.');
  });
  // Avant l'envoi de la réponse : le site relit le catalogue dès qu'il la reçoit.
  app.addHook('onSend', async (request) => { if (request.method !== 'GET' && !PRIVATE_WRITES.test(request.url)) catalog.clear(); });
  authRoutes(context, secureCookie);
  idempotency(context);
  for (const routes of [adminRoutes, courseRoutes, fileRoutes, libraryRoutes, profileRoutes, sessionRoutes, skillTestRoutes, socialRoutes, visioRoutes, vitalRoutes]) routes(context);
  app.get('/api/health', async () => { await pool.query('SELECT 1'); return { ok: true }; });
  app.get('/api/state', async (request, reply) => sendTagged(request, reply, tag(await personalState(pool, account(request)))));
  app.get('/api/catalog', async (request, reply) => {
    account(request);
    return sendTagged(request, reply, await catalog.get());
  });
  return app;
};
