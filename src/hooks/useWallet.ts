import { ME } from '@/lib/me';
import { available, balance, totals } from '@/domain/wallet';
import { useAppData } from '@/context/AppData';

export const useWallet = () => {
  const { ledger, sessions } = useAppData();
  return { balance: balance(ledger, ME), available: available(sessions, ledger, ME), ...totals(ledger, ME), history: ledger.filter((t) => t.account === ME) };
};
