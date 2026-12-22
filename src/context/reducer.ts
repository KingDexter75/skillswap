import type { Profile, RatingCriterion, ResourceItem, Review, SessionItem, SessionStatus, Skill } from '@/types/skillswap';
import { gradeTest } from '@/domain/skillTest';
import { isCompleteRating } from '@/domain/rating';
import { socialReducer, type SocialAction, type SocialState } from './socialReducer';
import { adminReducer, withInstitution, type AdminAction, type AdminState } from './adminReducer';
import { coursesReducer, type CoursesAction, type CoursesState } from './coursesReducer';
import { rewardsReducer, TODAY, type RewardsAction } from './rewardsReducer';
import { grantWelcome } from '@/domain/rewards';
import { ME } from '@/data/mockData';
import { canTransition } from '@/domain/sessionFlow';
import { settleSession, type Ledger } from '@/domain/wallet';
import { validateWeights, type Weights } from '@/domain/matching';

export interface AppState extends SocialState, AdminState, CoursesState {
  profile: Profile;
  reviews: Review[];
  sessions: SessionItem[];
  ledger: Ledger;
  resources: ResourceItem[];
  offers: Skill[];
  wants: Skill[];
  weights: Weights;
}

export type SkillList = 'offers' | 'wants';

export type Action =
  | SocialAction
  | AdminAction
  | CoursesAction
  | RewardsAction
  | { type: 'session/rate'; id: string; criteria: Record<RatingCriterion, number> }
  | { type: 'review/receive'; review: Review; sessionId: string }
  | { type: 'session/add'; session: SessionItem }
  | { type: 'session/status'; id: string; status: SessionStatus }
  | { type: 'session/validate'; id: string; by: 'tutor' | 'learner' }
  | { type: 'resource/download'; id: string }
  | { type: 'skill/add'; list: SkillList; skill: Skill }
  | { type: 'skill/remove'; list: SkillList; id: string }
  | { type: 'weights/set'; weights: Weights }
  | { type: 'profile/update'; profile: Partial<Profile> }
  | { type: 'account/register'; profile: Profile }
  | { type: 'account/demo'; state: AppState }
  | { type: 'skill/update'; list: SkillList; skill: Skill }
  | { type: 'skill/evaluate'; id: string; answers: Record<string, string> }
  | { type: 'skill/request-certification'; id: string };

const mapSkill = (state: AppState, id: string, change: (s: Skill) => Skill): AppState => ({
  ...state,
  offers: state.offers.map((s) => (s.id === id ? change(s) : s)),
});

const welcomeLedger = () => {
  const r = grantWelcome(Object.freeze([]), ME, TODAY);
  return r.ok ? r.ledger : Object.freeze([]);
};

const settleOne = (state: AppState, id: string): AppState => {
  const session = state.sessions.find((s) => s.id === id);
  const settled = session && settleSession(state.ledger, session);
  return settled?.ok ? { ...state, ledger: settled.ledger } : state;
};

const updateSession = (state: AppState, id: string, change: (s: SessionItem) => SessionItem | null): AppState => {
  const current = state.sessions.find((s) => s.id === id);
  const next = current && change(current);
  if (!next) return state;
  return settleOne({ ...state, sessions: state.sessions.map((s) => (s.id === id ? next : s)) }, id);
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
    case 'resource/review':
    case 'resource/buy':
    case 'lesson/viewed':
      return rewardsReducer(state, action);
    case 'resource/download':
      return { ...state, resources: state.resources.map((r) => (r.id === action.id ? { ...r, downloads: r.downloads + 1 } : r)) };
    case 'skill/add':
      return { ...state, [action.list]: [...state[action.list], { ...action.skill, validation: 'declared', certificationRequested: false }] };
    case 'skill/remove':
      return { ...state, [action.list]: state[action.list].filter((s) => s.id !== action.id) };
    case 'weights/set':
      return validateWeights(action.weights) ? state : { ...state, weights: action.weights };
    case 'profile/update':
      return { ...state, profile: { ...state.profile, ...action.profile } };
    case 'account/register':
      return { ...state, profile: action.profile, institutions: withInstitution(state.institutions, action.profile), reviews: [], sessions: [], ledger: welcomeLedger(), offers: [], wants: [], conversations: [], notifications: [], progress: {}, engagement: { referrals: 0, streakDays: 1 }, goals: { teachHours: 2, learnHours: 2 } };
    case 'account/demo':
      return action.state;
    case 'skill/update':
      return { ...state, [action.list]: state[action.list].map((s) => (s.id === action.skill.id ? { ...action.skill, validation: s.topic === action.skill.topic ? s.validation : 'declared' } : s)) };
    case 'skill/evaluate':
      return mapSkill(state, action.id, (s) => (s.validation === 'declared' && gradeTest(s.topic, action.answers).passed ? { ...s, validation: 'evaluated' } : s));
    case 'session/rate':
      return updateSession(state, action.id, (s) => (s.status === 'completed' && !s.myRating && isCompleteRating(action.criteria) ? { ...s, myRating: action.criteria } : null));
    case 'review/receive': {
      const done = state.sessions.some((s) => s.id === action.sessionId && s.status === 'completed');
      return done && !state.reviews.some((r) => r.id === action.review.id) ? { ...state, reviews: [action.review, ...state.reviews] } : state;
    }
    case 'skill/request-certification':
      return mapSkill(state, action.id, (s) => (s.validation === 'evaluated' ? { ...s, certificationRequested: true } : s));
    case 'session/resolve':
    case 'topic/add':
    case 'institution/set':
    case 'skill/certify':
    case 'validation/resolve':
    case 'badge/toggle':
    case 'goals/set':
      return adminReducer(state, action, settleOne);
    case 'course/publish':
    case 'lesson/complete':
    case 'lesson/position':
      return coursesReducer(state, action);
    default:
      return socialReducer(state, action);
  }
};
