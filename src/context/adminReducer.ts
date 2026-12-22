import type { Goals, Institution, Topic, ValidationRequest } from '@/types/admin';
import type { AdminUserRow } from '@/types/skillswap';
import type { AppState } from './reducer';

export interface AdminState {
  topics: Topic[];
  institutions: Institution[];
  peerValidations: ValidationRequest[];
  disabledBadges: string[];
  goals: Goals;
  engagement: { referrals: number; streakDays: number };
}

export type AdminAction =
  | { type: 'session/resolve'; id: string; outcome: 'pay' | 'cancel' }
  | { type: 'topic/add'; topic: Topic }
  | { type: 'institution/set'; id: string; status: Institution['status'] }
  | { type: 'user/status'; id: string; status: AdminUserRow['status'] }
  | { type: 'validation/resolve'; id: string; approve: boolean }
  | { type: 'badge/toggle'; id: string; enabled: boolean }
  | { type: 'goals/set'; goals: Goals };

const validGoal = (n: number) => Number.isInteger(n) && n >= 0 && n <= 200;

export const adminReducer = (state: AppState, action: AdminAction, settle: (s: AppState, id: string) => AppState): AppState => {
  switch (action.type) {
    case 'session/resolve': {
      const s = state.sessions.find((x) => x.id === action.id);
      if (s?.status !== 'disputed') return state;
      const next = action.outcome === 'pay' ? { ...s, status: 'completed' as const, validatedBy: { tutor: true, learner: true } } : { ...s, status: 'cancelled' as const };
      return settle({ ...state, sessions: state.sessions.map((x) => (x.id === s.id ? next : x)) }, s.id);
    }
    case 'topic/add':
      return action.topic.label.trim() && !state.topics.some((t) => t.id === action.topic.id) ? { ...state, topics: [...state.topics, action.topic] } : state;
    case 'institution/set':
      return { ...state, institutions: state.institutions.map((i) => (i.id === action.id ? { ...i, status: action.status } : i)) };
    case 'user/status':
      return { ...state, users: state.users.map((u) => (u.id === action.id ? { ...u, status: action.status } : u)) };
    case 'validation/resolve':
      return { ...state, peerValidations: state.peerValidations.filter((v) => v.id !== action.id) };
    case 'badge/toggle':
      return { ...state, disabledBadges: action.enabled ? state.disabledBadges.filter((b) => b !== action.id) : [...state.disabledBadges, action.id] };
    case 'goals/set':
      return validGoal(action.goals.teachHours) && validGoal(action.goals.learnHours) ? { ...state, goals: action.goals } : state;
  }
};
