import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { deflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { countPages } from '../../server/pages';
import { pdf } from './helpers';

const dir = mkdtempSync(join(tmpdir(), 'pages-'));
const count = (extension: string, content: string | Buffer) => {
  const path = join(dir, `document.${extension}`);
  writeFileSync(path, content);
  return countPages(path, extension);
};

const zip = (files: Record<string, string>) => {
  const bodies: Buffer[] = [];
  const index: Buffer[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const data = deflateRawSync(text);
    const local = Buffer.alloc(30);
    local.write('PK\x03\x04', 'latin1');
    local.writeUInt16LE(name.length, 26);
    const entry = Buffer.alloc(46);
    entry.write('PK\x01\x02', 'latin1');
    entry.writeUInt16LE(8, 10);
    entry.writeUInt32LE(data.length, 20);
    entry.writeUInt16LE(name.length, 28);
    entry.writeUInt32LE(offset, 42);
    bodies.push(local, Buffer.from(name), data);
    index.push(entry, Buffer.from(name));
    offset += 30 + name.length + data.length;
  }
  const end = Buffer.alloc(22);
  end.write('PK\x05\x06', 'latin1');
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...bodies, ...index, end]);
};

const word = (body: string, pages?: number) => zip({ 'word/document.xml': `<w:t>${body}</w:t>`, ...(pages ? { 'docProps/app.xml': `<Pages>${pages}</Pages>` } : {}) });

describe('nombre de pages', () => {
  it('PDF', async () => expect(await count('pdf', pdf(37))).toBe(37));
  it('PPTX : diapositives, sans leurs annexes', async () =>
    expect(await count('pptx', zip({ 'ppt/slides/slide1.xml': '', 'ppt/slides/slide2.xml': '', 'ppt/slides/_rels/slide1.xml.rels': '' }))).toBe(2));
  it('XLSX : feuilles', async () => expect(await count('xlsx', zip({ 'xl/worksheets/sheet1.xml': '', 'xl/workbook.xml': '' }))).toBe(1));
  it('DOCX : nombre enregistré, sinon estimation', async () => {
    expect(await count('docx', word('court', 12))).toBe(12);
    expect(await count('docx', word('a'.repeat(8000)))).toBe(3);
    expect(await count('docx', word('a<w:lastRenderedPageBreak/>b', 1))).toBe(2);
  });
  it('TXT : estimation', async () => expect(await count('txt', 'a'.repeat(3501))).toBe(2));
  it('refuse un document illisible', async () => {
    for (const extension of ['pdf', 'docx', 'pptx', 'xlsx', 'doc']) await expect(count(extension, 'abîmé')).rejects.toThrow('comptées');
  });
});
