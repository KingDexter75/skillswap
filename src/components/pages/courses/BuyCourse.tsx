import { Coins } from 'lucide-react';
import type { Course } from '@/types/courses';
import { ME } from '@/lib/me';
import { courseSeconds } from '@/domain/courses';
import { coursePrice, ownsCourse } from '@/domain/rewards';
import { useAppData } from '@/context/AppData';
import { useWallet } from '@/hooks/useWallet';
import { useToast } from '@/components/ui/Toast';
import { Shortage } from '@/components/ui/Shortage';
import { coins } from '@/lib/format';

/** Prix et bouton d'achat, absents pour l'auteur et pour qui a déjà payé. */
export const BuyCourse = ({ course }: { course: Course }) => {
  const { ledger, dispatch } = useAppData();
  const { available } = useWallet();
  const { notify } = useToast();
  if (ownsCourse(ledger, course, ME)) return null;
  const price = coursePrice(courseSeconds(course));
  const buy = async () => {
    if (await dispatch({ type: 'course/buy', id: course.id })) notify(`Formation achetée : ${coins(price)} versés à ${course.authorName}.`);
  };
  return (
    <div className="mt-auto pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="text-lg text-brand-700">{coins(price)}</strong>
        <button type="button" className="btn btn-primary btn-sm" disabled={available < price} onClick={() => void buy()} aria-label={`Acheter la formation ${course.title}`}><Coins className="size-4" aria-hidden="true" /> Acheter</button>
      </div>
      {available < price && <Shortage />}
    </div>
  );
};
