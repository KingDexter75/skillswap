import { createHash } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type pg from 'pg';
import type { AskQuestions } from './questions';

export interface Account { id: string; role: 'student' | 'admin'; shortName: string }

export interface Context { app: FastifyInstance; pool: pg.Pool; filesDir: string; askQuestions?: AskQuestions }

export const fail = (statusCode: number, message: string) => Object.assign(new Error(message), { statusCode });

export const text = (maxLength: number, minLength = 1) => ({ type: 'string', minLength, maxLength }) as const;
export const oneOf = (...values: string[]) => ({ type: 'string', enum: values }) as const;
export const integer = (minimum: number, maximum: number) => ({ type: 'integer', minimum, maximum }) as const;

// Identifiant proposé par le site, pour que l'affichage immédiat et la base désignent le même élément.
export const newId = { type: 'string', pattern: '^[a-z]{2}-[a-z0-9]{8,24}$' } as const;

export const body = (properties: Record<string, object>, optional: string[] = []) => ({
  schema: { body: { type: 'object', properties, required: Object.keys(properties).filter((key) => !optional.includes(key)) } },
});

export const account = (request: FastifyRequest): Account => {
  if (!request.account) throw fail(401, 'Connectez-vous pour continuer.');
  return request.account;
};

export const param = (request: FastifyRequest): string => (request.params as { id: string }).id;

export interface Tagged { body: string; etag: string }

export const tag = (data: unknown): Tagged => {
  const json = JSON.stringify(data);
  return { body: json, etag: `W/"${createHash('sha1').update(json).digest('base64url')}"` };
};

/** Répond 304, sans contenu, si le navigateur a déjà cette version. */
export const sendTagged = (request: FastifyRequest, reply: FastifyReply, { body: json, etag }: Tagged) => {
  reply.header('ETag', etag);
  return request.headers['if-none-match'] === etag ? reply.status(304).send() : reply.type('application/json; charset=utf-8').send(json);
};

declare module 'fastify' {
  interface FastifyRequest { account: Account | null }
}
