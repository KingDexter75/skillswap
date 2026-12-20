import { describe, expect, it } from 'vitest';
import type { SessionItem } from '@/types/skillswap';
import { balance, canAfford, settleSession, type Ledger } from '@/domain/wallet';
import { canTransition, nextStatuses } from '@/domain/sessionFlow';

const session = (id: string, tutorId: string, learnerId: string, hours: number, over: Partial<SessionItem> = {}): SessionItem => ({
  id, subject: 'Python', topic: '', icon: 'code', partnerId: '', partnerName: '', partnerInitials: '', tutorId, learnerId,
  date: '2026-12-20', startTime: '10:00', endTime: '11:00', mode: 'Distanciel', location: '', hours,
  status: 'completed', validatedBy: { tutor: true, learner: true }, requestedBy: learnerId, ...over,
});

const settle = (ledger: Ledger, s: SessionItem): Ledger => {
  const r = settleSession(ledger, s);
  if (!r.ok) throw new Error(r.error);
  return r.ledger;
};

describe('portefeuille SkillCoins', () => {
  it('T5 : 2 h validées débitent 120 à l’apprenant et créditent 120 au tuteur', () => {
    const ledger = settle([], session('s1', 'david', 'sarah', 2));
    expect(balance(ledger, 'david')).toBe(120);
    expect(balance(ledger, 'sarah')).toBe(-120);
  });

  it('T6 : une séance ne peut pas être payée deux fois', () => {
    const s = session('s1', 'david', 'sarah', 1);
    const r = settleSession(settle([], s), s);
    expect(r).toEqual({ ok: false, error: 'Cette séance a déjà été payée.' });
  });

  it('T7 : pas de transfert sans séance terminée, validée par les deux et non contestée', () => {
    expect(settleSession([], session('a', 'd', 's', 1, { status: 'ongoing' })).ok).toBe(false);
    expect(settleSession([], session('b', 'd', 's', 1, { validatedBy: { tutor: true, learner: false } })).ok).toBe(false);
    expect(settleSession([], session('c', 'd', 's', 1, { status: 'disputed' })).ok).toBe(false);
    expect(settleSession([], session('d', 'me', 'me', 1)).ok).toBe(false);
  });

  it('T8 : exemple du cahier des charges, solde final de 0', () => {
    let ledger: Ledger = [];
    ledger = settle(ledger, session('t', 'moi', 'a', 2));
    ledger = settle(ledger, session('m', 'b', 'moi', 1));
    ledger = settle(ledger, session('e', 'c', 'moi', 1));
    expect(ledger.filter((t) => t.account === 'moi').map((t) => t.amount)).toEqual([120, -60, -60]);
    expect(balance(ledger, 'moi')).toBe(0);
  });

  it("T9 : une entrée de l'historique ne peut pas être modifiée", () => {
    const ledger = settle([], session('s1', 'david', 'sarah', 1));
    expect(Reflect.set(ledger[0]!, 'amount', 9999)).toBe(false);
    expect(Reflect.set(ledger, 0, ledger[1])).toBe(false);
    expect(balance(ledger, 'david')).toBe(60);
  });

  it('T11 : réservation refusée si le solde ne couvre pas le coût', () => {
    const ledger = settle([], session('s1', 'sarah', 'x', 1));
    expect(canAfford(ledger, 'sarah', 1)).toBe(true);
    expect(canAfford(ledger, 'sarah', 2)).toBe(false);
  });
});

describe('statuts de séance', () => {
  it('T10 : transitions autorisées et refusées', () => {
    expect(nextStatuses('pending')).toEqual(['accepted', 'declined', 'cancelled']);
    expect(canTransition('accepted', 'confirmed')).toBe(true);
    expect(canTransition('completed', 'disputed')).toBe(true);
    expect(canTransition('pending', 'completed')).toBe(false);
    expect(canTransition('cancelled', 'confirmed')).toBe(false);
    expect(canTransition('declined', 'accepted')).toBe(false);
  });
});
