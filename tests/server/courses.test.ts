import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { LessonComment } from '@/types/courses';
import type { Page } from '@/types/skillswap';
import { coinsOf, id, inDays, start, type Client, type Server } from './helpers';

let server: Server;
let author: Client;
let reader: Client;
beforeAll(async () => {
  server = await start();
  [author, reader] = [await server.register('Marie Talla'), await server.register('Paul Ngono')];
});
afterAll(() => server.stop());

const send = async (who: Client, purpose: string, name: string) => (await who.upload(purpose, name)).json<{ id: string; url: string }>();
const newLesson = async (title: string, files: { id: string }[] = []) => ({ id: id('ls'), title, seconds: 120, src: (await send(author, 'video', 'v.mp4')).url, preview: false, files });
const courseWith = (lessons: object[], more = {}) => ({ id: id('cr'), title: 'SQL en pratique', subtitle: '', description: 'Des requêtes simples aux jointures.', objectives: ['Requêter'], topic: 'sql', level: 'Débutant', sections: [{ title: 'Début', lessons }], ...more });
const buy = (who: Client, course: string) => who.status('POST', `/courses/${course}/purchase`, {});
const seen = async (course: string) => (await reader.state()).courses.find((c) => c.id === course);
const onDisk = (file: string) => existsSync(join(server.filesDir, file));

describe('formation de l’auteur', () => {
  it('se modifie par son auteur seul, garde la progression et efface les fichiers retirés', async () => {
    const [cover, doc, zip] = [await send(author, 'attachment', 'photo.webp'), await send(author, 'lesson', 'cours.pdf'), await send(author, 'lesson', 'code.zip')];
    const [kept, dropped] = [await newLesson('Gardée', [doc]), await newLesson('Retirée', [zip])];
    const course = courseWith([kept, dropped], { coverUrl: cover.url });
    expect(await author.status('POST', '/courses', course)).toBe(200);
    expect(await seen(course.id)).toMatchObject({ coverUrl: cover.url, sections: [{ lessons: [{ files: [{ id: doc.id, name: 'cours.pdf' }] }, { files: [{ name: 'code.zip' }] }] }] });
    expect(await buy(reader, course.id)).toBe(200);
    expect([await reader.status('GET', `/files/${cover.id}`), await reader.status('GET', `/files/${doc.id}`)]).toEqual([200, 200]);
    await reader.call('POST', `/lessons/${kept.id}/completion`, {});

    const added = await newLesson('Ajoutée');
    const next = { ...course, title: 'SQL avancé', coverUrl: undefined, sections: [{ title: 'Suite', lessons: [added, { ...kept, title: 'Renommée', seconds: 1, src: added.src }] }] };
    expect(await reader.status('PUT', `/courses/${course.id}`, next)).toBe(403);
    expect(await author.status('PUT', `/courses/${course.id}`, next)).toBe(200);
    const after = (await seen(course.id))!;
    expect(after).toMatchObject({ title: 'SQL avancé', sections: [{ title: 'Suite', lessons: [{ title: 'Ajoutée' }, { title: 'Renommée', seconds: 120, src: kept.src }] }] });
    expect(after.coverUrl).toBeUndefined();
    expect((await reader.state()).progress[course.id]!.completed).toEqual([kept.id]);
    expect([cover.id, zip.id, dropped.src.split('/').pop()!, doc.id].map(onDisk)).toEqual([false, false, false, true]);

    expect(await reader.status('DELETE', `/courses/${course.id}`)).toBe(403);
    expect(await author.status('DELETE', `/courses/${course.id}`)).toBe(200);
    expect(await seen(course.id)).toBeUndefined();
    expect([doc.id, kept.src.split('/').pop()!].map(onDisk)).toEqual([false, false]);
  });

  it('refuse le fichier d’un autre, un format interdit, et annule tout en cas d’erreur', async () => {
    const foreign = await send(reader, 'lesson', 'autre.pdf');
    const lesson = await newLesson('Intro');
    const course = courseWith([lesson]);
    expect(await author.status('POST', '/courses', courseWith([{ ...lesson, files: [foreign] }]))).toBe(404);
    expect(await author.status('POST', '/courses', { ...course, coverUrl: lesson.src })).toBe(400);
    expect(await author.status('POST', '/courses', course)).toBe(200);
    expect(await author.status('PUT', `/courses/${course.id}`, { ...course, sections: [{ title: 'X', lessons: [{ ...(await newLesson('Neuve')), files: [foreign] }] }] })).toBe(404);
    expect((await seen(course.id))!.sections[0]!.lessons[0]!.title).toBe('Intro');
    expect(onDisk(lesson.src.split('/').pop()!)).toBe(true);
    expect((await author.upload('lesson', 'virus.exe')).statusCode).toBe(400);
    expect((await author.upload('lesson', 'faux.zip', 'pas une archive')).statusCode).toBe(400);
    expect((await author.upload('lesson', 'code.rar')).statusCode).toBe(200);
  });
});

