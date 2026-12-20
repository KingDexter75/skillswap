import { ME } from '@/data/mockData';
import { balance, totals } from '@/domain/wallet';
import { useAppData } from '@/context/AppData';

export const useWallet = () => {
  const { ledger } = useAppData();
  return { balance: balance(ledger, ME), ...totals(ledger, ME), history: ledger.filter((t) => t.account === ME) };
};
