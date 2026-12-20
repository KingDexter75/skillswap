import type { SessionItem } from '@/types/skillswap';

export const COINS_PER_HOUR = 60;

export interface Transaction {
  readonly id: string;
  readonly account: string;
  readonly sessionId: string;
  readonly date: string;
  readonly label: string;
  readonly amount: number;
}

export type Ledger = readonly Transaction[];

export type SettleResult = { ok: true; ledger: Ledger } | { ok: false; error: string };

export const sessionCost = (hours: number, rate: number = COINS_PER_HOUR): number => Math.round(hours * rate);

export const balance = (ledger: Ledger, account: string): number =>
  ledger.reduce((sum, t) => (t.account === account ? sum + t.amount : sum), 0);

export const totals = (ledger: Ledger, account: string) => {
  const own = ledger.filter((t) => t.account === account);
  return {
    earned: own.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0),
    spent: -own.filter((t) => t.amount < 0).reduce((s, t) => s + t.amount, 0),
  };
};

export const isPaid = (ledger: Ledger, sessionId: string): boolean => ledger.some((t) => t.sessionId === sessionId);

export const canAfford = (ledger: Ledger, account: string, hours: number, rate?: number): boolean => balance(ledger, account) >= sessionCost(hours, rate);

/** Seul moyen de créer des SkillCoins : une séance terminée, validée par ses deux participants, jamais payée. */
export const settleSession = (ledger: Ledger, s: SessionItem): SettleResult => {
  if (s.status !== 'completed') return { ok: false, error: "La séance n'est pas terminée." };
  if (!s.validatedBy.tutor || !s.validatedBy.learner) return { ok: false, error: 'Les deux participants doivent valider la séance.' };
  if (isPaid(ledger, s.id)) return { ok: false, error: 'Cette séance a déjà été payée.' };
  if (s.tutorId === s.learnerId) return { ok: false, error: 'Un étudiant ne peut pas se payer lui-même.' };
  const cost = sessionCost(s.hours, s.rate);
  const entry = (account: string, amount: number, label: string): Transaction =>
    Object.freeze({ id: `${s.id}-${account}`, account, sessionId: s.id, date: s.date, label, amount });
  return {
    ok: true,
    ledger: Object.freeze([
      ...ledger,
      entry(s.tutorId, cost, `Enseigné : ${s.subject}`),
      entry(s.learnerId, -cost, `Appris : ${s.subject}`),
    ]),
  };
};
