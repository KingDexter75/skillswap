import { createHash, hash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { one, rows, type Db } from './db';
import { fail } from './http';
import { openPdf, unzip } from './pages';

const WORDS = 5;
// Une suite de mots sur quatre suffit à mesurer une ressemblance, et allège d'autant la base.
const KEEP_ONE_IN = 4;
const MIN_PRINTS = 20;
const COPY = 0.8;
const DOUBT = 0.3;
const MAX_TEXT_PAGES = 300;

export interface Fingerprint { digest: string; prints: number[] }
export interface Verdict { status: 'approved' | 'pending'; note: string }

const pdfText = (data: Buffer): Promise<string> => openPdf(data, async (pdf) => {
  let text = '';
  for (let n = 1; n <= Math.min(pdf.numPages, MAX_TEXT_PAGES); n += 1) {
    const { items } = await (await pdf.getPage(n)).getTextContent();
    text += `${items.map((item) => ('str' in item ? item.str + (item.hasEOL ? ' ' : '') : '')).join('')} `;
  }
  return text;
});

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

const officeText = (pattern: RegExp) => (data: Buffer): string =>
  [...unzip(data)].filter(([name]) => pattern.test(name)).map(([, read]) => read()
    .replace(/<w:instrText.*?<\/w:instrText>/gs, '')
    // Word coupe un mot en plusieurs balises : seules les fins de paragraphe et de cellule séparent les mots.
    .replace(/<\/(w:p|a:p|si)>|<(w:br|a:br)\b[^>]*>/g, '\n')
    .replace(/<w:tab\b[^>]*>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&(\w+);/g, (_, name: string) => ENTITIES[name] ?? ' ')).join('\n');

const READERS: Record<string, (data: Buffer) => string | Promise<string>> = {
  pdf: pdfText, txt: (data) => data.toString('utf8'), docx: officeText(/^word\/document\.xml$/),
  pptx: officeText(/^ppt\/slides\/slide\d+\.xml$/), xlsx: officeText(/^xl\/sharedStrings\.xml$/),
};

/** Texte du document, vide s'il est illisible ou d'un format sans texte accessible. */
export const textOf = async (data: Buffer, extension: string): Promise<string> =>
  Promise.resolve(data).then(READERS[extension] ?? (() => '')).catch(() => '');

// Assez pour lire un document, sans envoyer un roman au navigateur.
const PREVIEW_CHARS = 100_000;

/** Une vidéo ou une image n'est pas même ouverte : elle peut peser 500 Mo. */
export const previewText = async (path: string, extension: string): Promise<string> =>
  extension in READERS ? (await textOf(await readFile(path), extension)).trim().slice(0, PREVIEW_CHARS) : '';

export const printsOf = (text: string): number[] => {
  const words = text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  const prints = new Set<number>();
  for (let i = 0; i + WORDS <= words.length; i += 1) {
    const print = hash('sha1', words.slice(i, i + WORDS).join(' '), 'buffer').readInt32BE();
    if (print % KEEP_ONE_IN === 0) prints.add(print);
  }
  return [...prints];
};

export const fingerprint = async (path: string, extension: string): Promise<Fingerprint> => {
  const data = await readFile(path);
  return { digest: createHash('sha256').update(data).digest('hex'), prints: printsOf(await textOf(data, extension)) };
};

interface Match { title: string; status: string; same: boolean; shared: number; size: number }

const matchesOf = (db: Db, { digest, prints }: Fingerprint): Promise<Match[]> =>
  rows(db, `
    SELECT title, status, digest = $1 AS same, cardinality(prints) AS size,
      cardinality(ARRAY(SELECT unnest(prints) INTERSECT SELECT unnest($2::int[]))) AS shared
    FROM resources WHERE digest = $1 OR prints && $2::int[] ORDER BY same DESC, shared DESC`, [digest, prints]);

// Un document assemblé à partir de plusieurs autres ne ressemble assez à aucun d'eux pris seul.
const knownShare = async (db: Db, prints: number[]): Promise<number> => {
  const found = await one<{ known: number }>(db, `
    SELECT cardinality(ARRAY(SELECT unnest($1::int[]) INTERSECT SELECT unnest(prints) FROM resources WHERE prints && $1::int[])) AS known`, [prints]);
  return (found?.known ?? 0) / prints.length;
};

/** Refuse une copie, valide un document nouveau, laisse le doute au modérateur. */
export const examine = async (db: Db, print: Fingerprint): Promise<Verdict> => {
  const count = print.prints.length;
  const pending = (note: string): Verdict => ({ status: 'pending', note });
  const matches = await matchesOf(db, print);
  const copies = matches.filter((m) => m.same || (count >= MIN_PRINTS && m.shared >= COPY * count));
  const copy = copies.find((m) => m.status !== 'rejected');
  if (copy) throw fail(409, `Ce document existe déjà sur la plateforme, sous le titre « ${copy.title} ».`);
  if (copies[0]) return pending(`Déjà refusé sous le titre « ${copies[0].title} ».`);
  if (count < MIN_PRINTS) return pending('Trop peu de texte lisible pour comparer ce document.');
  const share = await knownShare(db, print.prints);
  const included = matches.find((m) => m.size >= MIN_PRINTS && m.shared >= COPY * m.size);
  if (included) return pending(`Reprend presque tout « ${included.title} ».`);
  if (share >= DOUBT) return pending(`${Math.round(share * 100)} % du texte existe déjà, surtout dans « ${matches[0]?.title} ».`);
  return { status: 'approved', note: '' };
};

/** Les documents déposés avant cette vérification doivent aussi servir de référence. */
export const fingerprintMissing = async (db: Db, filesDir: string): Promise<void> => {
  for (const r of await rows<{ id: string; fileId: string; type: string }>(db, 'SELECT id, file_id AS "fileId", lower(file_type) AS type FROM resources WHERE digest IS NULL AND file_id IS NOT NULL')) {
    try {
      const { digest, prints } = await fingerprint(join(filesDir, r.fileId), r.type);
      await db.query('UPDATE resources SET digest = $2, prints = $3 WHERE id = $1', [r.id, digest, prints]);
    } catch (error) {
      console.error(`Document ${r.id} non comparé :`, (error as Error).message);
    }
  }
};
