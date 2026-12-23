import { randomUUID } from 'node:crypto';
import type { NotificationItem, SessionItem } from '@/types/skillswap';
import { grantPublish, publishReward } from '@/domain/rewards';
import { available, sessionCost, settleSession, type Ledger, type SettleResult, type Transaction } from '@/domain/wallet';
import { rows, type Db } from './db';
import { fail } from './http';
import { sessionsOf } from './sessions';

export const today = (): string => new Date().toLocaleDateString('sv-SE');

export const notifyUser = (db: Db, userId: string, kind: NotificationItem['kind'], title: string, text: string) =>
  db.query('INSERT INTO notifications (id, user_id, kind, title, body) VALUES ($1, $2, $3, $4, $5)', [randomUUID(), userId, kind, title, text]);

export const ledgerOf = (db: Db, accounts: string[]): Promise<Transaction[]> =>
  rows(db, `SELECT ref || ':' || account AS id, account, ref, kind, date, label, amount FROM transactions WHERE account = ANY($1) ORDER BY date, created_at`, [accounts]);

// Verrouiller les comptes empêche deux dépenses simultanées de passer sous le même solde.
const lock = (db: Db, accounts: string[]) => db.query('SELECT 1 FROM users WHERE id = ANY($1) ORDER BY id FOR UPDATE', [accounts]);

export const record = async (db: Db, accounts: string[], rule: (ledger: Ledger) => SettleResult): Promise<void> => {
  await lock(db, accounts);
  const ledger = await ledgerOf(db, accounts);
  const result = rule(ledger);
  if (!result.ok) throw fail(409, result.error);
  for (const t of result.ledger.slice(ledger.length)) {
    await db.query('INSERT INTO transactions (ref, account, kind, date, label, amount) VALUES ($1, $2, $3, $4, $5, $6)', [t.ref, t.account, t.kind, t.date, t.label, t.amount]);
  }
};

export const requireFunds = async (db: Db, userId: string, cost: number): Promise<void> => {
  await lock(db, [userId]);
  const free = available(await sessionsOf(db, userId), await ledgerOf(db, [userId]), userId);
  if (free < cost) throw fail(409, `Solde insuffisant : ${cost} SkillCoins nécessaires, ${free} disponibles.`);
};

export const paySession = async (db: Db, s: SessionItem): Promise<void> => {
  if (s.status !== 'completed' || !s.validatedBy.tutor || !s.validatedBy.learner) return;
  await record(db, [s.tutorId, s.learnerId], (ledger) => settleSession(ledger, s));
  const cost = sessionCost(s.hours);
  await notifyUser(db, s.tutorId, 'credit', `+${cost} SkillCoins`, `La séance « ${s.subject} » est validée.`);
  await notifyUser(db, s.learnerId, 'credit', `-${cost} SkillCoins`, `La séance « ${s.subject} » est validée.`);
};

export const payPublication = async (db: Db, r: { id: string; authorId: string; title: string; pages: number }): Promise<void> => {
  await record(db, [r.authorId], (ledger) => grantPublish(ledger, r, today()));
  await notifyUser(db, r.authorId, 'credit', `+${publishReward(r.pages)} SkillCoins`, `« ${r.title} » est publiée.`);
};
