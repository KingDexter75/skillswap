import { BadgeCheck, BookOpen, CalendarDays, FileStack, Flag, LayoutDashboard, LineChart, MessageSquare, MonitorPlay, Settings, Trophy, User, Users, UsersRound, Wallet, type LucideIcon } from 'lucide-react';
import type { AppRoute, UserRole } from '@/types/skillswap';
import { useAppData } from '@/context/AppData';

export interface NavItem {
  route: AppRoute;
  label: string;
  icon: LucideIcon;
  /** Présent si l'écran figure dans la barre basse mobile, où la place manque pour le libellé complet. */
  short?: string;
}

interface NavGroup {
  title?: string;
  items: NavItem[];
}

export const NAVIGATION: Record<UserRole, NavGroup[]> = {
  student: [
    { items: [{ route: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard, short: 'Accueil' }] },
    {
      title: 'Apprendre',
      items: [
        { route: 'matching', label: 'Matchings', icon: UsersRound, short: 'Matchings' },
        { route: 'courses', label: 'Formations', icon: MonitorPlay },
        { route: 'resources', label: 'Ressources', icon: BookOpen },
      ],
    },
    {
      title: 'Échanger',
      items: [
        { route: 'sessions', label: 'Réservations', icon: CalendarDays, short: 'Séances' },
        { route: 'messages', label: 'Messages', icon: MessageSquare, short: 'Messages' },
      ],
    },
    {
      title: 'Mon compte',
      items: [
        { route: 'wallet', label: 'Portefeuille', icon: Wallet },
        { route: 'leaderboard', label: 'Classements', icon: Trophy },
        { route: 'profile', label: 'Mon profil', icon: User },
      ],
    },
  ],
  admin: [
    { items: [{ route: 'admin', label: 'Tableau de bord', icon: LayoutDashboard, short: 'Accueil' }] },
    {
      title: 'Communauté',
      items: [
        { route: 'admin-users', label: 'Utilisateurs', icon: Users, short: 'Comptes' },
        { route: 'admin-reports', label: 'Signalements', icon: Flag, short: 'Alertes' },
      ],
    },
    {
      title: 'Contenu',
      items: [
        { route: 'admin-sessions', label: 'Sessions', icon: CalendarDays, short: 'Sessions' },
        { route: 'admin-content', label: 'Contenus & Ressources', icon: FileStack },
        { route: 'admin-skills', label: 'Compétences & badges', icon: BadgeCheck },
      ],
    },
    {
      title: 'Pilotage',
      items: [
        { route: 'admin-stats', label: 'Statistiques', icon: LineChart },
        { route: 'admin-settings', label: 'Paramètres', icon: Settings },
      ],
    },
  ],
};

export const useNavBadges = (): Partial<Record<AppRoute, number>> => {
  const { conversations, reports } = useAppData();
  return { messages: conversations.reduce((s, c) => s + c.unread, 0), 'admin-reports': reports.length };
};
