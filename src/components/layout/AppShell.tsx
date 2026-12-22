import { useEffect, useState, type ReactNode } from 'react';
import { ChevronDown, Coins, LayoutDashboard, LogOut, Menu, Search, ShieldCheck, User, X } from 'lucide-react';
import type { AppRoute, UserRole } from '@/types/skillswap';
import { useWallet } from '@/hooks/useWallet';
import { useAppData } from '@/context/AppData';
import { Avatar } from '@/components/ui/Avatar';
import { coins, cx } from '@/lib/format';
import { Logo } from '@/components/ui/Logo';
import { BottomNav } from './BottomNav';
import { Sidebar } from './Sidebar';
import { NotificationsMenu } from './NotificationsMenu';
import { HelpModal } from './HelpModal';
import { useLockBodyScroll } from '@/hooks/useLockBodyScroll';

interface AppShellProps {
  route: AppRoute;
  role: UserRole;
  navigate: (route: AppRoute) => void;
  onRoleChange: (role: UserRole) => void;
  onLogout: () => void;
  children: ReactNode;
}

const ROLES = [
  { id: 'student', label: 'Étudiant', icon: User },
  { id: 'admin', label: 'Admin', icon: ShieldCheck },
] as const;

export const AppShell = ({ route, role, navigate, onRoleChange, onLogout, children }: AppShellProps) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const admin = role === 'admin';
  const wallet = useWallet();
  const { profile } = useAppData();
  useLockBodyScroll(drawerOpen, '(max-width: 1023px)');

  // En grand écran la barre latérale est toujours visible : un tiroir resté ouvert se rouvrirait au retour en mobile.
  useEffect(() => {
    const large = window.matchMedia?.('(min-width: 1024px)');
    const close = () => large?.matches && setDrawerOpen(false);
    large?.addEventListener('change', close);
    return () => large?.removeEventListener('change', close);
  }, []);

  const go = (next: AppRoute) => {
    navigate(next);
    setDrawerOpen(false);
  };

  return (
    <div className="drawer lg:drawer-open">
      {/* Un lien #contenu serait lu comme une route par le routeur à hash. */}
      <button type="button" className="btn btn-primary fixed left-4 top-2 z-[120] -translate-y-20 focus:translate-y-0" onClick={() => document.getElementById('contenu')?.focus()}>
        Aller au contenu
      </button>
      <input id="app-drawer" type="checkbox" className="drawer-toggle" checked={drawerOpen} onChange={(e) => setDrawerOpen(e.target.checked)} aria-label="Ouvrir le menu de navigation" />

      <div className="drawer-content flex min-h-screen flex-col">
        <header className="sticky top-0 z-50 flex h-16 items-center gap-3 border-b border-base-300 bg-base-100 px-4 sm:px-6">
          <button
            type="button"
            className="btn btn-ghost btn-square btn-sm lg:hidden"
            onClick={() => setDrawerOpen((open) => !open)}
            aria-expanded={drawerOpen}
            aria-controls="app-drawer-side"
            aria-label={drawerOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          >
            {drawerOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>

          <span className="sm:hidden"><Logo onClick={() => go(admin ? 'admin' : 'dashboard')} /></span>

          <label className="input input-sm hidden h-10 w-full max-w-sm items-center gap-2 border-base-300 bg-base-200 md:flex">
            <Search className="size-4 text-slate-500" aria-hidden="true" />
            <input
              type="search"
              placeholder={admin ? 'Rechercher un utilisateur, une ressource…' : 'Rechercher une compétence, un étudiant…'}
              aria-label="Recherche globale"
              onKeyDown={(e) => e.key === 'Enter' && go(admin ? 'admin-users' : 'matching')}
            />
          </label>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-3">
            <div className="join hidden sm:flex" role="group" aria-label="Changer de vue">
              {ROLES.map(({ id, label, icon: Icon }) => (
                <button key={id} type="button" className={cx('btn join-item btn-sm', role === id ? 'btn-primary' : 'btn-ghost border-base-300')} onClick={() => onRoleChange(id)} aria-pressed={role === id}>
                  <Icon className="size-4" aria-hidden="true" /> {label}
                </button>
              ))}
            </div>

            {!admin && (
              <span className="hidden items-center gap-1.5 whitespace-nowrap rounded-full bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700 xl:inline-flex">
                <Coins className="size-4" aria-hidden="true" /> {coins(wallet.balance)}
              </span>
            )}

            <NotificationsMenu />

            <div className="dropdown dropdown-end">
              <button type="button" tabIndex={0} className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 transition hover:bg-base-200" aria-label="Menu du compte">
                <Avatar initials={admin ? 'AS' : profile.initials} src={admin ? undefined : profile.photoUrl} size="sm" online />
                <span className="hidden whitespace-nowrap text-left leading-tight md:block">
                  <span className="block text-sm font-semibold text-ink-900">{admin ? 'Admin SkillSwap' : profile.fullName}</span>
                  <span className="block text-xs text-slate-500">{admin ? 'Administrateur' : profile.university}</span>
                </span>
                <ChevronDown className="hidden size-4 text-slate-500 md:block" aria-hidden="true" />
              </button>
              <ul tabIndex={0} className="menu dropdown-content z-40 mt-3 w-56 rounded-xl border border-base-300 bg-base-100 p-2 shadow-lift">
                {!admin && (
                  <li><button type="button" onClick={() => go('profile')}><User className="size-4" aria-hidden="true" /> Mon profil</button></li>
                )}
                <li className="sm:hidden">
                  <button type="button" onClick={() => onRoleChange(admin ? 'student' : 'admin')}>
                    <ShieldCheck className="size-4" aria-hidden="true" /> {admin ? 'Vue étudiant' : 'Vue administrateur'}
                  </button>
                </li>
                <li><button type="button" onClick={() => go('landing')}><LayoutDashboard className="size-4" aria-hidden="true" /> Page d'accueil</button></li>
                <li><button type="button" className="text-error" onClick={onLogout}><LogOut className="size-4" aria-hidden="true" /> Se déconnecter</button></li>
              </ul>
            </div>
          </div>
        </header>

        <main id="contenu" tabIndex={-1} className="outline-none mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
        <BottomNav route={route} role={role} go={go} onMenu={() => setDrawerOpen(true)} />
      </div>

      <div id="app-drawer-side" className="drawer-side !z-[110]">
        <label htmlFor="app-drawer" className="drawer-overlay" aria-label="Fermer le menu" />
        <Sidebar route={route} role={role} go={go} onHelp={() => setHelpOpen(true)} onClose={() => setDrawerOpen(false)} />
      </div>

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
};
