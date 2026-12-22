import { randomUUID } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { open, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import type { FastifyReply } from 'fastify';
import { checkAttachment, MAX_ATTACHMENT_BYTES } from '@/domain/attachments';
import { checkVideoFile, MAX_VIDEO_BYTES } from '@/domain/courses';
import { one, type Db } from '../db';
import { account, fail, param, type Account, type Context } from '../http';

export interface StoredFile { id: string; name: string; mime: string; size: number }

const MIMES: Record<string, string> = {
  pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', txt: 'text/plain; charset=utf-8',
  mp4: 'video/mp4', webm: 'video/webm', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};
const MAX_DOCUMENT_BYTES = 20 * 1024 * 1024;

export const extension = (name: string): string => name.split('.').pop()?.toLowerCase() ?? '';

const ZIP = /^504b0304/;
const SIGNATURES: Record<string, RegExp> = {
  pdf: /^25504446/, png: /^89504e47/, jpg: /^ffd8ff/, jpeg: /^ffd8ff/, gif: /^47494638/, webp: /^52494646.{8}57454250/, doc: /^d0cf11e0/,
  docx: ZIP, pptx: ZIP, xlsx: ZIP, mp4: /^.{8}66747970/, webm: /^1a45dfa3/, txt: /^(?!(..)*00)/,
};

// L'extension est choisie par l'expéditeur : seuls les premiers octets disent ce que contient vraiment le fichier.
const checkContent = async (path: string, name: string) => {
  const file = await open(path);
  const { buffer, bytesRead } = await file.read(Buffer.alloc(512), 0, 512, 0).finally(() => file.close());
  if (!SIGNATURES[extension(name)]?.test(buffer.toString('hex', 0, bytesRead))) throw fail(400, 'Le contenu du fichier ne correspond pas à son extension.');
};

// Sans ce contrôle, citer l'identifiant du fichier d'un autre suffirait à y accéder.
export const ownFile = async (db: Db, id: string, userId: string): Promise<StoredFile> => {
  const file = await one<StoredFile>(db, 'SELECT id, name, mime, size::int FROM files WHERE id = $1 AND owner_id = $2', [id, userId]);
  if (!file) throw fail(404, 'Fichier introuvable.');
  return file;
};

const PURPOSES: Record<string, { max: number; check: (name: string) => string | null }> = {
  video: { max: MAX_VIDEO_BYTES, check: (name) => checkVideoFile(name, 0) },
  document: { max: MAX_DOCUMENT_BYTES, check: (name) => (['pdf', 'doc', 'docx', 'txt', 'pptx', 'xlsx'].includes(extension(name)) ? null : 'Format de document non pris en charge.') },
  attachment: { max: MAX_ATTACHMENT_BYTES, check: (name) => { const c = checkAttachment(name, 0); return 'error' in c ? c.error : null; } },
};

// Nginx envoie le fichier (reprise et avance dans la vidéo comprises) une fois les droits vérifiés ici.
export const sendFile = (reply: FastifyReply, file: StoredFile) =>
  reply
    // Un identifiant désigne toujours le même contenu ; les documents, eux, ne restent pas sur un ordinateur partagé.
    .header('Cache-Control', /^(image|video)\//.test(file.mime) ? 'private, max-age=86400' : 'no-store')
    .header('X-Accel-Redirect', `/_files/${file.id}`)
    .header('Content-Type', file.mime)
    .header('Content-Disposition', `${/^(image|video)\//.test(file.mime) ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(file.name)}`)
    .send();

const readable = (db: Db, id: string, me: Account): Promise<StoredFile | undefined> =>
  one(db, `
    SELECT f.id, f.name, f.mime, f.size::int FROM files f WHERE f.id = $1 AND (
      f.owner_id = $2
      OR EXISTS (SELECT 1 FROM lessons WHERE file_id = f.id)
      OR EXISTS (SELECT 1 FROM users WHERE photo_id = f.id)
      OR EXISTS (SELECT 1 FROM messages m JOIN conversations c ON c.id = m.conversation_id WHERE m.file_id = f.id AND $2 IN (c.user_a, c.user_b)))`, [id, me.id]);

export const fileRoutes = ({ app, pool, filesDir }: Context) => {
  app.post('/api/files/:id', async (request) => {
    const me = account(request);
    const purpose = PURPOSES[param(request)];
    if (!purpose) throw fail(404, 'Type d’envoi inconnu.');
    const part = await request.file({ limits: { fileSize: purpose.max } });
    if (!part) throw fail(400, 'Aucun fichier reçu.');
    const problem = purpose.check(part.filename);
    if (problem) throw fail(400, problem);
    const id = randomUUID();
    const path = join(filesDir, id);
    try {
      await pipeline(part.file, createWriteStream(path));
      if (part.file.truncated) throw fail(413, 'Fichier trop volumineux.');
      await checkContent(path, part.filename);
      await pool.query('INSERT INTO files (id, owner_id, name, mime, size) VALUES ($1, $2, $3, $4, $5)', [id, me.id, part.filename.slice(0, 200), MIMES[extension(part.filename)], part.file.bytesRead]);
    } catch (error) {
      await rm(path, { force: true });
      throw error;
    }
    return { id, url: `/api/files/${id}` };
  });

  app.get('/api/files/:id', async (request, reply) => {
    const file = await readable(pool, param(request), account(request));
    if (!file) throw fail(404, 'Fichier introuvable.');
    return sendFile(reply, file);
  });
};
