import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { OpenTest } from '@/domain/skillTest';
import { claudeQuestions, geminiQuestions, relay, toQuestions, type AskQuestions } from '../../server/questions';
import { id, start, type Client, type Server } from './helpers';

// La bonne réponse est toujours la première : seul le serveur est censé le savoir.
const ask = vi.fn<AskQuestions>(() => Promise.resolve(Array.from({ length: 15 }, (_, i) => ({ prompt: `Question ${i}`, choices: ['a', 'b', 'c', 'd'], answer: 0 }))));
const right = (count: number) => Array.from({ length: 15 }, (_, i) => (i < count ? 0 : -1));

let server: Server;
beforeAll(async () => { server = await start(undefined, ask); });
afterAll(() => server.stop());

const publish = async (who: Client, level = 'Débutant') => {
  const skill = { id: id('sk'), list: 'offers', name: 'Python', topic: 'python', level, experience: '2 ans', availability: 'Soir', mode: 'En ligne', rate: 599, validation: 'certified' };
  expect(await who.status('POST', '/skills', skill)).toBe(200);
  return skill;
};
const begin = (who: Client, skill: string) => who.call('POST', `/skills/${skill}/test`, {});
const answer = (who: Client, skill: string, answers: number[]) => who.call('POST', `/skills/${skill}/test/answers`, { answers });
const own = async (who: Client) => (await who.state()).offers[0]!;

describe('test de compétence', () => {
  it('certifie à 12 sur 15, ignore le tarif et la validation envoyés, et ne montre jamais les réponses', async () => {
    const [awa, paul] = [await server.register('Awa Fotso'), await server.register('Paul Ewane')];
    const skill = await publish(awa);
    expect(await own(awa)).toMatchObject({ validation: 'declared', rate: 60 });
    const seen = async () => (await paul.state()).peers.find((p) => p.fullName === 'Awa Fotso')!.offers.length;
    expect(await seen()).toBe(0);
    expect((await begin(paul, skill.id)).statusCode).toBe(404);

    const opened = await begin(awa, skill.id);
    expect(opened.body).not.toContain('answer');
    expect(opened.json<OpenTest>().questions).toHaveLength(15);
    expect(ask).toHaveBeenLastCalledWith({ name: 'Python', topic: 'Python', level: 'Débutant' });
    expect((await answer(paul, skill.id, right(15))).statusCode).toBe(409);
    expect((await answer(awa, skill.id, right(11))).json()).toEqual({ correct: 11, total: 15, passed: false });
    expect((await answer(awa, skill.id, right(15))).statusCode).toBe(409);
    expect((await own(awa)).validation).toBe('declared');

    await begin(awa, skill.id);
    expect((await answer(awa, skill.id, right(12))).json()).toMatchObject({ passed: true });
    expect([(await own(awa)).validation, await seen()]).toEqual(['certified', 1]);
    await awa.call('PUT', `/skills/${skill.id}`, { ...skill, level: 'Avancé' });
    expect([(await own(awa)).validation, await seen()]).toEqual(['declared', 0]);
  });

  it('rend le même test après un rechargement, refuse hors délai et un niveau changé en cours de test', async () => {
    const luc = await server.register('Luc Mbida');
    const skill = await publish(luc);
    await begin(luc, skill.id);
    const calls = ask.mock.calls.length;
    await server.pool.query(`UPDATE skill_tests SET started_at = now() - interval '5 minutes' WHERE skill_id = $1`, [skill.id]);
    expect((await begin(luc, skill.id)).json<OpenTest>().seconds).toBe(300);
    expect(ask).toHaveBeenCalledTimes(calls);
    await server.pool.query(`UPDATE skill_tests SET started_at = now() - interval '11 minutes' WHERE skill_id = $1`, [skill.id]);
    expect((await answer(luc, skill.id, right(15))).statusCode).toBe(409);

    await begin(luc, skill.id);
    await luc.call('PUT', `/skills/${skill.id}`, { ...skill, level: 'Avancé' });
    expect((await answer(luc, skill.id, right(15))).json()).toMatchObject({ passed: true });
    expect((await own(luc)).validation).toBe('declared');
  });

  it('cinq tests par jour, même en recréant la compétence ; un échec de l’IA ne compte pas', async () => {
    const eva = await server.register('Eva Ngono');
    const skill = await publish(eva);
    ask.mockRejectedValueOnce(new Error('panne'));
    expect((await begin(eva, skill.id)).statusCode).toBe(503);
    for (let i = 0; i < 5; i += 1) {
      expect((await begin(eva, skill.id)).statusCode).toBe(200);
      await answer(eva, skill.id, right(0));
    }
    expect((await begin(eva, skill.id)).statusCode).toBe(429);
    await eva.call('DELETE', `/skills/${skill.id}`);
    expect((await begin(eva, (await publish(eva)).id)).statusCode).toBe(429);
  });

  it('deux clics ne paient qu’une génération', async () => {
    const lea = await server.register('Lea Manga');
    const skill = await publish(lea);
    const calls = ask.mock.calls.length;
    ask.mockImplementationOnce(async (s) => { await new Promise((r) => { setTimeout(r, 200); }); return ask.getMockImplementation()!(s); });
    const codes = await Promise.all([begin(lea, skill.id), begin(lea, skill.id)]);
    expect(codes.map((c) => c.statusCode).sort()).toEqual([200, 409]);
    expect(ask).toHaveBeenCalledTimes(calls + 1);
  });
});

