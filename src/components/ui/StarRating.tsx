import { Star } from 'lucide-react';
import { cx, decimalFr } from '@/lib/format';

interface StarRatingProps {
  value: number;
  reviews?: number;
  size?: 'sm' | 'md';
  showValue?: boolean;
  className?: string;
}

export const StarRating = ({ value, reviews, size = 'sm', showValue = true, className }: StarRatingProps) => {
  const icon = size === 'sm' ? 'size-3.5' : 'size-4';
  return (
    <span className={cx('inline-flex flex-wrap items-center gap-x-1', className)} aria-label={`Note ${decimalFr(value)} sur 5`}>
      <span className="flex" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => (
          <Star key={n} className={cx(icon, n <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'text-base-300')} />
        ))}
      </span>
      {showValue && <span className="text-sm font-semibold text-ink-900">{decimalFr(value)}</span>}
      {reviews !== undefined && <span className="whitespace-nowrap text-xs text-slate-500">({reviews} avis)</span>}
    </span>
  );
};
