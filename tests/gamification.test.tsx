import { describe, expect, it } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import { computeBadges, type ActivityStats } from '@/domain/badges';
import { rankTutors, weeklyChallenges } from '@/domain/gamification';
import { successRate, topTopics } from '@/domain/stats';
import { reducer } from '@/context/reducer';
import { initialState } from '@/context/AppData';
import { ME, skill } from '@/data/mockData';
import { balance } from '@/domain/wallet';
import { RegisterProfileStep } from '@/components/auth/RegisterProfileStep';
import { InstitutionsPanel } from '@/components/pages/admin/InstitutionsPanel';
import { renderWithProviders } from './render';

const ZERO: ActivityStats = { sessionsDone: 0, sessionsTaught: 0, sessionsLearned: 0, hoursTaught: 0, certifiedTopics: [], referrals: 0, streakDays: 0 };
const earned = (stats: Partial<ActivityStats>) => computeBadges({ ...ZERO, ...stats }).filter((b) => b.earned).map((b) => b.id);

describe('badges', () => {
  it('T12 : Premier pas après 1 séance, Mentor d’or à 50 h et pas avant', () => {
    expect(earned({})).toEqual([]);
    expect(earned({ sessionsDone: 1 })).toEqual(['first-step']);
    expect(earned({ hoursTaught: 49 })).not.toContain('mentor-gold');
    expect(earned({ hoursTaught: 50 })).toContain('mentor-gold');
    expect(earned({ certifiedTopics: ['python'] })).toContain('expert-python');
  });

  it('un badge désactivé par l’admin disparaît', () => {
    expect(computeBadges(ZERO, ['streak']).map((b) => b.id)).not.toContain('streak');
  });
});

describe('classements et défis', () => {
  it('à heures égales, la meilleure note passe devant', () => {
    const rows = [
      { id: 'a', name: 'A', initials: 'A', hoursTaught: 10, sessions: 5, rating: 4.2 },
      { id: 'b', name: 'B', initials: 'B', hoursTaught: 10, sessions: 5, rating: 4.9 },
      { id: 'c', name: 'C', initials: 'C', hoursTaught: 12, sessions: 1, rating: 3 },
    ];
    expect(rankTutors(rows).map((r) => r.id)).toEqual(['c', 'b', 'a']);
  });

  it('les défis hebdomadaires comptent les séances de la semaine', () => {
    const c = weeklyChallenges(initialState.sessions, ME, { from: '2026-12-14', to: '2026-12-20' });
    expect(c.find((x) => x.id === 'teach')).toMatchObject({ current: 1, target: 2 });
    expect(c.find((x) => x.id === 'learn')).toMatchObject({ current: 1, target: 1 });
  });
});

describe('administration', () => {
  it('un litige tranché « payer » transfère les SkillCoins une seule fois', () => {
    const start = balance(initialState.ledger, ME);
    const paid = reducer(initialState, { type: 'session/resolve', id: 'se-15', outcome: 'pay' });
    expect(balance(paid.ledger, ME)).toBe(start - 60);
    expect(reducer(paid, { type: 'session/resolve', id: 'se-15', outcome: 'pay' })).toBe(paid);
    const cancelled = reducer(initialState, { type: 'session/resolve', id: 'se-15', outcome: 'cancel' });
    expect(balance(cancelled.ledger, ME)).toBe(start);
  });

  it('seule une compétence évaluée et soumise peut être certifiée', () => {
    let state = reducer(initialState, { type: 'skill/certify', id: 'sk-1', approve: true });
    expect(state.offers.find((s) => s.id === 'sk-1')!.validation).toBe('evaluated');
    state = reducer(state, { type: 'skill/request-certification', id: 'sk-1' });
    state = reducer(state, { type: 'skill/certify', id: 'sk-1', approve: true });
    expect(state.offers.find((s) => s.id === 'sk-1')!.validation).toBe('certified');
  });

  it('objectifs invalides refusés', () => {
    expect(reducer(initialState, { type: 'goals/set', goals: { teachHours: -1, learnHours: 2 } })).toBe(initialState);
  });

  it('un établissement vérifié par l’admin devient proposé à l’inscription', () => {
    renderWithProviders(
      <>
        <InstitutionsPanel />
        <RegisterProfileStep form={{ university: '', faculty: '', field: '', level: '', city: '', bio: '', terms: false }} errors={{}} update={() => {}} initials="SN" onPhoto={() => {}} />
      </>,
    );
    expect(screen.queryByRole('option', { name: 'Université de Bamenda' })).not.toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Vérifier' })[0]!);
    expect(screen.getByRole('option', { name: 'Université de Bamenda' })).toBeInTheDocument();
  });
});

describe('statistiques', () => {
  it('compétences les plus recherchées et taux de réussite', () => {
    const py = skill('a', 'Python', 'python', 'Débutant');
    const ma = skill('b', 'Maths', 'maths', 'Débutant');
    expect(topTopics([[py, ma], [py], [py, py]])).toEqual([{ topic: 'python', count: 3 }, { topic: 'maths', count: 1 }]);
    expect(successRate(initialState.sessions)).toBe(78);
  });
});
