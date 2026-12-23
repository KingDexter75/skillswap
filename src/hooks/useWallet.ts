import { ME } from '@/lib/me';
import { available, committed, totals } from '@/domain/wallet';
import { useAppData } from '@/context/AppData';

export const useWallet = () => {
  const { ledger, sessions } = useAppData();
  return { available: available(sessions, ledger, ME), reserved: committed(sessions, ledger, ME), ...totals(ledger, ME), history: ledger.filter((t) => t.account === ME) };
};
