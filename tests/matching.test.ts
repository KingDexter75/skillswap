import { describe, expect, it } from 'vitest';
import { criterionScores, DEFAULT_WEIGHTS, findCycles, matchScore, validateWeights, type MatchProfile } from '@/domain/matching';

const profile = (id: string, teaches: string, learns: string, extra: Partial<MatchProfile> = {}): MatchProfile => ({
  id, teaches: [{ topic: teaches, level: 'Avancé' }], learns: [learns], slots: ['Week-end'], city: 'Douala', mode: 'En ligne', rating: 5, ...extra,
});

const sarah = profile('sarah', 'maths', 'python');
const david = profile('david', 'python', 'maths');

describe('matching', () => {
  it('T1 : Sarah et David ont une correspondance de compétences parfaite', () => {
    expect(criterionScores(sarah, david).skills).toBe(1);
    expect(matchScore(sarah, david)).toBe(100);
  });

  it('T2 : le score est la somme pondérée des critères', () => {
    const other = profile('x', 'python', 'anglais', { city: 'Yaoundé', rating: 4, slots: ['Soir'] });
    const s = criterionScores(sarah, other);
    const expected = Object.entries(DEFAULT_WEIGHTS).reduce((sum, [k, w]) => sum + s[k as keyof typeof s] * w, 0);
    expect(matchScore(sarah, other)).toBe(Math.round(expected));
    expect(validateWeights(DEFAULT_WEIGHTS)).toBeNull();
  });

  it("T3 : des pondérations dont le total n'est pas 100 % sont refusées", () => {
    expect(validateWeights({ ...DEFAULT_WEIGHTS, skills: 50 })).toMatch(/100 %/);
    expect(validateWeights({ ...DEFAULT_WEIGHTS, skills: -10, availability: 70 })).toMatch(/positif/);
  });

  it('T4 : détecte le cycle Sarah -> David -> Paul -> Sarah, et rien sans cycle', () => {
    const s = profile('sarah', 'maths', 'python');
    const d = profile('david', 'python', 'anglais');
    const p = profile('paul', 'anglais', 'maths');
    expect(findCycles([s, d, p], 'sarah')).toEqual([['sarah', 'david', 'paul']]);
    expect(findCycles([s, d, profile('paul', 'anglais', 'chimie')])).toEqual([]);
  });
});
