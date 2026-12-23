import { ThumbsDown, ThumbsUp } from 'lucide-react';
import type { Lesson } from '@/types/courses';
import { MAX_STARS, starsOf } from '@/domain/courses';
import { useAppData } from '@/context/AppData';
import { StarRating } from '@/components/ui/StarRating';
import { cx, integerFr } from '@/lib/format';

export const LessonVotes = ({ lesson, own }: { lesson: Lesson; own: boolean }) => {
  const { votes, dispatch } = useAppData();
  const mine = votes[lesson.id];
  const stars = starsOf([lesson]);
  const choices = [{ liked: true, label: 'J’aime', Icon: ThumbsUp, count: lesson.likes }, { liked: false, label: 'Je n’aime pas', Icon: ThumbsDown, count: lesson.dislikes }];
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
      {stars === null ? <span className="text-sm text-slate-600">Aucun vote pour le moment</span> : <StarRating value={stars} max={MAX_STARS} size="md" />}
      <div className="flex gap-2">
        {choices.map(({ liked, label, Icon, count }) => (
          <button key={label} type="button" disabled={own} title={own ? 'Vous ne pouvez pas voter pour votre propre vidéo.' : undefined} aria-pressed={mine === liked} aria-label={`${label} (${count})`}
            className={cx('btn btn-sm', mine === liked ? 'btn-primary' : 'btn-outline border-base-300')}
            onClick={() => void dispatch({ type: 'lesson/vote', lessonId: lesson.id, liked: mine === liked ? null : liked })}>
            <Icon className="size-4" aria-hidden="true" /> {integerFr(count)}
          </button>
        ))}
      </div>
    </div>
  );
};