describe('achat', () => {
  it('coûte 1 SkillCoin par minute, une seule fois, et ouvre les vidéos et leurs fichiers', async () => {
    const buyer = await server.register('Yann Mbarga');
    const doc = await send(author, 'lesson', 'cours.pdf');
    const free = { ...(await newLesson('Aperçu')), preview: true };
    const paid = { ...(await newLesson('Suite', [doc])), seconds: 1700 };
    const course = courseWith([free, paid]);
    await author.call('POST', '/courses', course);
    const files = () => Promise.all([free.src, paid.src, doc.url].map((url) => buyer.status('GET', url.replace('/api', ''))));
    const coins = async () => [coinsOf(await buyer.state()), coinsOf(await author.state())];
    const [before, authorBefore] = await coins();

    expect(await files()).toEqual([200, 404, 404]);
    expect(await buyer.status('PUT', `/lessons/${paid.id}/position`, { seconds: 5 })).toBe(403);
    expect(await buyer.status('POST', `/lessons/${paid.id}/completion`, {})).toBe(403);
    expect(await buyer.status('POST', `/lessons/${paid.id}/view`, { played: 1700 })).toBe(403);

    expect((await Promise.all([buy(buyer, course.id), buy(buyer, course.id)])).sort()).toEqual([200, 409]);
    expect(await coins()).toEqual([before! - 30, authorBefore! + 30]);
    expect(await files()).toEqual([200, 200, 200]);
    expect(await buyer.status('PUT', `/lessons/${paid.id}/position`, { seconds: 5 })).toBe(200);
    expect([await buy(author, course.id), await buy(buyer, 'cr-inconnue')]).toEqual([409, 404]);
  });

  it('refuse les SkillCoins déjà réservés à une séance', async () => {
    const buyer = await server.register('Awa Ndiaye');
    const course = courseWith([await newLesson('Intro')]);
    await author.call('POST', '/courses', course);
    const session = { id: id('se'), partnerId: (await author.state()).userId, role: 'learner', subject: 'SQL', topic: 'Jointures', icon: 'database', date: inDays(2), startTime: '18:00', hours: 1, mode: 'Distanciel' };
    expect(await buyer.status('POST', '/sessions', session)).toBe(200);
    expect(await buy(buyer, course.id)).toBe(409);
    await buyer.call('PATCH', `/sessions/${session.id}`, { status: 'cancelled' });
    expect(await buy(buyer, course.id)).toBe(200);
  });
});

describe('votes et commentaires', () => {
  it('un vote par étudiant, modifiable, jamais par l’auteur', async () => {
    const lesson = await newLesson('Votée');
    const course = courseWith([lesson]);
    await author.call('POST', '/courses', course);
    const vote = (who: Client, value: string) => who.status('PUT', `/lessons/${lesson.id}/vote`, { vote: value });
    const counts = async () => { const l = (await seen(course.id))!.sections[0]!.lessons[0]!; return [l.likes, l.dislikes]; };
    expect([await vote(author, 'like'), await vote(reader, 'like')]).toEqual([403, 403]);
    await buy(reader, course.id);
    await vote(reader, 'like');
    await vote(reader, 'like');
    expect([await counts(), (await reader.state()).votes]).toEqual([[1, 0], { [lesson.id]: true }]);
    await vote(reader, 'dislike');
    expect(await counts()).toEqual([0, 1]);
    await vote(reader, 'none');
    expect(await counts()).toEqual([0, 0]);
    expect(await vote(reader, 'super')).toBe(400);
  });

  it('un commentaire est lu par tous, prévient l’auteur et n’est supprimé que par qui l’a écrit', async () => {
    const lesson = await newLesson('Commentée');
    const course = courseWith([lesson]);
    await author.call('POST', '/courses', course);
    const url = `/lessons/${lesson.id}/comments`;
    const comment = { id: id('cm'), text: ' <b>Très clair</b> ' };
    expect(await reader.status('POST', url, comment)).toBe(403);
    await buy(reader, course.id);
    expect(await reader.status('POST', url, { ...comment, text: '   ' })).toBe(400);
    expect(await reader.status('POST', url, comment)).toBe(200);
    expect((await author.call('GET', url)).json<Page<LessonComment>>()).toMatchObject({ total: 1, items: [{ author: 'Paul Ngono', text: '<b>Très clair</b>' }] });
    expect((await author.state()).notifications[0]).toMatchObject({ title: 'Nouveau commentaire' });
    expect(await server.client().status('GET', url)).toBe(401);
    expect(await author.status('DELETE', `/comments/${comment.id}`)).toBe(404);
    expect(await reader.status('DELETE', `/comments/${comment.id}`)).toBe(200);
    expect((await author.call('GET', url)).json<Page<LessonComment>>().total).toBe(0);
  });
});

describe('offres de tutorat', () => {
  it('portent sur une compétence certifiée de l’auteur et disparaissent avec la certification', async () => {
    const skill = { id: id('sk'), list: 'offers', name: 'Python', topic: 'python', level: 'Débutant', experience: '1 an', availability: 'Soir', mode: 'En ligne', rate: 60 };
    await author.call('POST', '/skills', skill);
    const offer = () => ({ id: id('of'), kind: 'offer', subject: 'Expert en tout', level: 'Avancé', mode: 'Distanciel', description: 'Cours particuliers.', hours: 1, skillId: skill.id });
    const listed = async () => (await reader.state()).listings.map((l) => [l.kind, l.subject, l.level]);
    expect(await author.status('POST', '/listings', offer())).toBe(403);
    expect(await author.status('POST', '/listings', { ...offer(), skillId: undefined })).toBe(403);
    await server.pool.query(`UPDATE skills SET validation = 'certified' WHERE id = $1`, [skill.id]);
    expect(await reader.status('POST', '/listings', offer())).toBe(403);
    expect(await author.status('POST', '/listings', offer())).toBe(200);
    expect(await listed()).toEqual([['offer', 'Python', 'Débutant']]);
    expect(await reader.status('POST', '/listings', { ...offer(), kind: 'request', skillId: undefined, subject: 'Aide en SQL' })).toBe(200);
    await author.call('PUT', `/skills/${skill.id}`, { ...skill, level: 'Avancé' });
    expect(await listed()).toEqual([['request', 'Aide en SQL', 'Avancé']]);
  });
});
