import type { LucideIcon } from 'lucide-react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { cx } from '@/lib/format';

interface KpiCardProps {
  icon: LucideIcon;
  value: string;
  label: string;
  tone?: 'violet' | 'sky' | 'emerald' | 'amber';
  trend?: string;
  hint?: string;
}

const TONES = {
  violet: 'bg-brand-100 text-brand-700',
  sky: 'bg-sky-100 text-sky-700',
  emerald: 'bg-emerald-100 text-emerald-700',
  amber: 'bg-amber-100 text-amber-700',
} as const;

export const KpiCard = ({ icon: Icon, value, label, tone = 'violet', trend, hint }: KpiCardProps) => {
  const down = trend?.startsWith('−');
  const TrendIcon = down ? TrendingDown : TrendingUp;
  return (
    <div className="card-surface flex flex-col gap-3 p-4 sm:flex-row sm:gap-4 sm:p-5">
      <span className={cx('grid size-10 shrink-0 sm:size-12 place-items-center rounded-xl', TONES[tone])}>
        <Icon className="size-5 sm:size-6" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-2xl font-extrabold leading-tight text-ink-900">{value}</p>
        <p className="text-sm font-medium text-slate-500">{label}</p>
        {trend && (
          <p className={cx('mt-1.5 flex flex-wrap items-center gap-x-1 text-xs font-semibold', down ? 'text-error' : 'text-success')}>
            <TrendIcon className="size-3.5" aria-hidden="true" />
            {trend}
            {hint && <span className="font-normal text-slate-500">{hint}</span>}
          </p>
        )}
        {!trend && hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      </div>
    </div>
  );
};
