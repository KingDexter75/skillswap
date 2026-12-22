import { useCallback, useEffect, useState } from 'react';
import { fetchPage } from '@/lib/api';
import type { Page } from '@/types/skillswap';

const TYPING_MS = 300;

/** Liste paginée et filtrée par le serveur. La demande n'est envoyée qu'après une pause dans la saisie. */
export const usePage = <T>(path: string, filters: Record<string, string>) => {
  const [data, setData] = useState<Page<T> | null>(null);
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);
  const key = new URLSearchParams(filters).toString();
  const [position, setPosition] = useState({ key, page: 1 });
  // Un nouveau filtre ramène à la première page.
  const page = position.key === key ? position.page : 1;

  useEffect(() => {
    let current = true;
    const timer = window.setTimeout(() => {
      fetchPage<T>(`${path}?${key}&page=${page}`)
        .then((next) => { if (current) { setData(next); setFailed(false); } })
        .catch(() => { if (current) setFailed(true); });
    }, version === 0 && page === 1 && !filters.q ? 0 : TYPING_MS);
    return () => { current = false; window.clearTimeout(timer); };
  }, [path, key, page, version, filters.q]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { data, failed, page, setPage: (next: number) => setPosition({ key, page: next }), reload };
};
