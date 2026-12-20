import type { ResourceItem, SessionItem, SessionStatus, Skill } from '@/types/skillswap';
import { canTransition } from '@/domain/sessionFlow';
import { settleSession, type Ledger } from '@/domain/wallet';
import { validateWeights, type Weights } from '@/domain/matching';

export interface AppState {
  sessions: SessionItem[];
  ledger: Ledger;
  resources: ResourceItem[];
  offers: Skill[];
  wants: Skill[];
  weights: Weights;
}

export type SkillList = 'offers' | 'wants';

export type Action =
  | { type: 'session/add'; session: SessionItem }
  | { type: 'session/status'; id: string; status: SessionStatus }
  | { type: 'session/validate'; id: string; by: 'tutor' | 'learner' }
  | { type: 'resource/add'; resource: ResourceItem }
  | { type: 'resource/download'; id: string }
  | { type: 'skill/add'; list: SkillList; skill: Skill }
  | { type: 'skill/remove'; list: SkillList; id: string }
  | { type: 'weights/set'; weights: Weights };

const updateSession = (state: AppState, id: string, change: (s: SessionItem) => SessionItem | null): AppState => {
  const current = state.sessions.find((s) => s.id === id);
  const next = current && change(current);
  if (!next) return state;
  const sessions = state.sessions.map((s) => (s.id === id ? next : s));
  const settled = settleSession(state.ledger, next);
  return { ...state, sessions, ledger: settled.ok ? settled.ledger : state.ledger };
};

// Toute modification de l'état passe ici : les règles métier ne peuvent pas être contournées par l'interface.
export const reducer = (state: AppState, action: Action): AppState => {
  switch (action.type) {
    case 'session/add':
      return action.session.status === 'pending' ? { ...state, sessions: [action.session, ...state.sessions] } : state;
    case 'session/status':
      return updateSession(state, action.id, (s) => (canTransition(s.status, action.status) ? { ...s, status: action.status } : null));
    case 'session/validate':
      return updateSession(state, action.id, (s) => (s.status === 'completed' ? { ...s, validatedBy: { ...s.validatedBy, [action.by]: true } } : null));
    case 'resource/add':
      return { ...state, resources: [action.resource, ...state.resources] };
    case 'resource/download':
      return { ...state, resources: state.resources.map((r) => (r.id === action.id ? { ...r, downloads: r.downloads + 1 } : r)) };
    case 'skill/add':
      return { ...state, [action.list]: [...state[action.list], action.skill] };
    case 'skill/remove':
      return { ...state, [action.list]: state[action.list].filter((s) => s.id !== action.id) };
    case 'weights/set':
      return validateWeights(action.weights) ? state : { ...state, weights: action.weights };
  }
};
