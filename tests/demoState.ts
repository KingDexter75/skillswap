import { adminReports, adminStats, conversations, courses, currentStudent, demoProfile, initialLedger, institutions, leaderboardSeed, ME, notifications, peers, resources, sessions, TOPICS, tutoringOffers } from '@/data/mockData';
import { courseSeconds } from '@/domain/courses';
import { buyCourse, grantWelcome } from '@/domain/rewards';
import { DEFAULT_WEIGHTS } from '@/domain/matching';
import type { AppState } from '@/context/reducer';

export const demoState: AppState = {
  userId: ME, role: 'student', profile: demoProfile, peers, leaderboard: leaderboardSeed, stats: adminStats,
  reviews: currentStudent.reviews, sessions, ledger: initialLedger, resources, offers: currentStudent.offers, wants: currentStudent.wants,
  weights: DEFAULT_WEIGHTS, listings: tutoringOffers, conversations, notifications, reports: adminReports, topics: TOPICS, institutions,
  disabledBadges: [], goals: { teachHours: 6, learnHours: 3 }, engagement: { referrals: 3, streakDays: 7 }, courses,
  votes: {},
  progress: { 'maths-edo': { completed: ['maths-edo-1', 'maths-edo-2'], positions: { 'maths-edo-3': 42 }, lastLessonId: 'maths-edo-3' } },
};

const python = courses.find((c) => c.id === 'py-101')!;
const sale = buyCourse(initialLedger, { ...python, seconds: courseSeconds(python) }, ME, '2026-12-22');

/** Le compte de démonstration a acheté la formation Python. */
export const boughtState: AppState = { ...demoState, ledger: sale.ok ? sale.ledger : [] };

const welcome = grantWelcome([], ME, '2026-12-22');

export const newAccountState = (university: string): AppState => ({
  ...demoState, profile: { ...demoProfile, university }, ledger: welcome.ok ? welcome.ledger : [], offers: [], wants: [], sessions: [], reviews: [], progress: {},
});
