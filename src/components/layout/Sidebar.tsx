import { MonitorPlay, X, Trophy, BadgeCheck, Wallet, BookOpen, CalendarDays, CircleHelp, FileStack, Flag, LayoutDashboard, LineChart, MessageSquare, Settings, ShieldCheck, User, Users, UsersRound, type LucideIcon } from 'lucide-react';
import type { AppRoute, UserRole } from '@/types/skillswap';
import { useAppData } from '@/context/AppData';
import { useWallet } from '@/hooks/useWallet';
import { COINS_PER_HOUR } from '@/domain/wallet';
import { Logo } from '@/components/ui/Logo';
import { cx, integerFr } from '@/lib/format';

interface NavItem {
  route: AppRoute;
  label: string;
  icon: LucideIcon;
}

const STUDENT_NAV: NavItem[] = [
  { route: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { route: 'matching', label: 'Matchings', icon: UsersRound },
  { route: 'courses', label: 'Formations', icon: MonitorPlay },
  { route: 'sessions', label: 'Réservations', icon: CalendarDays },
  { route: 'wallet', label: 'Portefeuille', icon: Wallet },
  { route: 'leaderboard', label: 'Classements', icon: Trophy },
  { route: 'resources', label: 'Ressources', icon: BookOpen },
  { route: 'messages', label: 'Messages', icon: MessageSquare },
  { route: 'profile', label: 'Mon profil', icon: User },
];

const ADMIN_NAV: NavItem[] = [
  { route: 'admin', label: 'Tableau de bord', icon: LayoutDashboard },
  { route: 'admin-users', label: 'Utilisateurs', icon: Users },
  { route: 'admin-skills', label: 'Compétences & badges', icon: BadgeCheck },
  { route: 'admin-content', label: 'Contenus & Ressources', icon: FileStack },
  { route: 'admin-sessions', label: 'Sessions', icon: CalendarDays },
  { route: 'admin-reports', label: 'Signalements', icon: Flag },
  { route: 'admin-stats', label: 'Statistiques', icon: LineChart },
  { route: 'admin-settings', label: 'Paramètres', icon: Settings },
];

interface SidebarProps {
  route: AppRoute;
  role: UserRole;
  go: (route: AppRoute) => void;
  onHelp: () => void;
  onClose: () => void;
}

export const Sidebar = ({ route, role, go, onHelp, onClose }: SidebarProps) => {
  const wallet = useWallet();
  const { conversations, reports } = useAppData();
  const badges: Partial<Record<AppRoute, number>> = { messages: conversations.reduce((s, c) => s + c.unread, 0), 'admin-reports': reports.length };
  return (
  <aside className="sidebar-gradient flex min-h-full w-72 max-w-[85vw] flex-col overflow-y-auto px-4 py-6 text-slate-300" aria-label="Navigation principale">
    <div className="px-2">
      <div className="flex items-center justify-between gap-2">
        <Logo variant="light" onClick={() => go(role === 'admin' ? 'admin' : 'dashboard')} />
        <button type="button" className="btn btn-ghost btn-square btn-sm text-slate-300 hover:bg-white/10 lg:hidden" onClick={onClose} aria-label="Fermer le menu">
          <X className="size-5" />
        </button>
      </div>
      {role === 'admin' && (
        <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-brand-200">
          <ShieldCheck className="size-3.5" aria-hidden="true" /> Espace administrateur
        </span>
      )}
    </div>

    <nav className="mt-8 flex-1">
      <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Menu</p>
      <ul className="space-y-1">
        {(role === 'admin' ? ADMIN_NAV : STUDENT_NAV).map(({ route: r, label, icon: Icon }) => {
          const badge = badges[r];
          const active = route === r;
          return (
            <li key={r}>
              <button
                type="button"
                onClick={() => go(r)}
                aria-current={active ? 'page' : undefined}
                className={cx('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition', active ? 'bg-brand-700 text-white shadow-lift' : 'hover:bg-white/5 hover:text-white')}
              >
                <Icon className="size-5" aria-hidden="true" />
                <span className="flex-1 text-left">{label}</span>
                {badge !== undefined && badge > 0 && (
                  <span className={cx('badge badge-sm border-0 font-bold', active ? 'bg-white text-brand-700' : 'bg-brand-600 text-white')}>
                    {badge}<span className="sr-only"> non lus</span>
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>

    {role === 'student' && (
      <div className="mb-4 rounded-xl border border-white/10 bg-white/5 p-4">
        <p className="text-xs text-slate-400">Solde SkillCoins</p>
        <p className="mt-1 flex items-baseline gap-1.5 text-2xl font-extrabold text-white">
          {integerFr(wallet.balance)}<span className="text-xs font-medium text-slate-400">SkillCoins</span>
        </p>
        <p className="mt-1.5 text-[11px] text-slate-400">1 heure de tutorat = {COINS_PER_HOUR} SkillCoins</p>
      </div>
    )}

    <div className="rounded-xl bg-gradient-to-br from-brand-700 to-brand-800 p-4 text-white">
      <CircleHelp className="size-6 text-brand-200" aria-hidden="true" />
      <p className="mt-2 text-sm font-bold">Besoin d'aide ?</p>
      <p className="mt-0.5 text-xs text-brand-100">Notre équipe vous répond en moins de 24 h.</p>
      <button type="button" className="btn btn-sm mt-3 w-full border-0 bg-white text-brand-700 hover:bg-brand-50" onClick={onHelp}>
        Besoin d'aide ?
      </button>
    </div>
  </aside>
  );
};
