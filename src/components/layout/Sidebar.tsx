import { CircleHelp, Coins, ShieldCheck, X } from 'lucide-react';
import type { AppRoute, UserRole } from '@/types/skillswap';
import { preload } from '@/components/pages/lazyPages';
import { useWallet } from '@/hooks/useWallet';
import { Logo } from '@/components/ui/Logo';
import { cx, integerFr } from '@/lib/format';
import { NAVIGATION, useNavBadges, type NavItem } from './navigation';

interface SidebarProps {
  route: AppRoute;
  role: UserRole;
  go: (route: AppRoute) => void;
  onHelp: () => void;
  onClose: () => void;
}

interface NavLinkProps {
  item: NavItem;
  active: boolean;
  badge?: number;
  onClick: () => void;
}

const ROW = 'flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors max-lg:min-h-11';

const NavLink = ({ item: { route, label, icon: Icon }, active, badge = 0, onClick }: NavLinkProps) => (
  <button type="button" onClick={onClick} onPointerEnter={() => preload(route)} aria-current={active ? 'page' : undefined} className={cx(ROW, active ? 'bg-brand-700 text-white' : 'hover:bg-white/10 hover:text-white')}>
    <Icon className="size-5" aria-hidden="true" />
    <span className="flex-1 text-left">{label}</span>
    {badge > 0 && (
      <span className={cx('badge badge-sm border-0 font-bold', active ? 'bg-white text-brand-700' : 'bg-brand-600 text-white')}>
        {badge}<span className="sr-only"> à traiter</span>
      </span>
    )}
  </button>
);

export const Sidebar = ({ route, role, go, onHelp, onClose }: SidebarProps) => {
  const wallet = useWallet();
  const badges = useNavBadges();
  return (
    <aside className="flex min-h-full w-64 max-w-[85vw] flex-col bg-ink-950 px-3 py-5 text-slate-300" aria-label="Navigation principale">
      <div className="flex items-center justify-between gap-2 px-2">
        <Logo variant="light" onClick={() => go(role === 'admin' ? 'admin' : 'dashboard')} />
        <button type="button" className="btn btn-ghost btn-square btn-sm text-slate-300 hover:bg-white/10 lg:hidden" onClick={onClose} aria-label="Fermer le menu">
          <X className="size-5" />
        </button>
      </div>
      {role === 'admin' && (
        <p className="mt-3 flex items-center gap-1.5 px-3 text-xs font-semibold text-brand-200">
          <ShieldCheck className="size-4" aria-hidden="true" /> Espace administrateur
        </p>
      )}

      <nav className="mt-5 flex-1 space-y-4">
        {NAVIGATION[role].map(({ title, items }) => (
          <div key={title ?? 'accueil'}>
            {title && <p className="px-3 pb-1 text-xs font-semibold text-slate-400">{title}</p>}
            <ul className="space-y-0.5">
              {items.map((item) => (
                <li key={item.route}><NavLink item={item} active={route === item.route} badge={badges[item.route]} onClick={() => go(item.route)} /></li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="mt-4 border-t border-white/10 pt-3">
        {role === 'student' && (
          <p className="flex items-center gap-3 px-3 py-2 text-sm">
            <Coins className="size-5 text-accent" aria-hidden="true" />
            <span className="flex-1">Solde SkillCoins</span>
            <strong className="text-white">{integerFr(wallet.available)}</strong>
          </p>
        )}
        <button type="button" className={cx(ROW, 'hover:bg-white/10 hover:text-white')} onClick={onHelp}>
          <CircleHelp className="size-5" aria-hidden="true" /> Besoin d'aide ?
        </button>
      </div>
    </aside>
  );
};
