import { useEffect, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { useAppData } from '@/context/AppData';
import { demoProfile } from '@/data/mockData';
import { totals } from '@/domain/wallet';
import { DashboardPage } from '@/components/pages/DashboardPage';
import { MatchingPage } from '@/components/pages/MatchingPage';
import { ProfilePage } from '@/components/pages/ProfilePage';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { renderWithProviders } from './render';

const NewAccount = ({ university = 'Université de Bertoua', children }: { university?: string; children: ReactNode }) => {
  const { dispatch } = useAppData();
  useEffect(() => dispatch({ type: 'account/register', profile: { ...demoProfile, university } }), [dispatch, university]);
  return children;
};

describe('nouveau compte', () => {
  it('invite à ajouter ses compétences quand il n’en a aucune', async () => {
    renderWithProviders(<NewAccount><MatchingPage /></NewAccount>);
    expect(await screen.findByRole('link', { name: 'Ajouter mes compétences' })).toHaveAttribute('href', '#/profile');
  });

  it('affiche des dépenses nulles sans signe', () => {
    expect(Object.is(totals([], 'x').spent, 0)).toBe(true);
    renderWithProviders(<NewAccount><DashboardPage navigate={vi.fn()} /></NewAccount>);
    expect(screen.getByText('60 gagnés · 0 dépensés')).toBeInTheDocument();
  });

  it('n’est vérifié que si son établissement l’est', () => {
    const { unmount } = renderWithProviders(<NewAccount><ProfilePage /></NewAccount>);
    expect(screen.queryByText('Étudiant vérifié')).not.toBeInTheDocument();
    unmount();
    renderWithProviders(<NewAccount university="universite de douala"><ProfilePage /></NewAccount>);
    expect(screen.getByText('Étudiant vérifié')).toBeInTheDocument();
  });
});

describe('écran chargé à la demande', () => {
  it('affiche un message au lieu d’une page blanche en cas d’échec', () => {
    const silence = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const Broken = (): never => { throw new Error('chunk'); };
    renderWithProviders(<ErrorBoundary><Broken /></ErrorBoundary>);
    expect(screen.getByRole('button', { name: 'Recharger' })).toBeInTheDocument();
    silence.mockRestore();
  });
});
