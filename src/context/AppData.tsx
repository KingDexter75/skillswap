import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { ResourceItem, SessionItem, SessionStatus, Skill } from '@/types/skillswap';
import { currentStudent, resources as initialResources, sessions as initialSessions } from '@/data/mockData';

interface AppDataValue {
  sessions: SessionItem[];
  resources: ResourceItem[];
  offers: Skill[];
  wants: Skill[];
  addSession: (session: Omit<SessionItem, 'id'>) => void;
  updateSessionStatus: (id: string, status: SessionStatus) => void;
  addResource: (resource: Omit<ResourceItem, 'id'>) => void;
  incrementDownloads: (id: string) => void;
  addSkill: (list: 'offers' | 'wants', skill: Omit<Skill, 'id'>) => void;
  removeSkill: (list: 'offers' | 'wants', id: string) => void;
}

const AppDataContext = createContext<AppDataValue | null>(null);

const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const AppDataProvider = ({ children }: { children: ReactNode }) => {
  const [sessions, setSessions] = useState<SessionItem[]>(initialSessions);
  const [resources, setResources] = useState<ResourceItem[]>(initialResources);
  const [offers, setOffers] = useState<Skill[]>(currentStudent.offers);
  const [wants, setWants] = useState<Skill[]>(currentStudent.wants);

  const addSession = useCallback((session: Omit<SessionItem, 'id'>) => {
    setSessions((list) => [{ ...session, id: uid('se') }, ...list]);
  }, []);

  const updateSessionStatus = useCallback((id: string, status: SessionStatus) => {
    setSessions((list) => list.map((s) => (s.id === id ? { ...s, status } : s)));
  }, []);

  const addResource = useCallback((resource: Omit<ResourceItem, 'id'>) => {
    setResources((list) => [{ ...resource, id: uid('rs') }, ...list]);
  }, []);

  const incrementDownloads = useCallback((id: string) => {
    setResources((list) => list.map((r) => (r.id === id ? { ...r, downloads: r.downloads + 1 } : r)));
  }, []);

  const addSkill = useCallback((list: 'offers' | 'wants', skill: Omit<Skill, 'id'>) => {
    const setter = list === 'offers' ? setOffers : setWants;
    setter((items) => [...items, { ...skill, id: uid('sk') }]);
  }, []);

  const removeSkill = useCallback((list: 'offers' | 'wants', id: string) => {
    const setter = list === 'offers' ? setOffers : setWants;
    setter((items) => items.filter((s) => s.id !== id));
  }, []);

  const value = useMemo(
    () => ({ sessions, resources, offers, wants, addSession, updateSessionStatus, addResource, incrementDownloads, addSkill, removeSkill }),
    [sessions, resources, offers, wants, addSession, updateSessionStatus, addResource, incrementDownloads, addSkill, removeSkill],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
};

export const useAppData = (): AppDataValue => {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData doit être utilisé dans <AppDataProvider>.');
  return ctx;
};
