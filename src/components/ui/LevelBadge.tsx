import type { SkillLevel } from '@/types/skillswap';
import { cx } from '@/lib/format';

const TONES: Record<SkillLevel, string> = {
  Avancé: 'bg-brand-100 text-brand-700 border-brand-200',
  Intermédiaire: 'bg-sky-50 text-sky-700 border-sky-200',
  Débutant: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export const LevelBadge = ({ level }: { level: SkillLevel }) => (
  <span className={cx('badge badge-sm border font-medium', TONES[level])}>{level}</span>
);
