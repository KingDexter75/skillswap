import cookie from '@fastify/cookie';
import multipart from '@fastify/multipart';
import Fastify from 'fastify';
import type pg from 'pg';
import { authRoutes } from './auth';
import { account, type Context } from './http';
import { adminRoutes } from './routes/admin';
import { fileRoutes } from './routes/files';
import { libraryRoutes } from './routes/library';
import { profileRoutes } from './routes/profile';
import { sessionRoutes } from './routes/sessions';
import { socialRoutes } from './routes/social';
import { stateFor } from './state';

export interface Options { pool: pg.Pool; filesDir: string; secureCookie?: boolean; logger?: boolean }

const UNIQUE_VIOLATION = '23505';

export const buildApp = async ({ pool, filesDir, secureCookie = false, logger = false }: Options) => {
  const app = Fastify({ logger, trustProxy: true });
  await app.register(cookie);
  await app.register(multipart, { limits: { files: 1 } });

  app.setErrorHandler<Error & { statusCode?: number; validation?: unknown; code?: string }>((error, request, reply) => {
    if (error.validation) return reply.status(400).send({ message: 'Données invalides : vérifiez les champs du formulaire.' });
    if (error.code === UNIQUE_VIOLATION) return reply.status(409).send({ message: 'Cette opération a déjà été enregistrée.' });
    if (error.statusCode && error.statusCode < 500) return reply.status(error.statusCode).send({ message: error.message });
    request.log.error(error);
    return reply.status(500).send({ message: 'Erreur du serveur. Réessayez dans un instant.' });
  });

  const context: Context = { app, pool, filesDir };
  authRoutes(context, secureCookie);
  for (const routes of [adminRoutes, fileRoutes, libraryRoutes, profileRoutes, sessionRoutes, socialRoutes]) routes(context);
  app.get('/api/health', async () => { await pool.query('SELECT 1'); return { ok: true }; });
  app.get('/api/state', async (request) => stateFor(pool, account(request)));
  return app;
};
