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
