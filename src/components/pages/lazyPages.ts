import { lazy } from 'react';
import type { AppRoute } from '@/types/skillswap';

type AnyComponent = Awaited<ReturnType<Parameters<typeof lazy>[0]>>['default'];

const screen = <T extends AnyComponent>(load: () => Promise<{ default: T }>) => Object.assign(lazy(load), { load });

// Chaque écran a son propre fichier : l'accueil ne télécharge ni l'espace connecté ni les graphiques.
export const DashboardPage = screen(() => import('@/components/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
export const MatchingPage = screen(() => import('@/components/pages/MatchingPage').then((m) => ({ default: m.MatchingPage })));
export const ProfilePage = screen(() => import('@/components/pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
export const SessionsPage = screen(() => import('@/components/pages/SessionsPage').then((m) => ({ default: m.SessionsPage })));
export const ResourcesPage = screen(() => import('@/components/pages/ResourcesPage').then((m) => ({ default: m.ResourcesPage })));
export const WalletPage = screen(() => import('@/components/pages/WalletPage').then((m) => ({ default: m.WalletPage })));
export const LeaderboardPage = screen(() => import('@/components/pages/LeaderboardPage').then((m) => ({ default: m.LeaderboardPage })));
export const CoursesPage = screen(() => import('@/components/pages/courses/CoursesPage').then((m) => ({ default: m.CoursesPage })));
export const CourseDetailPage = screen(() => import('@/components/pages/courses/CourseDetailPage').then((m) => ({ default: m.CourseDetailPage })));
export const CoursePlayerPage = screen(() => import('@/components/pages/courses/CoursePlayerPage').then((m) => ({ default: m.CoursePlayerPage })));
export const CourseNewPage = screen(() => import('@/components/pages/courses/CourseNewPage').then((m) => ({ default: m.CourseNewPage })));
export const MyCoursesPage = screen(() => import('@/components/pages/courses/MyCoursesPage').then((m) => ({ default: m.MyCoursesPage })));
export const AdminSkillsPage = screen(() => import('@/components/pages/admin/AdminSkillsPage').then((m) => ({ default: m.AdminSkillsPage })));
export const MessagesPage = screen(() => import('@/components/pages/MessagesPage').then((m) => ({ default: m.MessagesPage })));
export const VisioPage = screen(() => import('@/components/pages/visio/VisioPage').then((m) => ({ default: m.VisioPage })));
export const AdminDashboardPage = screen(() => import('@/components/pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })));
export const AdminUsersPage = screen(() => import('@/components/pages/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage })));
export const AdminContentPage = screen(() => import('@/components/pages/admin/AdminContentPage').then((m) => ({ default: m.AdminContentPage })));
export const AdminSessionsPage = screen(() => import('@/components/pages/admin/AdminSessionsPage').then((m) => ({ default: m.AdminSessionsPage })));
export const AdminReportsPage = screen(() => import('@/components/pages/admin/AdminReportsPage').then((m) => ({ default: m.AdminReportsPage })));
export const AdminStatsPage = screen(() => import('@/components/pages/admin/AdminStatsPage').then((m) => ({ default: m.AdminStatsPage })));
export const AdminSettingsPage = screen(() => import('@/components/pages/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage })));
export const LoginView = screen(() => import('@/components/auth/LoginView').then((m) => ({ default: m.LoginView })));
export const RegisterView = screen(() => import('@/components/auth/RegisterView').then((m) => ({ default: m.RegisterView })));

const SCREENS: Partial<Record<AppRoute, { load: () => Promise<unknown> }>> = {
  login: LoginView, register: RegisterView, dashboard: DashboardPage, matching: MatchingPage, profile: ProfilePage, sessions: SessionsPage, resources: ResourcesPage, wallet: WalletPage,
  leaderboard: LeaderboardPage, courses: CoursesPage, messages: MessagesPage, visio: VisioPage, admin: AdminDashboardPage, 'admin-users': AdminUsersPage, 'admin-content': AdminContentPage,
  'admin-sessions': AdminSessionsPage, 'admin-reports': AdminReportsPage, 'admin-stats': AdminStatsPage, 'admin-skills': AdminSkillsPage, 'admin-settings': AdminSettingsPage,
};

/** Télécharge un écran avant qu'on l'ouvre : au survol de son lien, ou au démarrage pendant que les données arrivent. */
export const preload = (route: AppRoute) => { SCREENS[route]?.load().catch(() => undefined); };
