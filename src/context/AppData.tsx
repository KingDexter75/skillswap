import { createContext, useContext, useMemo, useReducer, type Dispatch, type ReactNode } from 'react';
import { courses, adminReports, institutions, peerValidations, TOPICS, conversations, currentStudent, demoProfile, initialLedger, notifications, resources, sessions, tutoringOffers } from '@/data/mockData';
import { DEFAULT_WEIGHTS } from '@/domain/matching';
import { reducer, type Action, type AppState } from './reducer';

const AppDataContext = createContext<(AppState & { dispatch: Dispatch<Action> }) | null>(null);

export const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const initialState: AppState = {
  profile: demoProfile,
  reviews: currentStudent.reviews,
  sessions,
  ledger: initialLedger,
  resources,
  offers: currentStudent.offers,
  wants: currentStudent.wants,
  weights: DEFAULT_WEIGHTS,
  listings: tutoringOffers,
  conversations,
  notifications,
  reports: adminReports,
  topics: TOPICS,
  institutions,
  peerValidations,
  disabledBadges: [],
  goals: { teachHours: 6, learnHours: 3 },
  engagement: { referrals: 3, streakDays: 7 },
  courses,
  progress: { 'maths-edo': { completed: ['maths-edo-1', 'maths-edo-2'], positions: { 'maths-edo-3': 42 }, lastLessonId: 'maths-edo-3' } },
};

export const AppDataProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(reducer, initialState);
  const value = useMemo(() => ({ ...state, dispatch }), [state]);
  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
};

export const useAppData = () => {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData doit être utilisé dans <AppDataProvider>.');
  return ctx;
};
