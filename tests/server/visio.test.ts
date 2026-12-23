import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { id, inDays, start, type Client, type Server } from './helpers';

let server: Server;
let tutor: Client;
let learner: Client;
let other: Client;
let tutorId = '';
let origin = '';

beforeAll(async () => {
  server = await start();
  tutor = await server.register('Marie Tchamba');
  learner = await server.register('Paul Ndongo');
  other = await server.register('Eva Ngono');
  tutorId = (await tutor.state()).userId;
  await server.app.listen({ port: 0, host: '127.0.0.1' });
  origin = `http://127.0.0.1:${(server.app.server.address() as AddressInfo).port}`;
});
afterAll(() => server.stop());

const book = async (mode = 'Distanciel') => {
  const session = { id: id('se'), partnerId: tutorId, role: 'learner', subject: 'Python', topic: 'Boucles', icon: 'code', date: inDays(3), startTime: '18:00', hours: 0.5, mode };
  expect(await learner.status('POST', '/sessions', session)).toBe(200);
  return session.id;
};
const move = (who: Client, session: string, status: string) => who.status('PATCH', `/sessions/${session}`, { status });

/** Place la séance pour qu'elle commence dans n minutes, à l'heure du Cameroun. */
const startsIn = (session: string, minutes: number) => {
  const [date, time] = new Date(Date.now() + 3_600_000 + minutes * 60_000).toISOString().split('T');
  return server.pool.query('UPDATE tutoring_sessions SET date = $2, start_time = $3 WHERE id = $1', [session, date, time!.slice(0, 5)]);
};

const enter = async (who: Client, session: string) => {
  const abort = new AbortController();
  const response = await fetch(`${origin}/api/sessions/${session}/visio`, { headers: { cookie: who.cookie }, signal: abort.signal });
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  /** Prochain événement utile ; undefined quand le serveur a fermé la salle. */
  const next = async (): Promise<{ event: string; data: Record<string, unknown> } | undefined> => {
    while (!buffer.includes('\n\n')) {
      const { done, value } = await reader.read();
      if (done) return undefined;
      buffer += value;
    }
    const [block = ''] = buffer.split('\n\n');
    buffer = buffer.slice(block.length + 2);
    const [event = '', data = ''] = block.split('\n').map((line) => line.replace(/^\w+: /, ''));
    return event === 'alive' ? next() : { event, data: JSON.parse(data) as Record<string, unknown> };
  };
  return { status: response.status, next, quit: () => abort.abort() };
};

const signal = (who: Client, session: string, round: number, type = 'offer') => who.status('POST', `/sessions/${session}/visio`, { round, sdp: { type, sdp: 'v=0' } });

describe('visio', () => {
  it('envoie le lien à l’apprenant quand la séance à distance est acceptée, pas avant ni pour une séance sur place', async () => {
    const session = await book();
    const messages = async () => (await learner.state()).conversations.flatMap((c) => c.messages);
    expect(await messages()).toHaveLength(0);
    expect(await move(tutor, session, 'accepted')).toBe(200);
    expect(await messages()).toMatchObject([{ fromMe: false, text: expect.stringMatching(new RegExp(`Python.*#/visio/${session}$`)) }]);
    expect((await learner.state()).notifications.map((n) => n.title)).toContain('Lien de visio reçu');

    await move(tutor, await book('Présentiel'), 'accepted');
    expect(await messages()).toHaveLength(1);
    await server.pool.query('DELETE FROM tutoring_sessions');
  });

  it('n’ouvre la salle qu’aux deux participants, pendant le créneau d’une séance acceptée', async () => {
    const session = await book();
    const status = async (who: Client) => { const room = await enter(who, session); room.quit(); return room.status; };
    await startsIn(session, -5);
    expect(await status(learner)).toBe(403);
    await move(tutor, session, 'accepted');
    expect(await status(learner)).toBe(200);
    expect(await status(other)).toBe(404);
    expect(await status(server.client())).toBe(401);
    await startsIn(session, 5);
    expect(await status(learner)).toBe(403);
    await startsIn(session, -31);
    expect(await status(learner)).toBe(403);
    expect(await signal(learner, session, 1)).toBe(403);
    await startsIn(session, -5);
    await move(learner, session, 'cancelled');
    expect(await status(learner)).toBe(403);
  });

  it('met les deux participants en relation, ignore les échanges périmés et signale un départ', async () => {
    const session = await book();
    await startsIn(session, -5);
    await move(tutor, session, 'accepted');
    const a = await enter(learner, session);
    expect(await signal(learner, session, 1)).toBe(409);
    const b = await enter(tutor, session);
    expect(await a.next()).toEqual({ event: 'ready', data: { round: 1, caller: false } });
    expect(await b.next()).toEqual({ event: 'ready', data: { round: 1, caller: true } });
    expect(await signal(tutor, session, 1)).toBe(200);
    expect(await a.next()).toEqual({ event: 'signal', data: { round: 1, sdp: { type: 'offer', sdp: 'v=0' } } });
    expect(await signal(tutor, session, 2)).toBe(409);
    expect(await signal(tutor, session, 1, 'pirate')).toBe(400);

    const second = await enter(learner, session);
    expect(await a.next()).toEqual({ event: 'replaced', data: {} });
    expect(await a.next()).toBeUndefined();
    expect(await second.next()).toMatchObject({ event: 'ready', data: { round: 2 } });
    expect(await b.next()).toMatchObject({ event: 'ready', data: { round: 2 } });
    second.quit();
    expect(await b.next()).toEqual({ event: 'left', data: {} });
  });
});
