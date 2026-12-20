import { BadgeCheck, CircleDashed, ClipboardCheck } from 'lucide-react';
import type { SkillValidation } from '@/types/skillswap';
import { cx } from '@/lib/format';

const STYLES: Record<SkillValidation, { label: string; tone: string; icon: typeof BadgeCheck }> = {
  declared: { label: 'Non vérifiée', tone: 'bg-slate-100 text-slate-600', icon: CircleDashed },
  evaluated: { label: 'Évaluée', tone: 'bg-sky-50 text-sky-700', icon: ClipboardCheck },
  certified: { label: 'Certifiée', tone: 'bg-emerald-50 text-emerald-700', icon: BadgeCheck },
};

export const ValidationBadge = ({ validation }: { validation: SkillValidation }) => {
  const { label, tone, icon: Icon } = STYLES[validation];
  return (
    <span className={cx('badge badge-sm gap-1 border-0 font-semibold', tone)}>
      <Icon className="size-3" aria-hidden="true" /> {label}
    </span>
  );
};
