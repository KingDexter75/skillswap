import { useEffect, useState } from 'react';
import type { AppRoute, UserRole } from '@/types/skillswap';
import { isAdminRoute, isPublicRoute, useHashRoute } from '@/hooks/useHashRoute';
import { AppShell } from '@/components/layout/AppShell';
import { LandingPage } from '@/components/landing/LandingPage';
import { LoginView } from '@/components/auth/LoginView';
import { RegisterView } from '@/components/auth/RegisterView';
import { DashboardPage } from '@/components/pages/DashboardPage';
import { MatchingPage } from '@/components/pages/MatchingPage';
import { ProfilePage } from '@/components/pages/ProfilePage';
import { SessionsPage } from '@/components/pages/SessionsPage';
import { ResourcesPage } from '@/components/pages/ResourcesPage';
import { WalletPage } from '@/components/pages/WalletPage';
import { LeaderboardPage } from '@/components/pages/LeaderboardPage';
import { CoursesPage } from '@/components/pages/courses/CoursesPage';
import { CourseDetailPage } from '@/components/pages/courses/CourseDetailPage';
import { CoursePlayerPage } from '@/components/pages/courses/CoursePlayerPage';
import { CourseNewPage } from '@/components/pages/courses/CourseNewPage';
import { MyCoursesPage } from '@/components/pages/courses/MyCoursesPage';
import { AdminSkillsPage } from '@/components/pages/admin/AdminSkillsPage';
import { MessagesPage } from '@/components/pages/MessagesPage';
import { AdminDashboardPage } from '@/components/pages/admin/AdminDashboardPage';
import { AdminUsersPage } from '@/components/pages/admin/AdminUsersPage';
import { AdminContentPage } from '@/components/pages/admin/AdminContentPage';
import { AdminSessionsPage } from '@/components/pages/admin/AdminSessionsPage';
import { AdminReportsPage } from '@/components/pages/admin/AdminReportsPage';
import { AdminStatsPage } from '@/components/pages/admin/AdminStatsPage';
import { AdminSettingsPage } from '@/components/pages/admin/AdminSettingsPage';
import { DemoSwitcher } from '@/components/layout/DemoSwitcher';
import { initialState, useAppData } from '@/context/AppData';

const PAGE_TITLES: Record<AppRoute, string> = {
  landing: 'Accueil',
  login: 'Connexion',
  register: 'Créer un compte étudiant',
  dashboard: 'Tableau de bord',
  matching: 'Matchings',
  profile: 'Mon profil',
  sessions: 'Réservations',
  wallet: 'Portefeuille SkillCoins',
  leaderboard: 'Classements et défis',
  courses: 'Formations vidéo',
  'course-new': 'Publier une formation',
  'my-courses': 'Mes formations',
  'admin-skills': 'Compétences et badges',
  resources: 'Ressources',
  messages: 'Messages',
  admin: 'Tableau de bord administrateur',
  'admin-users': 'Utilisateurs',
  'admin-content': 'Contenus & Ressources',
  'admin-sessions': 'Sessions',
  'admin-reports': 'Signalements',
  'admin-stats': 'Statistiques',
  'admin-settings': 'Paramètres',
};

export const App = () => {
  const [route, navigate, param] = useHashRoute();
  const { dispatch } = useAppData();
  const [role, setRole] = useState<UserRole>(isAdminRoute(route) ? 'admin' : 'student');

  useEffect(() => {
    document.title = `${PAGE_TITLES[route]} — SkillSwap`;
    if (!isPublicRoute(route)) setRole(isAdminRoute(route) ? 'admin' : 'student');
  }, [route]);

  const changeRole = (next: UserRole) => {
    setRole(next);
    navigate(next === 'admin' ? 'admin' : 'dashboard');
  };

  const renderPage = () => {
    switch (route) {
      case 'dashboard': return <DashboardPage navigate={navigate} />;
      case 'matching': return <MatchingPage />;
      case 'profile': return <ProfilePage />;
      case 'sessions': return <SessionsPage />;
      case 'wallet': return <WalletPage />;
      case 'leaderboard': return <LeaderboardPage />;
      case 'courses': {
        const [courseId, view] = param.split('/');
        if (!courseId) return <CoursesPage navigate={navigate} />;
        return view === 'learn' ? <CoursePlayerPage key={courseId} courseId={courseId} navigate={navigate} /> : <CourseDetailPage courseId={courseId} navigate={navigate} />;
      }
      case 'course-new': return <CourseNewPage navigate={navigate} />;
      case 'my-courses': return <MyCoursesPage navigate={navigate} />;
      case 'admin-skills': return <AdminSkillsPage />;
      case 'resources': return <ResourcesPage />;
      case 'messages': return <MessagesPage />;
      case 'admin': return <AdminDashboardPage navigate={navigate} />;
      case 'admin-users': return <AdminUsersPage />;
      case 'admin-content': return <AdminContentPage />;
      case 'admin-sessions': return <AdminSessionsPage />;
      case 'admin-reports': return <AdminReportsPage />;
      case 'admin-stats': return <AdminStatsPage />;
      case 'admin-settings': return <AdminSettingsPage />;
      default: return null;
    }
  };

  let content;
  if (route === 'landing') content = <LandingPage navigate={navigate} />;
  else if (route === 'login') content = <LoginView navigate={navigate} onLogin={(r) => {
    dispatch({ type: 'account/demo', state: initialState });
    navigate(r === 'admin' ? 'admin' : 'dashboard');
  }} />;
  else if (route === 'register') content = <RegisterView navigate={navigate} onRegister={(profile) => {
    dispatch({ type: 'account/register', profile });
    navigate('profile');
  }} />;
  else
    content = (
      <AppShell route={route} role={role} navigate={navigate} onRoleChange={changeRole} onLogout={() => navigate('login')}>
        {renderPage()}
      </AppShell>
    );

  return (
    <>
      {content}
      <DemoSwitcher route={route} navigate={navigate} />
    </>
  );
};
