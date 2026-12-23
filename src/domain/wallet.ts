import type { SessionItem, SessionStatus } from '@/types/skillswap';

export const COINS_PER_HOUR = 60;

export type TransactionKind = 'session' | 'welcome' | 'publish' | 'purchase' | 'view' | 'withdraw';

export interface Transaction {
  readonly id: string;
  readonly account: string;
  readonly ref: string;
  readonly kind: TransactionKind;
  readonly date: string;
  readonly label: string;
  readonly amount: number;
}

export type Ledger = readonly Transaction[];

export type SettleResult = { ok: true; ledger: Ledger } | { ok: false; error: string };

export type Entry = Pick<Transaction, 'account' | 'amount' | 'label'>;

export const sessionCost = (hours: number, rate: number = COINS_PER_HOUR): number => Math.round(hours * rate);

export const balance = (ledger: Ledger, account: string): number =>
  ledger.reduce((sum, t) => (t.account === account ? sum + t.amount : sum), 0);

export const totals = (ledger: Ledger, account: string) => {
  const own = ledger.filter((t) => t.account === account);
  return {
    earned: own.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0),
    spent: own.filter((t) => t.amount < 0).reduce((s, t) => s - t.amount, 0),
  };
};

export const isPaid = (ledger: Ledger, ref: string): boolean => ledger.some((t) => t.ref === ref);

export const canAfford = (ledger: Ledger, account: string, hours: number, rate?: number): boolean => balance(ledger, account) >= sessionCost(hours, rate);

/** Seule porte d'entrée de l'historique : une référence déjà payée ne l'est jamais une seconde fois. */
export const post = (ledger: Ledger, ref: string, kind: TransactionKind, date: string, entries: Entry[]): SettleResult => {
  if (isPaid(ledger, ref)) return { ok: false, error: 'Cette opération a déjà été enregistrée.' };
  if (entries.some((e) => !Number.isInteger(e.amount) || e.amount === 0)) return { ok: false, error: 'Montant invalide.' };
  const added = entries.map((e) => Object.freeze({ ...e, id: `${ref}:${e.account}`, ref, kind, date }));
  return { ok: true, ledger: Object.freeze([...ledger, ...added]) };
};

export const settleSession = (ledger: Ledger, s: SessionItem): SettleResult => {
  if (s.status !== 'completed') return { ok: false, error: "La séance n'est pas terminée." };
  if (!s.validatedBy.tutor || !s.validatedBy.learner) return { ok: false, error: 'Les deux participants doivent valider la séance.' };
  if (isPaid(ledger, s.id)) return { ok: false, error: 'Cette séance a déjà été payée.' };
  if (s.tutorId === s.learnerId) return { ok: false, error: 'Un étudiant ne peut pas se payer lui-même.' };
  const cost = sessionCost(s.hours, s.rate);
  return post(ledger, s.id, 'session', s.date, [
    { account: s.tutorId, amount: cost, label: `Enseigné : ${s.subject}` },
    { account: s.learnerId, amount: -cost, label: `Appris : ${s.subject}` },
  ]);
};

const ENGAGED: SessionStatus[] = ['accepted', 'confirmed', 'ongoing', 'completed', 'disputed'];

/** Séances réservées mais pas encore payées. Une demande reçue n'engage qu'une fois acceptée. */
export const engagedSessions = (sessions: SessionItem[], ledger: Ledger, account: string): SessionItem[] =>
  sessions.filter((s) => s.learnerId === account && !isPaid(ledger, s.id) && (ENGAGED.includes(s.status) || (s.status === 'pending' && s.requestedBy === account)));

export const committed = (sessions: SessionItem[], ledger: Ledger, account: string): number =>
  engagedSessions(sessions, ledger, account).reduce((sum, s) => sum + sessionCost(s.hours, s.rate), 0);

export const available = (sessions: SessionItem[], ledger: Ledger, account: string): number => balance(ledger, account) - committed(sessions, ledger, account);
