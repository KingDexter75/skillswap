import { describe, expect, it } from 'vitest';
import { reducer } from '@/context/reducer';
import { initialState } from '@/context/AppData';
import { ME } from '@/data/mockData';
import { balance } from '@/domain/wallet';

describe('reducer', () => {
  it('ne transfère les SkillCoins qu’après la double validation, une seule fois', () => {
    const start = balance(initialState.ledger, ME);
    let state = reducer(initialState, { type: 'session/status', id: 'se-6', status: 'completed' });
    expect(balance(state.ledger, ME)).toBe(start);
    state = reducer(state, { type: 'session/validate', id: 'se-6', by: 'learner' });
    expect(balance(state.ledger, ME)).toBe(start);
    state = reducer(state, { type: 'session/validate', id: 'se-6', by: 'tutor' });
    expect(balance(state.ledger, ME)).toBe(start - 90);
    state = reducer(state, { type: 'session/validate', id: 'se-6', by: 'tutor' });
    expect(balance(state.ledger, ME)).toBe(start - 90);
  });

  it('refuse une transition interdite et des pondérations invalides', () => {
    expect(reducer(initialState, { type: 'session/status', id: 'se-4', status: 'completed' })).toBe(initialState);
    expect(reducer(initialState, { type: 'weights/set', weights: { ...initialState.weights, skills: 90 } })).toBe(initialState);
  });
});

describe('inscription', () => {
  it('un nouvel inscrit démarre à 0 SkillCoins, sans compétences ni historique', () => {
    const profile = { ...initialState.profile, fullName: 'Sarah Nkoa' };
    const state = reducer(initialState, { type: 'account/register', profile });
    expect(balance(state.ledger, ME)).toBe(0);
    expect([state.offers, state.wants, state.sessions, state.reviews].map((l) => l.length)).toEqual([0, 0, 0, 0]);
    expect(state.profile.fullName).toBe('Sarah Nkoa');
  });

  it('une compétence ajoutée est toujours non vérifiée, même si on tente de la déclarer certifiée', () => {
    const skill = { ...initialState.offers[0]!, id: 'x', validation: 'certified' as const };
    const state = reducer(initialState, { type: 'skill/add', list: 'offers', skill });
    expect(state.offers.at(-1)!.validation).toBe('declared');
  });
});
