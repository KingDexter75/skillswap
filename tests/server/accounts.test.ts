import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ADMIN, coinsOf, PASSWORD, start, type Server } from './helpers';

let server: Server;
beforeAll(async () => { server = await start(); });
afterAll(() => server.stop());

describe('comptes', () => {
  it('un nouvel inscrit reçoit 60 SkillCoins une seule fois, sans compétences ni séances', async () => {
    const state = await (await server.register('Sarah Nkoa')).state();
    expect(coinsOf(state)).toBe(60);
    expect(state.ledger.map((t) => t.kind)).toEqual(['welcome']);
    expect([state.offers, state.wants, state.sessions, state.reviews].map((l) => l.length)).toEqual([0, 0, 0, 0]);
    expect(state.profile).toMatchObject({ fullName: 'Sarah Nkoa', shortName: 'Sarah N.', initials: 'SN' });
  });

  it('refuse un email déjà pris et un formulaire que le site aurait bloqué', async () => {
    const guest = server.client();
    expect(await guest.status('POST', '/auth/register', server.form('Sarah Nkoa', 'sarah.nkoa@univ-test.cm', 'Université de Douala'))).toBe(409);
    expect(await guest.status('POST', '/auth/register', server.form('Sarah Nkoa', 'sarah@gmail.com', 'Université de Douala'))).toBe(400);
    expect(await guest.status('POST', '/auth/register', {})).toBe(400);
  });

  it('un établissement inconnu attend la vérification de l’admin, un connu n’est pas dupliqué', async () => {
    const before = (await (await server.register('Awa Fotso')).state()).institutions.length;
    const same = await (await server.register('Luc Mbida', '  universite de  DOUALA ')).state();
    expect(same.institutions).toHaveLength(before);
    const other = await (await server.register('Eva Ngono', 'Université de Bertoua')).state();
    expect(other.institutions).toHaveLength(before + 1);
    expect(other.institutions.find((i) => i.name === 'Université de Bertoua')).toMatchObject({ domain: 'univ-test.cm', status: 'En attente' });
  });

  it('connexion : bon mot de passe seulement, et déconnexion effective', async () => {
    const guest = server.client();
    expect(await guest.status('GET', '/state')).toBe(401);
    expect(await guest.status('POST', '/auth/login', { email: ADMIN.email, password: 'mauvais-mdp' })).toBe(401);
    expect(await guest.status('POST', '/auth/login', { email: 'inconnu@univ-test.cm', password: PASSWORD })).toBe(401);
    const sarah = await server.login('sarah.nkoa@univ-test.cm', PASSWORD);
    expect(await sarah.status('GET', '/state')).toBe(200);
    await sarah.call('POST', '/auth/logout', {});
    expect(await sarah.status('GET', '/state')).toBe(401);
  });

  it('ne stocke ni mot de passe ni jeton en clair', async () => {
    const { rows } = await server.pool.query('SELECT password_hash AS hash FROM users UNION ALL SELECT token_hash FROM auth_sessions');
    for (const { hash } of rows as { hash: string }[]) expect(hash).not.toContain(PASSWORD);
  });

  it('mot de passe : l’actuel est exigé, les autres appareils sont déconnectés', async () => {
    const [phone, laptop] = [await server.register('Paul Ewane'), await server.login('paul.ewane@univ-test.cm', PASSWORD)];
    const change = (current: string, password: string) => laptop.status('PUT', '/auth/password', { current, password });
    expect(await change('mauvais-mdp', 'nouveau-mdp-1')).toBe(403);
    expect(await change(PASSWORD, 'court')).toBe(400);
    expect(await server.client().status('PUT', '/auth/password', { current: PASSWORD, password: 'nouveau-mdp-1' })).toBe(401);
    expect(await phone.status('GET', '/state')).toBe(200);
    expect(await change(PASSWORD, 'nouveau-mdp-1')).toBe(200);
    expect([await laptop.status('GET', '/state'), await phone.status('GET', '/state')]).toEqual([200, 401]);
    const signIn = (password: string) => server.client().status('POST', '/auth/login', { email: 'paul.ewane@univ-test.cm', password });
    expect([await signIn(PASSWORD), await signIn('nouveau-mdp-1')]).toEqual([401, 200]);
  });

  it('profil : champs et photo enregistrés, une photo qui n’est pas une image est refusée', async () => {
    const lea = await server.register('Lea Manga');
    const change = { faculty: 'Droit', field: 'Droit privé', level: 'Master 1', city: 'Yaoundé', bio: 'Bonjour' };
    const photo = (await lea.upload('attachment', 'photo.png', new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).json<{ id: string; url: string }>();
    expect(await lea.status('PATCH', '/profile', { ...change, photoId: photo.id })).toBe(200);
    expect((await lea.state()).profile).toMatchObject({ ...change, photoUrl: photo.url });
    const pdf = (await lea.upload('attachment', 'cours.pdf')).json<{ id: string }>();
    expect(await lea.status('PATCH', '/profile', { photoId: pdf.id })).toBe(400);
  });

  it('un compte suspendu est déconnecté et ne peut plus se connecter', async () => {
    const admin = await server.login(ADMIN.email, ADMIN.password);
    const luc = await server.login('luc.mbida@univ-test.cm', PASSWORD);
    const { userId } = await luc.state();
    expect(await admin.status('PATCH', `/admin/users/${userId}`, { status: 'Suspendu' })).toBe(200);
    expect(await luc.status('GET', '/state')).toBe(401);
    expect(await luc.status('POST', '/auth/login', { email: 'luc.mbida@univ-test.cm', password: PASSWORD })).toBe(403);
  });

  it('seule une compétence évaluée et soumise peut être certifiée', async () => {
    const [admin, sarah] = [await server.login(ADMIN.email, ADMIN.password), await server.login('sarah.nkoa@univ-test.cm', PASSWORD)];
    const skill = { id: 'sk-test00000001', list: 'offers', name: 'Python', topic: 'python', level: 'Avancé', experience: '2 ans', availability: 'Soir', mode: 'En ligne', rate: 60, validation: 'certified' };
    expect(await sarah.status('POST', '/skills', skill)).toBe(200);
    const validation = async () => (await sarah.state()).offers[0]!.validation;
    expect(await validation()).toBe('declared');
    expect(await sarah.status('POST', `/skills/${skill.id}/certification-request`, {})).toBe(409);
    await sarah.call('POST', `/skills/${skill.id}/test`, { answers: { type: 'faux' } });
    expect(await validation()).toBe('declared');
    await sarah.call('POST', `/skills/${skill.id}/test`, { answers: { type: "<class 'float'>", list: 'append', loop: '3', exo: '14' } });
    expect(await admin.status('POST', `/admin/skills/${skill.id}/certification`, { approve: true })).toBe(409);
    await sarah.call('POST', `/skills/${skill.id}/certification-request`, {});
    expect(await admin.status('POST', `/admin/skills/${skill.id}/certification`, { approve: true })).toBe(200);
    expect(await validation()).toBe('certified');
  });
});
