import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { useToast } from '@/components/ui/Toast';
import { ApiError, fetchState, sendAction } from '@/lib/api';
import { setMe } from '@/lib/me';
import { emptyState } from './emptyState';
import { reducer, type Action, type AppState } from './reducer';

type Dispatch = (action: Action) => Promise<boolean>;
type Status = 'loading' | 'guest' | 'ready';

interface AppData extends AppState {
  status: Status;
  /** false après un échec de lecture : les données affichées sont les dernières reçues. */
  online: boolean;
  /** Affiche l'effet immédiatement, puis l'envoie au serveur. Renvoie false s'il l'a refusé. */
  dispatch: Dispatch;
  refresh: () => Promise<void>;
}

const REFRESH_MS = 10_000;
// La lecture d'une vidéo enregistre sa position toutes les 5 s : recharger tout l'état à chaque fois serait inutile.
const SILENT: Action['type'][] = ['lesson/position', 'conversation/read', 'resource/download'];

const AppDataContext = createContext<AppData | null>(null);

export const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;

export const AppDataProvider = ({ children, initial }: { children: ReactNode; initial?: AppState }) => {
  const [state, apply] = useReducer(reducer, initial ?? emptyState);
  const [status, setStatus] = useState<Status>(initial ? 'ready' : 'loading');
  const [online, setOnline] = useState(true);
  const changes = useRef(0);
  const loading = useRef(0);
  const confirmed = useRef(initial ?? emptyState);
  const { notify } = useToast();
  const remote = !initial;

  const refresh = useCallback(async () => {
    const before = changes.current;
    loading.current += 1;
    try {
      const next = await fetchState();
      setOnline(true);
      // Une action lancée entre-temps rend cette réponse périmée : la sienne suivra.
      if (before !== changes.current) return;
      setMe(next.userId);
      confirmed.current = next;
      apply({ type: 'state/replace', state: next });
      setStatus('ready');
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        confirmed.current = emptyState;
        apply({ type: 'state/replace', state: emptyState });
        setStatus('guest');
        setOnline(true);
      } else setOnline(false);
    } finally {
      loading.current -= 1;
    }
  }, []);

  const dispatch = useCallback<Dispatch>(async (action) => {
    apply(action);
    if (!remote) return true;
    const silent = SILENT.includes(action.type);
    if (!silent) changes.current += 1;
    try {
      await sendAction(action);
      if (!silent) await refresh();
      return true;
    } catch (error) {
      if (silent) return false;
      // Sans réseau, le serveur ne peut pas corriger l'affichage : on revient à ce qu'il a confirmé en dernier.
      apply({ type: 'state/replace', state: confirmed.current });
      notify(error instanceof Error ? error.message : 'Action refusée.', 'error');
      await refresh();
      return false;
    }
  }, [notify, refresh, remote]);

  useEffect(() => {
    if (remote) void refresh();
  }, [refresh, remote]);

  useEffect(() => {
    if (!remote || status === 'guest') return;
    const update = () => { if (!document.hidden && !loading.current) void refresh(); };
    const timer = window.setInterval(update, REFRESH_MS);
    window.addEventListener('online', update);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('online', update);
    };
  }, [refresh, remote, status]);

  const value = useMemo(() => ({ ...state, status, online, dispatch, refresh }), [state, status, online, dispatch, refresh]);
  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
};

export const useAppData = () => {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData doit être utilisé dans <AppDataProvider>.');
  return ctx;
};
