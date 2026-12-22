import { lazy } from 'react';

// Chaque écran a son propre fichier : l'accueil ne télécharge ni l'espace connecté ni les graphiques.
export const DashboardPage = lazy(() => import('@/components/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
export const MatchingPage = lazy(() => import('@/components/pages/MatchingPage').then((m) => ({ default: m.MatchingPage })));
export const ProfilePage = lazy(() => import('@/components/pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
export const SessionsPage = lazy(() => import('@/components/pages/SessionsPage').then((m) => ({ default: m.SessionsPage })));
export const ResourcesPage = lazy(() => import('@/components/pages/ResourcesPage').then((m) => ({ default: m.ResourcesPage })));
export const WalletPage = lazy(() => import('@/components/pages/WalletPage').then((m) => ({ default: m.WalletPage })));
export const LeaderboardPage = lazy(() => import('@/components/pages/LeaderboardPage').then((m) => ({ default: m.LeaderboardPage })));
export const CoursesPage = lazy(() => import('@/components/pages/courses/CoursesPage').then((m) => ({ default: m.CoursesPage })));
export const CourseDetailPage = lazy(() => import('@/components/pages/courses/CourseDetailPage').then((m) => ({ default: m.CourseDetailPage })));
export const CoursePlayerPage = lazy(() => import('@/components/pages/courses/CoursePlayerPage').then((m) => ({ default: m.CoursePlayerPage })));
export const CourseNewPage = lazy(() => import('@/components/pages/courses/CourseNewPage').then((m) => ({ default: m.CourseNewPage })));
export const MyCoursesPage = lazy(() => import('@/components/pages/courses/MyCoursesPage').then((m) => ({ default: m.MyCoursesPage })));
export const AdminSkillsPage = lazy(() => import('@/components/pages/admin/AdminSkillsPage').then((m) => ({ default: m.AdminSkillsPage })));
export const MessagesPage = lazy(() => import('@/components/pages/MessagesPage').then((m) => ({ default: m.MessagesPage })));
export const AdminDashboardPage = lazy(() => import('@/components/pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })));
export const AdminUsersPage = lazy(() => import('@/components/pages/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage })));
export const AdminContentPage = lazy(() => import('@/components/pages/admin/AdminContentPage').then((m) => ({ default: m.AdminContentPage })));
export const AdminSessionsPage = lazy(() => import('@/components/pages/admin/AdminSessionsPage').then((m) => ({ default: m.AdminSessionsPage })));
export const AdminReportsPage = lazy(() => import('@/components/pages/admin/AdminReportsPage').then((m) => ({ default: m.AdminReportsPage })));
export const AdminStatsPage = lazy(() => import('@/components/pages/admin/AdminStatsPage').then((m) => ({ default: m.AdminStatsPage })));
export const AdminSettingsPage = lazy(() => import('@/components/pages/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage })));
