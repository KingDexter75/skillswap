import { ME } from '@/lib/me';
import { overallRating } from '@/domain/rating';
import { useAppData } from '@/context/AppData';
import { useWallet } from './useWallet';

export const useProfileStats = () => {
  const { sessions, reviews } = useAppData();
  const { available: balance } = useWallet();
  const done = sessions.filter((s) => s.status === 'completed');
  return {
    exchanges: done.length,
    hoursTaught: done.filter((s) => s.tutorId === ME).reduce((sum, s) => sum + s.hours, 0),
    hoursLearned: done.filter((s) => s.learnerId === ME).reduce((sum, s) => sum + s.hours, 0),
    balance,
    rating: overallRating(reviews),
    reviewsCount: reviews.length,
    history: [...done].sort((a, b) => b.date.localeCompare(a.date)),
  };
};
