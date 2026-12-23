import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ADMIN, coinsOf, id, pdf, start, type Client, type Server } from './helpers';

let server: Server;
let author: Client;
let reader: Client;
let other: Client;
let admin: Client;

beforeAll(async () => {
  server = await start();
  author = await server.register('Marie Tchamba');
  reader = await server.register('Paul Ndongo');
  other = await server.register('Eva Ngono');
  admin = await server.login(ADMIN.email, ADMIN.password);
});
afterAll(() => server.stop());

const coins = async (who: Client) => coinsOf(await who.state());

describe('messages et fichiers', () => {
  it('seuls les deux participants lisent la conversation et sa pièce jointe', async () => {
    const authorId = (await author.state()).userId;
    const conversation = id('cv');
    await reader.call('POST', '/conversations', { id: conversation, partnerId: authorId });
    const file = (await reader.upload('attachment', 'notes.pdf')).json<{ id: string }>();
    expect(await reader.status('POST', `/conversations/${conversation}/messages`, { id: id('ms'), text: '', fileId: file.id })).toBe(200);
    expect((await author.state()).conversations[0]).toMatchObject({ unread: 1, messages: [{ fromMe: false, attachment: { name: 'notes.pdf', kind: 'pdf' } }] });
    expect((await author.call('GET', `/files/${file.id}`)).headers['x-accel-redirect']).toBe(`/_files/${file.id}`);

    expect((await other.state()).conversations).toEqual([]);
    expect(await other.status('GET', `/files/${file.id}`)).toBe(404);
    expect(await server.client().status('GET', `/files/${file.id}`)).toBe(401);
    expect(await other.status('POST', `/conversations/${conversation}/messages`, { id: id('ms'), text: 'Bonjour' })).toBe(404);
    // Joindre l'identifiant du fichier d'un autre ne doit pas en donner l'accès.
    const own = id('cv');
    await other.call('POST', '/conversations', { id: own, partnerId: authorId });
    expect(await other.status('POST', `/conversations/${own}/messages`, { id: id('ms'), text: '', fileId: file.id })).toBe(404);
    expect(await reader.status('POST', `/conversations/${conversation}/messages`, { id: id('ms'), text: '  ' })).toBe(400);
  });

  it('donne le texte d’un document partagé aux seuls participants, pour l’aperçu', async () => {
    const conversation = id('cv');
    await reader.call('POST', '/conversations', { id: conversation, partnerId: (await author.state()).userId });
    const { conversations } = await reader.state();
    const share = async (name: string, content?: string) => {
      const file = (await reader.upload('attachment', name, content)).json<{ id: string }>();
      await reader.call('POST', `/conversations/${conversations[0]!.id}/messages`, { id: id('ms'), text: '', fileId: file.id });
      return `/files/${file.id}/text`;
    };
    const notes = await share('notes.txt', 'Chapitre premier');
    expect((await author.call('GET', notes)).json()).toEqual({ text: 'Chapitre premier' });
    expect(await other.status('GET', notes)).toBe(404);
    expect(await server.client().status('GET', notes)).toBe(401);
    expect((await author.call('GET', await share('photo.webp'))).json()).toEqual({ text: '' });
  });

  it('refuse les formats interdits', async () => {
    expect((await reader.upload('attachment', 'virus.exe')).statusCode).toBe(400);
    expect((await reader.upload('video', 'cours.avi')).statusCode).toBe(400);
    expect((await reader.upload('document', 'page.html')).statusCode).toBe(400);
  });
});

describe('administration', () => {
  it('reste fermée aux étudiants, même par une adresse encodée, et les emails des autres sont masqués', async () => {
    expect(await reader.status('PUT', '/admin/weights', {})).toBe(403);
    expect(await reader.status('DELETE', '/admin/reports/x')).toBe(403);
    expect(await reader.status('DELETE', '/%61dmin/reports/x')).toBe(403);
    const state = await reader.state();
    expect([state.reports, state.stats]).toEqual([[], null]);
    expect(await reader.status('GET', '/admin/users?page=1')).toBe(403);
    expect(await reader.status('GET', '/admin/sessions?page=1')).toBe(403);
    expect(state.peers.length).toBeGreaterThan(0);
    expect(state.peers.every((p) => p.email === '' && p.reviews.length === 0)).toBe(true);
  });

  it('un signalement arrive chez l’administrateur, qui le clôt', async () => {
    const report = { id: id('rp'), reason: 'Propos insultants', target: 'Eva N.', severity: 'Moyenne' };
    await reader.call('POST', '/reports', report);
    expect((await admin.state()).reports).toMatchObject([{ id: report.id, reporter: 'Paul N.' }]);
    await admin.call('DELETE', `/admin/reports/${report.id}`);
    expect((await admin.state()).reports).toEqual([]);
  });
});

