import { settleSession, type Ledger } from '@/domain/wallet';
import { sessions } from './sessions';

export const initialLedger: Ledger = sessions
  .filter((s) => s.status === 'completed')
  .reduce<Ledger>((ledger, s) => {
    const result = settleSession(ledger, s);
    return result.ok ? result.ledger : ledger;
  }, Object.freeze([]));
