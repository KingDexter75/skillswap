import { useCallback, useEffect, useState } from 'react';
import type { AppRoute } from '@/types/skillswap';

const ROUTES: readonly AppRoute[] = [
  'landing', 'login', 'register',
  'dashboard', 'matching', 'profile', 'sessions', 'wallet', 'leaderboard', 'resources', 'messages', 'visio', 'courses', 'course-new', 'my-courses',
  'admin', 'admin-users', 'admin-skills', 'admin-content', 'admin-sessions', 'admin-reports', 'admin-stats', 'admin-settings',
];

const isRoute = (value: string): value is AppRoute => (ROUTES as readonly string[]).includes(value);

export const readHash = (): { route: AppRoute; param: string } => {
  const [head = '', ...rest] = window.location.hash.replace(/^#\/?/, '').split('/');
  return isRoute(head) ? { route: head, param: rest.join('/') } : { route: 'landing', param: '' };
};

// Routage par hash : le site reste servable en statique, sans réécriture côté serveur.
export type Navigate = (route: AppRoute, param?: string) => void;

export const useHashRoute = (): [AppRoute, Navigate, string] => {
  const [location, setLocation] = useState(readHash);

  useEffect(() => {
    const onChange = () => {
      setLocation(readHash());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  const navigate = useCallback<Navigate>((next, param) => {
    window.location.hash = param ? `/${next}/${param}` : `/${next}`;
  }, []);

  return [location.route, navigate, location.param];
};

export const isAdminRoute = (route: AppRoute): boolean => route.startsWith('admin');
export const isPublicRoute = (route: AppRoute): boolean =>
  route === 'landing' || route === 'login' || route === 'register';
