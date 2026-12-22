import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ADMIN, coinsOf, id, inDays, start, type Client, type Server } from './helpers';

let server: Server;
let tutor: Client;
let learner: Client;
let other: Client;
let admin: Client;
let tutorId = '';

beforeAll(async () => {
  server = await start();
  tutor = await server.register('Marie Tchamba');
  learner = await server.register('Paul Ndongo');
  other = await server.register('Eva Ngono');
  admin = await server.login(ADMIN.email, ADMIN.password);
  tutorId = (await tutor.state()).userId;
});
afterAll(() => server.stop());

const request = async (hours = 1, by = learner) => {
  const session = { id: id('se'), partnerId: tutorId, role: 'learner', subject: 'Python', topic: 'Boucles', icon: 'code', date: inDays(3), startTime: '18:00', hours, mode: 'Distanciel' };
  return { id: session.id, status: await by.status('POST', '/sessions', session) };
};
const move = (who: Client, session: string, status: string) => who.status('PATCH', `/sessions/${session}`, { status });
const validate = (who: Client, session: string) => who.status('POST', `/sessions/${session}/validation`, {});
const balances = async () => [coinsOf(await tutor.state()), coinsOf(await learner.state())];
const RATING = { teaching: 5, punctuality: 4, clarity: 5, commitment: 5, mastery: 4 };

describe('séances', () => {
  it('de la demande au paiement : chacun son rôle, paiement après double validation, une seule fois', async () => {
    const s = await request();
    expect(s.status).toBe(200);
    expect((await tutor.state()).notifications[0]).toMatchObject({ title: 'Nouvelle demande' });
    expect(await move(learner, s.id, 'accepted')).toBe(403);
    expect(await move(other, s.id, 'accepted')).toBe(404);
    expect(await move(tutor, s.id, 'completed')).toBe(409);
    expect(await move(tutor, s.id, 'accepted')).toBe(200);
    expect(await move(tutor, s.id, 'confirmed')).toBe(403);
    expect(await move(learner, s.id, 'confirmed')).toBe(200);
    expect(await move(tutor, s.id, 'ongoing')).toBe(200);
    expect(await validate(learner, s.id)).toBe(409);
    expect(await move(tutor, s.id, 'completed')).toBe(200);
    expect(await validate(learner, s.id)).toBe(200);
    expect(await balances()).toEqual([60, 60]);

    const twice = await Promise.all([validate(tutor, s.id), validate(tutor, s.id)]);
    expect(twice.sort()).toEqual([200, 409]);
    expect(await balances()).toEqual([120, 0]);
    expect(await move(learner, s.id, 'disputed')).toBe(409);

    expect(await learner.status('POST', `/sessions/${s.id}/rating`, { criteria: { ...RATING, mastery: 0 } })).toBe(409);
    expect(await learner.status('POST', `/sessions/${s.id}/rating`, { criteria: RATING })).toBe(200);
    expect(await learner.status('POST', `/sessions/${s.id}/rating`, { criteria: RATING })).toBe(409);
    expect((await tutor.state()).reviews).toHaveLength(1);
  });

  it('refuse une réservation que le solde disponible ne couvre pas', async () => {
    expect((await request(1)).status).toBe(409);
    const s = await request(1, other);
    expect(s.status).toBe(200);
    expect((await request(0.5, other)).status).toBe(409);
    await move(other, s.id, 'cancelled');
    expect((await request(0.5, other)).status).toBe(200);
  });

  it('refuse une date passée, soi-même et un partenaire inconnu', async () => {
    const base = { role: 'tutor', subject: 'Python', topic: 'Boucles', icon: 'code', startTime: '18:00', hours: 1, mode: 'Distanciel' };
    expect(await tutor.status('POST', '/sessions', { ...base, id: id('se'), partnerId: tutorId, date: inDays(2) })).toBe(400);
    expect(await learner.status('POST', '/sessions', { ...base, id: id('se'), partnerId: tutorId, date: inDays(-1) })).toBe(400);
    expect(await learner.status('POST', '/sessions', { ...base, id: id('se'), partnerId: 'inconnu', date: inDays(2) })).toBe(404);
  });

  it('un litige n’est tranché que par l’administrateur, et payé une seule fois', async () => {
    const rich = await server.register('Kevin Essomba');
    const s = await request(1, rich);
    await move(tutor, s.id, 'accepted');
    await move(rich, s.id, 'confirmed');
    await move(tutor, s.id, 'ongoing');
    await move(tutor, s.id, 'completed');
    expect(await move(rich, s.id, 'disputed')).toBe(200);
    expect(await move(tutor, s.id, 'completed')).toBe(409);
    expect(await tutor.status('POST', `/admin/sessions/${s.id}/resolution`, { outcome: 'pay' })).toBe(403);
    expect(await admin.status('POST', `/admin/sessions/${s.id}/resolution`, { outcome: 'pay' })).toBe(200);
    expect(await admin.status('POST', `/admin/sessions/${s.id}/resolution`, { outcome: 'pay' })).toBe(409);
    expect(coinsOf(await rich.state())).toBe(0);
  });

  it('la base refuse toute retouche de l’historique', async () => {
    for (const sql of ['UPDATE transactions SET amount = 9999', 'DELETE FROM transactions', 'TRUNCATE transactions']) {
      await expect(server.pool.query(sql)).rejects.toThrow(/ne peut pas être modifié/);
    }
  });
});
