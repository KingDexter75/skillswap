import { describe, expect, it } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useHashRoute } from '@/hooks/useHashRoute';

describe('useHashRoute', () => {
  it("renvoie à l'accueil pour un hash inconnu", () => {
    window.location.hash = '#/inconnu';
    expect(renderHook(() => useHashRoute()).result.current[0]).toBe('landing');
  });

  it('lit une route connue', () => {
    window.location.hash = '#/sessions';
    expect(renderHook(() => useHashRoute()).result.current[0]).toBe('sessions');
  });
});
