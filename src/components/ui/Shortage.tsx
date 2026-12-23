import { useWallet } from '@/hooks/useWallet';
import { integerFr } from '@/lib/format';

/** Dit pourquoi un achat est impossible, réservations comprises. */
export const Shortage = () => {
  const { available, reserved } = useWallet();
  return (
    <span className="text-xs text-error">
      Solde insuffisant : {integerFr(available)} disponibles{reserved > 0 && `, ${integerFr(reserved)} réservés à vos séances`}
    </span>
  );
};