describe('ressources', () => {
  it('publication payée après validation, achat unique, fichier réservé à l’acheteur', async () => {
    const file = (await author.upload('document', 'cours.pdf', pdf(20))).json<{ id: string }>();
    const r = { id: id('rs'), fileId: file.id, title: 'Cours de SQL', subject: 'Bases de données', description: 'Jointures', pages: 400 };
    expect(await other.status('POST', '/resources', r)).toBe(404);
    expect(await author.status('POST', '/resources', r)).toBe(200);
    expect(await coins(author)).toBe(60);
    expect((await reader.state()).resources).toEqual([]);
    expect(await reader.status('POST', `/resources/${r.id}/purchase`, {})).toBe(409);

    expect(await admin.status('POST', `/admin/resources/${r.id}/review`, { approve: true })).toBe(200);
    expect(await admin.status('POST', `/admin/resources/${r.id}/review`, { approve: true })).toBe(409);
    expect(await coins(author)).toBe(100);

    expect(await reader.status('GET', `/resources/${r.id}/file`)).toBe(403);
    expect((await Promise.all([1, 2].map(() => reader.status('POST', `/resources/${r.id}/purchase`, {})))).sort()).toEqual([200, 409]);
    expect([await coins(reader), await coins(author)]).toEqual([40, 120]);
    expect(await reader.status('GET', `/resources/${r.id}/file`)).toBe(200);
    expect(await author.status('POST', `/resources/${r.id}/purchase`, {})).toBe(409);

    expect(await author.status('POST', `/admin/resources/${r.id}/withdraw`, {})).toBe(403);
    expect((await Promise.all([1, 2].map(() => admin.status('POST', `/admin/resources/${r.id}/withdraw`, {})))).sort()).toEqual([200, 409]);
    // Les 40 points de publication sont repris, les 20 de la vente restent, et l'acheteur garde son document.
    expect(await coins(author)).toBe(80);
    expect((await other.state()).resources).toEqual([]);
    expect((await reader.state()).resources).toMatchObject([{ id: r.id, status: 'rejected' }]);
    expect(await reader.status('GET', `/resources/${r.id}/file`)).toBe(200);
    expect(await other.status('POST', `/resources/${r.id}/purchase`, {})).toBe(409);
  });
});

describe('formations', () => {
  it('une vidéo publiée est lisible par un autre étudiant et rapporte une seule fois, après une vraie lecture', async () => {
    const video = (await author.upload('video', 'intro.mp4')).json<{ url: string }>();
    const lesson = { id: id('ls'), title: 'Intro', seconds: 120, src: video.url, preview: true };
    const course = { id: id('cr'), title: 'SQL en pratique', subtitle: '', description: 'Des requêtes simples aux jointures.', objectives: ['Écrire une requête'], topic: 'sql', level: 'Débutant', sections: [{ id: id('sc'), title: 'Début', lessons: [lesson] }] };
    expect(await other.status('POST', '/courses', course)).toBe(404);
    expect(await author.status('POST', '/courses', course)).toBe(200);
    expect((await reader.state()).courses[0]).toMatchObject({ title: course.title, authorName: 'Marie T.' });
    expect(await reader.status('GET', video.url.replace('/api', ''))).toBe(200);

    const before = await coins(author);
    const view = async (who: Client) => (await who.call('POST', `/lessons/${lesson.id}/view`, { played: 120 })).json<{ rewarded: boolean }>().rewarded;
    expect(await view(reader)).toBe(false);
    await reader.call('PUT', `/lessons/${lesson.id}/position`, { seconds: 5 });
    expect(await view(reader)).toBe(false);
    await server.pool.query(`UPDATE lesson_progress SET started_at = now() - interval '2 minutes'`);
    expect([await view(reader), await view(reader), await view(author)]).toEqual([true, false, false]);
    expect(await coins(author)).toBe(before + 2);
  });
});
