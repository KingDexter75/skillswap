import { Suspense, useEffect } from 'react';
import type { AppRoute } from '@/types/skillswap';
import { isAdminRoute, isPublicRoute, useHashRoute } from '@/hooks/useHashRoute';
import { AppShell } from '@/components/layout/AppShell';
import { LandingPage } from '@/components/landing/LandingPage';
import { ConnectionBanner } from '@/components/ui/ConnectionBanner';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import * as Pages from '@/components/pages/lazyPages';
import { useAppData } from '@/context/AppData';
import { login, logout, register } from '@/lib/api';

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
  visio: 'Visio',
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
  const { status, online, role, refresh } = useAppData();
  const home = role === 'admin' ? 'admin' : 'dashboard';
  // Chaque écran n'est ouvert qu'à son public ; le serveur contrôle de toute façon chaque demande.
  const redirect: AppRoute | null =
    status === 'guest' && !isPublicRoute(route) ? 'login'
    : status !== 'ready' || route === 'landing' ? null
    : route === 'register' && role === 'student' ? 'profile'
    : isPublicRoute(route) || isAdminRoute(route) !== (role === 'admin') ? home
    : null;

  useEffect(() => {
    if (redirect) navigate(redirect);
    else document.title = `${PAGE_TITLES[route]} — SkillSwap`;
  }, [route, redirect, navigate]);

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
        if (view === 'edit') return <Pages.CourseNewPage key={courseId} courseId={courseId} navigate={navigate} />;
        return view === 'learn' ? <Pages.CoursePlayerPage key={courseId} courseId={courseId} navigate={navigate} /> : <Pages.CourseDetailPage courseId={courseId} navigate={navigate} />;
      }
      case 'course-new': return <Pages.CourseNewPage navigate={navigate} />;
      case 'my-courses': return <Pages.MyCoursesPage navigate={navigate} />;
      case 'admin-skills': return <Pages.AdminSkillsPage />;
      case 'resources': return <Pages.ResourcesPage />;
      case 'messages': return <Pages.MessagesPage key={param} partnerId={param} />;
      case 'visio': return <Pages.VisioPage sessionId={param} navigate={navigate} />;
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

  if (route === 'landing') return <LandingPage />;
  const banner = online ? null : <ConnectionBanner />;
  const waiting = <main className="mx-auto max-w-3xl p-6">{banner}<ListSkeleton /></main>;
  if (redirect || status === 'loading') return waiting;
  if (route === 'login') return <ErrorBoundary><Suspense fallback={waiting}><Pages.LoginView navigate={navigate} onLogin={(email, password) => login(email, password).then(refresh)} /></Suspense></ErrorBoundary>;
  if (route === 'register') return <ErrorBoundary><Suspense fallback={waiting}><Pages.RegisterView navigate={navigate} onRegister={(...form) => register(...form).then(refresh)} /></Suspense></ErrorBoundary>;
  return (
    <AppShell route={route} role={role} navigate={navigate} onLogout={() => void logout().then(refresh)}>
      {banner}
      <ErrorBoundary key={route}>
        <Suspense fallback={<ListSkeleton />}>{renderPage()}</Suspense>
      </ErrorBoundary>
    </AppShell>
  );
};
