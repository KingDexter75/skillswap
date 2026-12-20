import { GraduationCap } from 'lucide-react';
import { cx } from '@/lib/format';

interface LogoProps {
  variant?: 'dark' | 'light';
  className?: string;
  onClick?: () => void;
}

export const Logo = ({ variant = 'dark', className, onClick }: LogoProps) => {
  const content = (
    <>
      <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-lift">
        <GraduationCap className="size-5" aria-hidden="true" />
      </span>
      <span className={cx('text-lg font-extrabold tracking-tight', variant === 'light' ? 'text-white' : 'text-ink-900')}>
        Skill<span className={variant === 'light' ? 'text-brand-200' : 'text-brand-700'}>Swap</span>
      </span>
    </>
  );
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cx('flex items-center gap-2.5 rounded-lg', className)} aria-label="SkillSwap — retour à l'accueil">
        {content}
      </button>
    );
  }
  return <span className={cx('flex items-center gap-2.5', className)}>{content}</span>;
};
