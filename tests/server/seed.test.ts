import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { available } from '@/domain/wallet';
import { seed } from '../../server/seed';
import { ADMIN, coinsOf, PASSWORD, start, type Server } from './helpers';

let server: Server;
beforeAll(async () => { server = await start(PASSWORD); });
afterAll(() => server.stop());

describe('données de démonstration', () => {
  it('personne n’a de solde négatif et chaque séance payée est équilibrée', async () => {
    const negative = await server.pool.query('SELECT account FROM transactions GROUP BY account HAVING sum(amount) < 0');
    const unbalanced = await server.pool.query(`SELECT ref FROM transactions WHERE kind IN ('session', 'purchase') GROUP BY ref HAVING sum(amount) <> 0`);
    expect([negative.rows, unbalanced.rows]).toEqual([[], []]);
  });

  it('ouvre le compte de démonstration et les statistiques de l’administrateur', async () => {
    const student = await (await server.login('dexter.dakleu@univ-douala.cm', PASSWORD)).state();
    expect(coinsOf(student)).toBeGreaterThan(0);
    expect(available(student.sessions, student.ledger, student.userId)).toBeGreaterThanOrEqual(0);
    expect(student.peers.every((p) => p.reviewsCount > 0)).toBe(true);
    const { stats, users } = await (await server.login(ADMIN.email, ADMIN.password)).state();
    expect(stats!.studentsCount).toBe(users.length);
    expect(stats!.monthly).toHaveLength(6);
    expect(stats!.monthly.reduce((sum, m) => sum + m.sessions, 0)).toBeGreaterThan(20);
  });

  it('n’est chargé qu’une fois', async () => {
    const count = async () => (await server.pool.query('SELECT count(*) FROM transactions')).rows[0] as unknown;
    const before = await count();
    await seed(server.pool, { adminEmail: ADMIN.email, adminPassword: ADMIN.password, demoPassword: PASSWORD });
    expect(await count()).toEqual(before);
  });
});
