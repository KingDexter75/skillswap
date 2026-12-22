import { ME } from '@/lib/me';
import { addDays, parseIsoDate, todayIso } from '@/lib/format';
import { computeBadges } from '@/domain/badges';
import { inPeriod, rankActive, rankTutors, weeklyChallenges } from '@/domain/gamification';
import { useAppData } from '@/context/AppData';
import { useProfileStats } from './useProfileStats';

const currentWeek = () => {
  const from = addDays(todayIso(), -((parseIsoDate(todayIso()).getDay() + 6) % 7));
  return { from, to: addDays(from, 6) };
};
const currentMonth = () => ({ from: `${todayIso().slice(0, 7)}-01`, to: `${todayIso().slice(0, 7)}-31` });

export const useGamification = () => {
  const { sessions, offers, engagement, disabledBadges, goals, profile, leaderboard } = useAppData();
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
  const month = done.filter((s) => inPeriod(s, currentMonth().from, currentMonth().to));
  const me = { id: ME, name: `${profile.shortName} (vous)`, initials: profile.initials, hoursTaught: stats.hoursTaught, sessions: done.length, rating: stats.rating };
  const rows = [...leaderboard.filter((r) => r.id !== ME), me];
  return {
    badges,
    challenges: weeklyChallenges(sessions, ME, currentWeek()),
    tutors: rankTutors(rows),
    active: rankActive(rows),
    goals,
    goalProgress: {
      teachHours: month.filter((s) => s.tutorId === ME).reduce((h, s) => h + s.hours, 0),
      learnHours: month.filter((s) => s.learnerId === ME).reduce((h, s) => h + s.hours, 0),
    },
  };
};
