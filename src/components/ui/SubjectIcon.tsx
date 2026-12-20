import { Calculator, Code2, Database, Globe2, Atom, Palette, Network, Landmark, type LucideIcon } from 'lucide-react';
import type { SubjectIcon as SubjectIconKey } from '@/types/skillswap';
import { cx } from '@/lib/format';

const MAP: Record<SubjectIconKey, { icon: LucideIcon; tone: string }> = {
  code: { icon: Code2, tone: 'bg-brand-100 text-brand-700' },
  math: { icon: Calculator, tone: 'bg-sky-100 text-sky-700' },
  database: { icon: Database, tone: 'bg-emerald-100 text-emerald-700' },
  language: { icon: Globe2, tone: 'bg-amber-100 text-amber-700' },
  physics: { icon: Atom, tone: 'bg-rose-100 text-rose-700' },
  design: { icon: Palette, tone: 'bg-pink-100 text-pink-700' },
  network: { icon: Network, tone: 'bg-indigo-100 text-indigo-700' },
  finance: { icon: Landmark, tone: 'bg-teal-100 text-teal-700' },
};

export const SubjectIcon = ({ icon, size = 'md' }: { icon: SubjectIconKey; size?: 'sm' | 'md' | 'lg' }) => {
  const entry = MAP[icon];
  const Icon = entry.icon;
  const box = size === 'sm' ? 'size-9' : size === 'lg' ? 'size-14' : 'size-11';
  const glyph = size === 'sm' ? 'size-4' : size === 'lg' ? 'size-6' : 'size-5';
  return (
    <span className={cx('grid shrink-0 place-items-center rounded-xl', box, entry.tone)} aria-hidden="true">
      <Icon className={glyph} />
    </span>
  );
};
