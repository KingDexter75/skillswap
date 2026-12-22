import { DEFAULT_WEIGHTS } from '@/domain/matching';
import type { AppState } from './reducer';

export const emptyState: AppState = {
  userId: '',
  role: 'student',
  profile: { fullName: '', shortName: '', initials: '', email: '', university: '', faculty: '', field: '', level: '', city: '', bio: '', slots: [], joinedAt: '1970-01-01' },
  goals: { teachHours: 0, learnHours: 0 },
  engagement: { referrals: 0, streakDays: 0 },
  weights: DEFAULT_WEIGHTS,
  reviews: [], sessions: [], ledger: [], resources: [], offers: [], wants: [], peers: [], listings: [], conversations: [], notifications: [], reports: [],
  topics: [], institutions: [], peerValidations: [], disabledBadges: [], courses: [], leaderboard: [], users: [],
  progress: {},
  stats: null,
};
