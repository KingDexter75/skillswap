import { adminReports, adminStats, adminUsers, conversations, courses, currentStudent, demoProfile, initialLedger, institutions, leaderboardSeed, ME, notifications, peers, peerValidations, resources, sessions, TOPICS, tutoringOffers } from '@/data/mockData';
import { grantWelcome } from '@/domain/rewards';
import { DEFAULT_WEIGHTS } from '@/domain/matching';
import type { AppState } from '@/context/reducer';

export const demoState: AppState = {
  userId: ME, role: 'student', profile: demoProfile, peers, leaderboard: leaderboardSeed, users: adminUsers, stats: adminStats,
  reviews: currentStudent.reviews, sessions, ledger: initialLedger, resources, offers: currentStudent.offers, wants: currentStudent.wants,
  weights: DEFAULT_WEIGHTS, listings: tutoringOffers, conversations, notifications, reports: adminReports, topics: TOPICS, institutions, peerValidations,
  disabledBadges: [], goals: { teachHours: 6, learnHours: 3 }, engagement: { referrals: 3, streakDays: 7 }, courses,
  progress: { 'maths-edo': { completed: ['maths-edo-1', 'maths-edo-2'], positions: { 'maths-edo-3': 42 }, lastLessonId: 'maths-edo-3' } },
};

const welcome = grantWelcome([], ME, '2026-12-22');

export const newAccountState = (university: string): AppState => ({
  ...demoState, profile: { ...demoProfile, university }, ledger: welcome.ok ? welcome.ledger : [], offers: [], wants: [], sessions: [], reviews: [], progress: {},
});