describe('lecture de la réponse de l’IA', () => {
  const draft = (count: number, wrong = ['b', 'c', 'd']) => JSON.stringify({ questions: Array.from({ length: count }, (_, i) => ({ prompt: `Q${i}`, correct: 'a', wrong })) });
  it('garde 15 questions à 4 choix et suit la bonne réponse après mélange', () => {
    const questions = toQuestions(draft(16));
    expect(questions).toHaveLength(15);
    for (const q of questions) expect([q.choices.length, q.choices[q.answer]]).toEqual([4, 'a']);
  });
  it('rend les accents écrits en codes HTML', () => {
    expect(toQuestions(draft(15).replace(/"Q/g, '"&#201;tat d&#39;')).every((q) => q.prompt.startsWith('État d\''))).toBe(true);
  });
  it.each([
    ['&Agrave; l&#xE9;gende, gar&ccedil;on, h&ocirc;te, No&euml;l', 'À légende, garçon, hôte, Noël'],
    ['t&eacute;l&eacutecharger', 'télécharger'],
    ['c&oelig;ur, &laquo; l&rsquo;image &raquo;', 'cœur, « l’image »'],
    ['Que donne &lt;b&gt; ou &nbsp; ? /api?a=1&b=2', 'Que donne &lt;b&gt; ou &nbsp; ? /api?a=1&b=2'],
  ])('lit « %s »', (written, read) => {
    expect(toQuestions(draft(15).replace(/Q\d+/g, written))[0]!.prompt).toBe(read);
  });
  it('refuse un test incomplet ou des choix en double', () => {
    expect(() => toQuestions(draft(14))).toThrow('Test incomplet');
    expect(() => toQuestions(draft(15, ['a', 'c', 'd']))).toThrow('Test incomplet');
  });
});

describe('choix de l’IA', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
  const subject = { name: 'Python', topic: 'Python', level: 'Avancé' };
  const draft = JSON.stringify({ questions: Array.from({ length: 15 }, (_, i) => ({ prompt: `Q${i}`, correct: 'a', wrong: ['b', 'c', 'd'] })) });
  const json = (body: object, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const claudeOk = () => json({ content: [{ type: 'text', text: draft }], stop_reason: 'end_turn' });
  const noCredit = () => json({ type: 'error', error: { type: 'invalid_request_error', message: 'Your credit balance is too low' } }, 400);
  const limited = () => json({ type: 'error', error: { type: 'rate_limit_error', message: 'limit' } }, 429);
  const geminiOk = () => json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'réflexion', thought: true }, { text: draft }] } }] });
  const answers = (claude: () => Response, gemini: () => Response) => {
    const called: string[] = [];
    const stub = vi.fn((url: string | URL | Request, init?: RequestInit) => {
      const name = String(url instanceof Request ? url.url : url).includes('googleapis') ? 'gemini' : 'claude';
      called.push(name);
      if (name === 'gemini') expect([new Headers(init!.headers).get('x-goog-api-key'), String(init!.body).includes('cle-gemini')]).toEqual(['cle-gemini', false]);
      return Promise.resolve(name === 'gemini' ? gemini() : claude());
    });
    vi.stubGlobal('fetch', stub);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    return called;
  };
  const both = () => relay([claudeQuestions('cle-claude'), geminiQuestions('cle-gemini', 'gemini-test')])!;

  it('Claude répond en premier, Gemini n’est pas sollicité', async () => {
    const called = answers(claudeOk, geminiOk);
    expect(await both()(subject)).toHaveLength(15);
    expect(called).toEqual(['claude']);
  });

  it.each([['crédit épuisé', noCredit], ['limite atteinte', limited], ['réponse coupée', () => json({ content: [], stop_reason: 'max_tokens' })]])('%s : Gemini prend le relais aussitôt', async (_, claude) => {
    const called = answers(claude, geminiOk);
    expect(await both()(subject)).toHaveLength(15);
    expect(called).toEqual(['claude', 'gemini']);
  });

  it('Gemini seul suffit ; sans aucune clé, pas de test ; les deux en échec, une erreur', async () => {
    const called = answers(noCredit, geminiOk);
    expect(await relay([geminiQuestions('cle-gemini', 'gemini-test')])!(subject)).toHaveLength(15);
    expect(called).toEqual(['gemini']);
    expect(relay([])).toBeUndefined();
    answers(noCredit, limited);
    await expect(both()(subject)).rejects.toThrow(/credit balance.*gemini-test a répondu 429/);
  });
});
