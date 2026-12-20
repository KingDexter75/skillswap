import { leaderboardSeed, ME } from '@/data/mockData';
import { computeBadges } from '@/domain/badges';
import { inPeriod, rankActive, rankTutors, weeklyChallenges } from '@/domain/gamification';
import { useAppData } from '@/context/AppData';
import { useProfileStats } from './useProfileStats';

const WEEK = { from: '2026-12-14', to: '2026-12-20' };
const MONTH = { from: '2026-12-01', to: '2026-12-31' };

export const useGamification = () => {
  const { sessions, offers, engagement, disabledBadges, goals, profile } = useAppData();
  const stats = useProfileStats();
  const done = sessions.filter((s) => s.status === 'completed');
  const badges = computeBadges(
    {
      sessionsDone: done.length,
      sessionsTaught: done.filter((s) => s.tutorId === ME).length,
      sessionsLearned: done.filter((s) => s.learnerId === ME).length,
      hoursTaught: stats.hoursTaught,
      certifiedTopics: offers.filter((o) => o.validation === 'certified').map((o) => o.topic),
      ...engagement,
    },
    disabledBadges,
  );
  const month = done.filter((s) => inPeriod(s, MONTH.from, MONTH.to));
  const me = { id: ME, name: `${profile.shortName} (vous)`, initials: profile.initials, hoursTaught: stats.hoursTaught, sessions: done.length, rating: stats.rating };
  const rows = [...leaderboardSeed, me];
  return {
    badges,
    challenges: weeklyChallenges(sessions, ME, WEEK),
    tutors: rankTutors(rows),
    active: rankActive(rows),
    goals,
    goalProgress: {
      teachHours: month.filter((s) => s.tutorId === ME).reduce((h, s) => h + s.hours, 0),
      learnHours: month.filter((s) => s.learnerId === ME).reduce((h, s) => h + s.hours, 0),
    },
  };
};
