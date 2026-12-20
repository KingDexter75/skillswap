import { cx } from '@/lib/format';

const PALETTE = [
  'from-brand-500 to-brand-800',
  'from-sky-500 to-indigo-600',
  'from-emerald-500 to-teal-700',
  'from-amber-500 to-orange-600',
  'from-rose-500 to-pink-700',
] as const;

const SIZES = {
  xs: 'size-7 text-[10px]',
  sm: 'size-9 text-xs',
  md: 'size-11 text-sm',
  lg: 'size-16 text-lg',
  xl: 'size-24 text-2xl',
} as const;

interface AvatarProps {
  initials: string;
  size?: keyof typeof SIZES;
  className?: string;
  online?: boolean;
  label?: string;
  src?: string;
}

export const Avatar = ({ initials, size = 'md', className, online, label, src }: AvatarProps) => {
  const hash = initials.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const gradient = PALETTE[hash % PALETTE.length];
  return (
    <span className={cx('relative inline-flex shrink-0', className)} role="img" aria-label={label ?? `Avatar ${initials}`}>
      {src ? (
        <img src={src} alt="" className={cx('rounded-full object-cover ring-2 ring-white', SIZES[size])} />
      ) : (
        <span className={cx('grid place-items-center rounded-full bg-gradient-to-br font-bold text-white ring-2 ring-white', gradient, SIZES[size])}>{initials}</span>
      )}
      {online !== undefined && (
        <span
          className={cx('absolute bottom-0 right-0 size-3 rounded-full ring-2 ring-white', online ? 'bg-success' : 'bg-base-300')}
          aria-hidden="true"
        />
      )}
    </span>
  );
};
