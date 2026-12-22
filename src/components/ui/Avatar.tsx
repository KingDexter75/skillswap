import { cx } from '@/lib/format';

const PALETTE = [
  'bg-brand-700',
  'bg-sky-700',
  'bg-emerald-700',
  'bg-orange-700',
  'bg-rose-700',
] as const;

const SIZES = {
  xs: 'size-7 text-xs',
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
  const tone = PALETTE[hash % PALETTE.length];
  return (
    <span className={cx('relative inline-flex shrink-0', className)} role="img" aria-label={label ?? `Avatar ${initials}`}>
      {src ? (
        <img src={src} alt="" loading="lazy" decoding="async" className={cx('rounded-full object-cover ring-2 ring-white', SIZES[size])} />
      ) : (
        <span className={cx('grid place-items-center rounded-full font-bold text-white ring-2 ring-white', tone, SIZES[size])}>{initials}</span>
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
