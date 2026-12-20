import type { LucideIcon } from 'lucide-react';
import { TrendingUp } from 'lucide-react';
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

export const KpiCard = ({ icon: Icon, value, label, tone = 'violet', trend, hint }: KpiCardProps) => (
  <div className="card-surface flex items-start gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-lift">
    <span className={cx('grid size-12 shrink-0 place-items-center rounded-xl', TONES[tone])}>
      <Icon className="size-6" aria-hidden="true" />
    </span>
    <div className="min-w-0">
      <p className="text-2xl font-extrabold leading-tight text-ink-900">{value}</p>
      <p className="text-sm font-medium text-slate-500">{label}</p>
      {trend && (
        <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-success">
          <TrendingUp className="size-3.5" aria-hidden="true" />
          {trend}
          {hint && <span className="font-normal text-slate-400">{hint}</span>}
        </p>
      )}
      {!trend && hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  </div>
);
