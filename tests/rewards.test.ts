import { describe, expect, it } from 'vitest';
import { buyResource, grantPublish, grantWelcome, publishReward, resourcePrice, revokePublish, rewardView, viewReward } from '@/domain/rewards';
import { balance, type Ledger, type SettleResult } from '@/domain/wallet';
import { initialLedger, ME } from '@/data/mockData';

const ok = (r: SettleResult): Ledger => {
  if (!r.ok) throw new Error(r.error);
  return r.ledger;
};
const doc = (pages: number) => ({ id: `r${pages}`, authorId: 'b', title: 'Cours', pages });
const lesson = { id: 'v1', title: 'Boucles', seconds: 520 };

describe('sources de points', () => {
  it('T1 : bonus de bienvenue unique', () => {
    const l = ok(grantWelcome([], 'a', '2026-12-22'));
    expect(balance(l, 'a')).toBe(60);
    expect(grantWelcome(l, 'a', '2026-12-22').ok).toBe(false);
  });

  it('T2 : 2 points par page plafonnés à 60, une seule fois', () => {
    expect(publishReward(10)).toBe(20);
    expect(publishReward(45)).toBe(60);
    const l = ok(grantPublish([], doc(10), '2026-12-22'));
    expect(balance(l, 'b')).toBe(20);
    expect(grantPublish(l, doc(10), '2026-12-22').ok).toBe(false);
  });

  it('retrait : reprend une seule fois le gain exact, même si le solde devient négatif', () => {
    const l = ok(revokePublish(ok(grantPublish([], doc(10), '2026-12-22')), doc(10), '2026-12-23'));
    expect(l.map((t) => t.amount)).toEqual([20, -20]);
    expect(revokePublish(l, doc(10), '2026-12-23').ok).toBe(false);
    expect(ok(revokePublish([], doc(10), '2026-12-23'))).toEqual([]);
  });

  it('T3 : achat à 1 point par page plafonné à 30, versé à l’auteur, une seule fois, solde suffisant exigé', () => {
    expect(resourcePrice(12)).toBe(12);
    expect(resourcePrice(84)).toBe(30);
    const start = ok(grantWelcome([], 'a', '2026-12-22'));
    const l = ok(buyResource(start, doc(12), 'a', '2026-12-22'));
    expect([balance(l, 'a'), balance(l, 'b')]).toEqual([48, 12]);
    expect(buyResource(l, doc(12), 'a', '2026-12-22').ok).toBe(false);
    expect(buyResource([], doc(12), 'c', '2026-12-22')).toEqual({ ok: false, error: 'Solde insuffisant : 12 SkillCoins nécessaires.' });
    expect(buyResource(start, doc(12), 'b', '2026-12-22').ok).toBe(false);
  });

  it('T4 : vidéo de 8 min 40 s : 8 points par premier spectateur, rien au revisionnage ni pour l’auteur', () => {
    expect(viewReward(520)).toBe(8);
    let l = ok(rewardView([], lesson, 'auteur', 'B', 520, '2026-12-22'));
    l = ok(rewardView(l, lesson, 'auteur', 'C', 500, '2026-12-22'));
    expect(balance(l, 'auteur')).toBe(16);
    expect(rewardView(l, lesson, 'auteur', 'B', 520, '2026-12-22').ok).toBe(false);
    expect(rewardView(l, lesson, 'auteur', 'auteur', 520, '2026-12-22').ok).toBe(false);
  });

  it('T5 : moins de 90 % lus ne rapporte rien', () => {
    expect(rewardView([], lesson, 'auteur', 'B', 467, '2026-12-22')).toEqual({ ok: false, error: 'La vidéo n’a pas été regardée en entier.' });
  });

  it("l'historique de démonstration contient chaque source de points", () => {
    const kinds = new Set(initialLedger.filter((t) => t.account === ME).map((t) => t.kind));
    expect([...kinds].sort()).toEqual(['publish', 'purchase', 'session', 'view', 'welcome']);
  });
});
