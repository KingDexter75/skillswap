import { useCallback, useEffect, useState } from 'react';
import type { AppRoute } from '@/types/skillswap';

const ROUTES: readonly AppRoute[] = [
  'landing', 'login', 'register',
  'dashboard', 'matching', 'profile', 'sessions', 'wallet', 'leaderboard', 'resources', 'messages',
  'admin', 'admin-users', 'admin-skills', 'admin-content', 'admin-sessions', 'admin-reports', 'admin-stats', 'admin-settings',
];

const isRoute = (value: string): value is AppRoute => (ROUTES as readonly string[]).includes(value);

const readHash = (): AppRoute => {
  const raw = window.location.hash.replace(/^#\/?/, '');
  return isRoute(raw) ? raw : 'landing';
};

// Routage par hash : le site reste servable en statique, sans réécriture côté serveur.
export const useHashRoute = (): [AppRoute, (route: AppRoute) => void] => {
  const [route, setRoute] = useState<AppRoute>(readHash);

  useEffect(() => {
    const onChange = () => {
      setRoute(readHash());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    window.location.hash = `/${next}`;
  }, []);

  return [route, navigate];
};

export const isAdminRoute = (route: AppRoute): boolean => route.startsWith('admin');
export const isPublicRoute = (route: AppRoute): boolean =>
  route === 'landing' || route === 'login' || route === 'register';
