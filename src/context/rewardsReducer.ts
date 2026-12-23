import type { ResourceItem } from '@/types/skillswap';
import { ME } from '@/lib/me';
import { buyCourse, buyResource, grantPublish, revokePublish, rewardView } from '@/domain/rewards';
import { todayIso } from '@/lib/format';
import { courseSeconds, lessonsOf } from '@/domain/courses';
import type { SettleResult } from '@/domain/wallet';
import type { AppState } from './reducer';

export type RewardsAction =
  | { type: 'resource/add'; resource: ResourceItem }
  | { type: 'resource/review'; id: string; approve: boolean }
  | { type: 'resource/withdraw'; id: string }
  | { type: 'resource/buy'; id: string }
  | { type: 'course/buy'; id: string }
  | { type: 'lesson/viewed'; courseId: string; lessonId: string; played: number };

const apply = (state: AppState, result: SettleResult, change: Partial<AppState> = {}): AppState =>
  result.ok ? { ...state, ...change, ledger: result.ledger } : state;

export const rewardsReducer = (state: AppState, action: RewardsAction): AppState => {
  switch (action.type) {
    case 'resource/add':
      return action.resource.pages >= 1 ? { ...state, resources: [{ ...action.resource, authorId: ME, status: 'pending' }, ...state.resources] } : state;
    case 'resource/review': {
      const r = state.resources.find((x) => x.id === action.id);
      if (r?.status !== 'pending') return state;
      const resources = state.resources.map((x) => (x.id === r.id ? { ...x, status: action.approve ? ('approved' as const) : ('rejected' as const) } : x));
      return action.approve ? apply(state, grantPublish(state.ledger, r, todayIso()), { resources }) : { ...state, resources };
    }
    case 'resource/withdraw': {
      const r = state.resources.find((x) => x.id === action.id && x.status === 'approved');
      return r ? apply(state, revokePublish(state.ledger, r, todayIso()), { resources: state.resources.map((x) => (x === r ? { ...x, status: 'rejected' } : x)) }) : state;
    }
    case 'resource/buy': {
      const r = state.resources.find((x) => x.id === action.id && x.status === 'approved');
      return r ? apply(state, buyResource(state.ledger, r, ME, todayIso())) : state;
    }
    case 'course/buy': {
      const c = state.courses.find((x) => x.id === action.id);
      return c ? apply(state, buyCourse(state.ledger, { ...c, seconds: courseSeconds(c) }, ME, todayIso())) : state;
    }
    case 'lesson/viewed': {
      const course = state.courses.find((c) => c.id === action.courseId);
      const lesson = course && lessonsOf(course).find((l) => l.id === action.lessonId);
      return course && lesson ? apply(state, rewardView(state.ledger, lesson, course.authorId, ME, action.played, todayIso())) : state;
    }
  }
};
