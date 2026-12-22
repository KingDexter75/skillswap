import type { Goals, Institution, Topic, ValidationRequest } from '@/types/admin';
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
  | { type: 'skill/certify'; id: string; approve: boolean }
  | { type: 'validation/resolve'; id: string }
  | { type: 'badge/toggle'; id: string }
  | { type: 'goals/set'; goals: Goals };

const key = (name: string) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

// L'établissement est saisi librement à l'inscription : un nom inconnu attend la vérification de l'administrateur.
export const withInstitution = (list: Institution[], p: { university: string; email: string; city: string }): Institution[] =>
  list.some((i) => key(i.name) === key(p.university))
    ? list
    : [...list, { id: `in-${key(p.university).replace(/ /g, '-')}`, name: p.university, domain: p.email.split('@')[1] ?? '', city: p.city, status: 'En attente' }];

export const isInstitutionVerified = (list: Institution[], university: string): boolean =>
  list.some((i) => key(i.name) === key(university) && i.status === 'Vérifié');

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
    case 'skill/certify':
      return {
        ...state,
        offers: state.offers.map((s) =>
          s.id === action.id && s.validation === 'evaluated' && s.certificationRequested ? { ...s, validation: action.approve ? 'certified' : 'evaluated', certificationRequested: false } : s,
        ),
      };
    case 'validation/resolve':
      return { ...state, peerValidations: state.peerValidations.filter((v) => v.id !== action.id) };
    case 'badge/toggle':
      return { ...state, disabledBadges: state.disabledBadges.includes(action.id) ? state.disabledBadges.filter((b) => b !== action.id) : [...state.disabledBadges, action.id] };
    case 'goals/set':
      return validGoal(action.goals.teachHours) && validGoal(action.goals.learnHours) ? { ...state, goals: action.goals } : state;
  }
};
