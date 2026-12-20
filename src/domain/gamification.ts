import type { SessionItem } from '@/types/skillswap';

export interface LeaderRow {
  id: string;
  name: string;
  initials: string;
  hoursTaught: number;
  sessions: number;
  rating: number;
}

// À heures égales, la meilleure réputation passe devant.
export const rankTutors = (rows: LeaderRow[]): LeaderRow[] => [...rows].sort((a, b) => b.hoursTaught - a.hoursTaught || b.rating - a.rating);

export const rankActive = (rows: LeaderRow[]): LeaderRow[] => [...rows].sort((a, b) => b.sessions - a.sessions || b.rating - a.rating);

export const inPeriod = (s: SessionItem, from: string, to: string) => s.date >= from && s.date <= to;

export interface Challenge {
  id: string;
  label: string;
  current: number;
  target: number;
}

export const weeklyChallenges = (sessions: SessionItem[], me: string, week: { from: string; to: string }): Challenge[] => {
  const inWeek = sessions.filter((s) => inPeriod(s, week.from, week.to) && s.status !== 'cancelled' && s.status !== 'declined');
  const cap = (n: number, t: number) => Math.min(n, t);
  return [
    { id: 'teach', label: 'Donner 2 séances cette semaine', current: cap(inWeek.filter((s) => s.tutorId === me).length, 2), target: 2 },
    { id: 'learn', label: 'Suivre 1 séance cette semaine', current: cap(inWeek.filter((s) => s.learnerId === me).length, 1), target: 1 },
    { id: 'rate', label: 'Évaluer 2 partenaires', current: cap(sessions.filter((s) => s.myRating).length, 2), target: 2 },
  ];
};
