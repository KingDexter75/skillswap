import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AdminSessionRow, AdminUserRow, ChatMessage, Page } from '@/types/skillswap';
import { ADMIN, id, inDays, start, type Client, type Server } from './helpers';

let server: Server;
let paul: Client;
let eva: Client;
let admin: Client;
let conversation: string;

beforeAll(async () => {
  server = await start();
  paul = await server.register('Paul Ndongo');
  eva = await server.register('Eva Ngono');
  admin = await server.login(ADMIN.email, ADMIN.password);
  conversation = id('cv');
  await paul.call('POST', '/conversations', { id: conversation, partnerId: (await eva.state()).userId });
});
afterAll(() => server.stop());

const goals = { teachHours: 4, learnHours: 4 };

describe('lectures répétées', () => {
  it('répond 304 si rien n’a changé, puis la nouvelle version dès qu’une écriture a eu lieu', async () => {
    for (const path of ['/state', '/catalog']) {
      const { etag } = (await paul.call('GET', path)).headers;
      const again = await paul.call('GET', path, undefined, { 'if-none-match': etag });
      expect([again.statusCode, again.body]).toEqual([304, '']);
    }
    const { etag } = (await paul.call('GET', '/catalog')).headers;
    await eva.call('PATCH', '/profile', { city: 'Yaoundé' });
    const next = await paul.call('GET', '/catalog', undefined, { 'if-none-match': etag });
    expect(next.statusCode).toBe(200);
    expect(next.body).toContain('Yaoundé');
  });

  it('le catalogue exige un compte et ne contient aucun email', async () => {
    expect(await server.client().status('GET', '/catalog')).toBe(401);
    expect((await paul.call('GET', '/catalog')).body).not.toContain('@');
  });
});

describe('demande envoyée deux fois', () => {
  const key = (value: string) => ({ 'idempotency-key': value });

  it('n’est exécutée qu’une fois avec la même clé, propre à chaque compte', async () => {
    const send = (who: Client, messageId: string) => who.call('POST', `/conversations/${conversation}/messages`, { id: messageId, text: 'Bonjour' }, key('op-message-1'));
    const answers = await Promise.all([send(paul, id('ms')), send(paul, id('ms'))]);
    expect(answers.map((a) => a.statusCode).filter((s) => s !== 200 && s !== 503)).toEqual([]);
    expect((await send(paul, id('ms'))).json()).toEqual({ ok: true });
    expect((await paul.state()).conversations[0]!.messages).toHaveLength(1);
    await send(eva, id('ms'));
    expect((await paul.state()).conversations[0]!.messages).toHaveLength(2);
  });

  it('peut réussir plus tard après un refus', async () => {
    const buy = () => paul.call('POST', '/resources/absente/purchase', {}, key('op-achat-1'));
    expect([(await buy()).statusCode, (await buy()).statusCode]).toEqual([404, 404]);
  });
});

describe('demande venue d’un autre site', () => {
  it('est refusée, même avec le cookie de session', async () => {
    expect((await paul.call('PUT', '/goals', goals, { 'sec-fetch-site': 'cross-site' })).statusCode).toBe(403);
    expect((await paul.call('PUT', '/goals', goals, { 'sec-fetch-site': 'same-origin' })).statusCode).toBe(200);
  });
});

describe('contenu des fichiers', () => {
  it('doit correspondre à l’extension', async () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const status = async (name: string, content: BlobPart) => (await paul.upload('attachment', name, content)).statusCode;
    expect(await status('cours.pdf', '<script>alert(1)</script>')).toBe(400);
    expect(await status('photo.png', 'MZ programme')).toBe(400);
    expect(await status('notes.txt', new Uint8Array([77, 90, 0, 0]))).toBe(400);
    expect(await status('vide.pdf', '')).toBe(400);
    expect([await status('photo.png', png), await status('notes.txt', 'Résumé du cours')]).toEqual([200, 200]);
  });
});

describe('listes de l’administrateur', () => {
  const users = async (query: string) => (await admin.call('GET', `/admin/users?${query}`)).json<Page<AdminUserRow>>();

  it('sont filtrées et paginées par le serveur', async () => {
    expect(await users('page=1&q=NGONO')).toMatchObject({ total: 1, pages: 1, items: [{ name: 'Eva Ngono' }] });
    expect((await users('page=1&status=Suspendu')).total).toBe(0);
    expect((await users('page=1&q=%25')).total).toBe(0);
    await server.pool.query(`INSERT INTO users (id, email, password_hash, full_name, short_name, initials, university, faculty, field, level, city)
      SELECT 'x' || i, 'x' || i || '@t.cm', '', 'Test ' || i, 'T', 'T', 'U', '', '', '', '' FROM generate_series(1, 40) i`);
    const [first, last] = [await users('page=1'), await users('page=3')];
    expect([first.total, first.pages, first.items.length, last.items.length]).toEqual([42, 3, 20, 2]);
    expect(await admin.status('GET', '/admin/users?page=0')).toBe(400);
  });

  it('séances : seuls les litiges si demandé', async () => {
    await eva.call('POST', '/sessions', { id: id('se'), partnerId: (await paul.state()).userId, role: 'tutor', subject: 'SQL', topic: 'Jointures', icon: 'code', date: inDays(3), startTime: '10:00', hours: 1, mode: 'Distanciel' });
    const list = async (disputed: boolean) => (await admin.call('GET', `/admin/sessions?page=1&disputed=${disputed}`)).json<Page<AdminSessionRow>>();
    expect(await list(false)).toMatchObject({ total: 1, items: [{ participants: 'Eva N. · Paul N.', paid: false }] });
    expect((await list(true)).total).toBe(0);
  });
});

describe('longue conversation', () => {
  it('donne les 50 derniers messages, puis les précédents aux seuls participants', async () => {
    const { userId } = await paul.state();
    await server.pool.query(`INSERT INTO messages (id, conversation_id, sender_id, body, created_at) SELECT 'ms-long' || lpad(i::text, 3, '0'), $1, $2, 'n' || i, now() + i * interval '1 second' FROM generate_series(1, 70) i`, [conversation, userId]);
    const { messages, lastMessage } = (await eva.state()).conversations[0]!;
    expect([messages.length, messages[0]!.text, lastMessage]).toEqual([50, 'n21', 'n70']);
    const before = `/conversations/${conversation}/messages?before=${messages[0]!.id}`;
    const older = (await eva.call('GET', before)).json<ChatMessage[]>();
    expect([older.length, older.at(-1)!.text]).toEqual([22, 'n20']);
    expect(await admin.status('GET', before)).toBe(404);
  });
});

describe('mesures de vitesse', () => {
  it('sont acceptées sans compte depuis le site, refusées hors navigateur, contrôlées, et résumées pour l’administrateur', async () => {
    const send = (value: unknown, name = 'LCP') => server.client().status('POST', '/vitals', { route: 'landing', metrics: [{ name, value }] }, { 'sec-fetch-site': 'same-origin' });
    expect([await send(1000), await send(2000), await send(3000)]).toEqual([200, 200, 200]);
    expect([await send(-1), await send(10, 'AUTRE')]).toEqual([400, 400]);
    // Sans l'en-tête d'un vrai navigateur, l'écriture anonyme est refusée : un script ne peut pas fausser les mesures.
    expect(await server.client().status('POST', '/vitals', { route: 'landing', metrics: [{ name: 'LCP', value: 1 }] })).toBe(403);
    expect((await admin.state()).stats!.vitals).toEqual([{ name: 'LCP', p75: 2500, visits: 3 }]);
  });
});
