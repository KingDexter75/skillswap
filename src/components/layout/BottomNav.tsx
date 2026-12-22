import { Menu } from 'lucide-react';
import type { AppRoute, UserRole } from '@/types/skillswap';
import { preload } from '@/components/pages/lazyPages';
import { cx } from '@/lib/format';
import { NAVIGATION, useNavBadges } from './navigation';

interface BottomNavProps {
  route: AppRoute;
  role: UserRole;
  go: (route: AppRoute) => void;
  onMenu: () => void;
}

const ITEM = 'relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-semibold';

export const BottomNav = ({ route, role, go, onMenu }: BottomNavProps) => {
  const badges = useNavBadges();
  const items = NAVIGATION[role].flatMap((g) => g.items).filter((i) => i.short);
  return (
    <nav aria-label="Navigation rapide" className="sticky bottom-0 z-40 flex border-t border-base-300 bg-base-100 pb-[env(safe-area-inset-bottom)] lg:hidden">
      {items.map(({ route: r, short, icon: Icon }) => (
        <button key={r} type="button" onClick={() => go(r)} onPointerEnter={() => preload(r)} aria-current={route === r ? 'page' : undefined} className={cx(ITEM, route === r ? 'text-brand-700' : 'text-slate-500')}>
          <Icon className="size-5" aria-hidden="true" />
          {short}
          {Boolean(badges[r]) && (
            <span className="absolute left-1/2 top-1 ml-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-error px-1 text-xs font-bold leading-none text-white">
              {badges[r]}<span className="sr-only"> à traiter</span>
            </span>
          )}
        </button>
      ))}
      <button type="button" onClick={onMenu} className={cx(ITEM, 'text-slate-500')}>
        <Menu className="size-5" aria-hidden="true" />
        Menu
      </button>
    </nav>
  );
};
