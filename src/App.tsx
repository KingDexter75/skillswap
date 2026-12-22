import { Suspense, useEffect, useState } from 'react';
import type { AppRoute, UserRole } from '@/types/skillswap';
import { isAdminRoute, isPublicRoute, useHashRoute } from '@/hooks/useHashRoute';
import { AppShell } from '@/components/layout/AppShell';
import { LandingPage } from '@/components/landing/LandingPage';
import { LoginView } from '@/components/auth/LoginView';
import { RegisterView } from '@/components/auth/RegisterView';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import * as Pages from '@/components/pages/lazyPages';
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
      case 'dashboard': return <Pages.DashboardPage navigate={navigate} />;
      case 'matching': return <Pages.MatchingPage />;
      case 'profile': return <Pages.ProfilePage />;
      case 'sessions': return <Pages.SessionsPage />;
      case 'wallet': return <Pages.WalletPage />;
      case 'leaderboard': return <Pages.LeaderboardPage />;
      case 'courses': {
        const [courseId, view] = param.split('/');
        if (!courseId) return <Pages.CoursesPage navigate={navigate} />;
        return view === 'learn' ? <Pages.CoursePlayerPage key={courseId} courseId={courseId} navigate={navigate} /> : <Pages.CourseDetailPage courseId={courseId} navigate={navigate} />;
      }
      case 'course-new': return <Pages.CourseNewPage navigate={navigate} />;
      case 'my-courses': return <Pages.MyCoursesPage navigate={navigate} />;
      case 'admin-skills': return <Pages.AdminSkillsPage />;
      case 'resources': return <Pages.ResourcesPage />;
      case 'messages': return <Pages.MessagesPage />;
      case 'admin': return <Pages.AdminDashboardPage navigate={navigate} />;
      case 'admin-users': return <Pages.AdminUsersPage />;
      case 'admin-content': return <Pages.AdminContentPage />;
      case 'admin-sessions': return <Pages.AdminSessionsPage />;
      case 'admin-reports': return <Pages.AdminReportsPage />;
      case 'admin-stats': return <Pages.AdminStatsPage />;
      case 'admin-settings': return <Pages.AdminSettingsPage />;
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
        <ErrorBoundary key={route}>
          <Suspense fallback={<ListSkeleton />}>{renderPage()}</Suspense>
        </ErrorBoundary>
      </AppShell>
    );

  return (
    <>
      {content}
      <DemoSwitcher route={route} navigate={navigate} />
    </>
  );
};
