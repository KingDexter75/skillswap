import { readFile } from 'node:fs/promises';
import { inflateRawSync } from 'node:zlib';
import { getDocument, type PDFDocumentProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { fail } from './http';

// Une page A4 dense : l'estimation reste prudente, car les pages rapportent des SkillCoins.
const CHARS_PER_PAGE = 3500;
// Une petite archive piégée peut se décompresser en plusieurs Go.
const MAX_UNZIPPED = 50 * 1024 * 1024;

const estimate = (text: string) => Math.max(1, Math.ceil(text.trim().length / CHARS_PER_PAGE));

export const openPdf = async <T>(data: Buffer, use: (pdf: PDFDocumentProxy) => T | Promise<T>): Promise<T> => {
  const task = getDocument({ data: new Uint8Array(data), verbosity: 0 });
  return task.promise.then(use).finally(() => task.destroy());
};

/** Fichiers d'une archive ZIP (DOCX, PPTX et XLSX en sont) : nom et lecture à la demande. */
export const unzip = (zip: Buffer): Map<string, () => string> => {
  const files = new Map<string, () => string>();
  let room = MAX_UNZIPPED;
  const end = zip.lastIndexOf('PK\x05\x06', undefined, 'latin1');
  let at = zip.readUInt32LE(end + 16);
  for (let left = zip.readUInt16LE(end + 10); left > 0; left -= 1) {
    const [method, size, nameLength, start] = [zip.readUInt16LE(at + 10), zip.readUInt32LE(at + 20), zip.readUInt16LE(at + 28), zip.readUInt32LE(at + 42)];
    files.set(zip.toString('utf8', at + 46, at + 46 + nameLength), () => {
      const from = start + 30 + zip.readUInt16LE(start + 26) + zip.readUInt16LE(start + 28);
      const data = zip.subarray(from, from + size);
      const content = method === 0 ? data : inflateRawSync(data, { maxOutputLength: Math.max(1, room) });
      room -= content.length;
      return content.toString('utf8');
    });
    at += 46 + nameLength + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
  }
  return files;
};

const parts = (pattern: RegExp) => (data: Buffer) => [...unzip(data).keys()].filter((name) => pattern.test(name)).length;

const docxPages = (data: Buffer): number => {
  const files = unzip(data);
  const document = files.get('word/document.xml')!();
  const saved = Number(/<Pages>(\d+)<\/Pages>/.exec(files.get('docProps/app.xml')?.() ?? '')?.[1] ?? 0);
  // Certains logiciels inscrivent toujours 1 : on ne s'y fie qu'au-delà.
  return saved > 1 ? saved : Math.max(document.split('<w:lastRenderedPageBreak').length, estimate(document.replace(/<[^>]+>/g, '')));
};

// Ancien format Word : le nombre de pages est la propriété 14 du bloc « SummaryInformation », repéré par son identifiant.
const SUMMARY = Buffer.from('e0859ff2f94f6810ab9108002b27b3d9', 'hex');
const PAGE_COUNT = 14;

const docPages = (data: Buffer): number => {
  const id = data.indexOf(SUMMARY);
  const section = id - 28 + data.readUInt32LE(id + 16);
  for (let i = 0; i < data.readUInt32LE(section + 4); i += 1) {
    const property = section + 8 + i * 8;
    if (data.readUInt32LE(property) === PAGE_COUNT) return data.readUInt32LE(section + data.readUInt32LE(property + 4) + 4);
  }
  return 0;
};

const COUNTERS: Record<string, (data: Buffer) => number | Promise<number>> = {
  pdf: (data) => openPdf(data, (pdf) => pdf.numPages), docx: docxPages, doc: docPages, txt: (data) => estimate(data.toString('utf8')),
  pptx: parts(/^ppt\/slides\/slide\d+\.xml$/), xlsx: parts(/^xl\/worksheets\/sheet\d+\.xml$/),
};

/** Pages, diapositives ou feuilles du document. Elles fixent le gain et le prix : le navigateur n'a pas à les déclarer. */
export const countPages = async (path: string, extension: string): Promise<number> => {
  const data = await readFile(path);
  const pages = await Promise.resolve(data).then(COUNTERS[extension]).catch(() => 0);
  if (!pages) throw fail(400, 'Les pages de ce document n’ont pas pu être comptées : il est vide, abîmé ou protégé par un mot de passe. Enregistrez-le en PDF, puis réessayez.');
  return pages;
};
