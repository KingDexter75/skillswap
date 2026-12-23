import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fingerprintMissing } from '../../server/duplicates';
import { ADMIN, coinsOf, id, pdf, start, type Client, type Server } from './helpers';

let server: Server;
let author: Client;
let copier: Client;
let admin: Client;

beforeAll(async () => {
  server = await start();
  [author, copier] = [await server.register('Lea Fotso'), await server.register('Paul Nkeng')];
  admin = await server.login(ADMIN.email, ADMIN.password);
});
afterAll(() => server.stop());

/** Texte de n mots, propre à chaque sujet. */
const words = (subject: string, n: number, from = 0) => Array.from({ length: n }, (_, i) => `${subject}${from + i}`).join(' ');

const send = async (who: Client, name: string, content: string) => {
  const reply = await who.upload('document', name, content);
  return { code: reply.statusCode, ...reply.json<{ id: string; status?: string; message?: string }>() };
};
const add = async (who: Client, title: string, content: string, name = 'cours.txt') => {
  const file = await send(who, name, content);
  const r = { id: id('rs'), fileId: file.id, title, subject: 'Droit', description: 'Résumé' };
  return { ...r, sent: file.status, code: await who.status('POST', '/resources', r) };
};
const found = async (title: string) => (await admin.state()).resources.find((r) => r.title === title);

describe('comparaison des documents', () => {
  it('publie et paie aussitôt un document nouveau', async () => {
    expect(await add(author, 'Droit civil', words('civil', 1000))).toMatchObject({ sent: 'approved', code: 200 });
    // 8 889 caractères, soit 3 pages : 60 + 3 x 2.
    expect(coinsOf(await author.state())).toBe(66);
    expect((await copier.state()).resources).toMatchObject([{ title: 'Droit civil', status: 'approved' }]);
  });

  it('refuse le même fichier, et le même texte retouché', async () => {
    for (const copy of [words('civil', 1000), `Mon cours ! ${words('CIVIL', 950).replace(/ /g, '\n')}`]) {
      expect(await send(copier, 'autre.txt', copy)).toMatchObject({ code: 409, message: 'Ce document existe déjà sur la plateforme, sous le titre « Droit civil ».' });
    }
    expect(coinsOf(await copier.state())).toBe(60);
  });

  it('laisse les ressemblances partielles au modérateur, avec la raison', async () => {
    await add(copier, 'Moitié copiée', `${words('civil', 500)} ${words('neuf', 500)}`);
    expect(await found('Moitié copiée')).toMatchObject({ status: 'pending', note: expect.stringMatching(/% du texte existe déjà, surtout dans « Droit civil »/) as string });
    await add(copier, 'Cours englobé', `${words('civil', 1000)} ${words('ajout', 5000)}`);
    expect(await found('Cours englobé')).toMatchObject({ status: 'pending', note: 'Reprend presque tout « Droit civil ».' });
    expect(coinsOf(await copier.state())).toBe(60);
  });

  it('un document sans texte va au modérateur, sa copie exacte est refusée', async () => {
    await add(author, 'Scan', pdf(3), 'scan.pdf');
    expect(await found('Scan')).toMatchObject({ status: 'pending', note: 'Trop peu de texte lisible pour comparer ce document.' });
    expect((await send(copier, 'scan.pdf', pdf(3))).code).toBe(409);
  });

  it('un document refusé par le modérateur ne revient pas automatiquement', async () => {
    const r = await add(author, 'Hors sujet', `${words('civil', 400)} ${words('spam', 600)}`);
    await admin.call('POST', `/admin/resources/${r.id}/review`, { approve: false });
    await add(copier, 'Nouvel essai', `${words('civil', 400)} ${words('spam', 600)}`);
    expect(await found('Nouvel essai')).toMatchObject({ status: 'pending', note: 'Déjà refusé sous le titre « Hors sujet ».' });
  });

  it('deux copies publiées au même instant : une seule passe', async () => {
    const text = words('course', 300);
    const files = await Promise.all([author, copier].map((who) => send(who, 'cours.txt', text)));
    const codes = await Promise.all([author, copier].map((who, i) => who.status('POST', '/resources', { id: id('rs'), fileId: files[i]!.id, title: 'Course', subject: 'Droit', description: 'x' })));
    expect(codes.sort()).toEqual([200, 409]);
  });

  it('reconnaît aussi les documents déposés avant cette vérification', async () => {
    await add(author, 'Ancien', words('ancien', 300));
    await server.pool.query(`UPDATE resources SET digest = NULL, prints = '{}' WHERE title = 'Ancien'`);
    expect((await send(copier, 'cours.txt', words('ancien', 300))).code).toBe(200);
    await fingerprintMissing(server.pool, server.filesDir);
    expect((await send(copier, 'cours.txt', words('ancien', 300))).code).toBe(409);
  });

  it('l’administrateur seul lit le texte d’un document', async () => {
    const r = await add(author, 'À lire', words('lecture', 300));
    expect((await admin.call('GET', `/admin/resources/${r.id}/text`)).json()).toEqual({ text: words('lecture', 300) });
    expect(await author.status('GET', `/admin/resources/${r.id}/text`)).toBe(403);
    expect(await admin.status('GET', '/admin/resources/rs-inconnue/text')).toBe(404);
  });
});
