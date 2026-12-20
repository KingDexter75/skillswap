import { describe, expect, it } from 'vitest';
import { dateBadge, decimalFr, relativeTime } from '@/lib/format';

describe('relativeTime', () => {
  it.each([
    [0, "à l'instant"],
    [59, 'il y a 59 min'],
    [60, 'il y a 1 h'],
    [1440, 'il y a 1 j'],
  ])('%i minutes -> %s', (minutes, expected) => {
    expect(relativeTime(minutes)).toBe(expected);
  });
});

describe('formatage français', () => {
  it('produit le badge de date et la virgule décimale', () => {
    expect(dateBadge('2026-12-25')).toEqual({ day: '25', month: 'Déc.' });
    expect(decimalFr(4.8)).toBe('4,8');
  });
});
