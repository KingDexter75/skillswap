import { describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { totals } from '@/domain/wallet';
import { DashboardPage } from '@/components/pages/DashboardPage';
import { MatchingPage } from '@/components/pages/MatchingPage';
import { ProfilePage } from '@/components/pages/ProfilePage';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { newAccountState } from './demoState';
import { renderWithProviders } from './render';

describe('nouveau compte', () => {
  it('invite à ajouter ses compétences quand il n’en a aucune', async () => {
    renderWithProviders(<MatchingPage />, newAccountState('Université de Bertoua'));
    expect(await screen.findByRole('link', { name: 'Ajouter mes compétences' })).toHaveAttribute('href', '#/profile');
  });

  it('affiche des dépenses nulles sans signe', () => {
    expect(Object.is(totals([], 'x').spent, 0)).toBe(true);
    renderWithProviders(<DashboardPage navigate={vi.fn()} />, newAccountState('Université de Bertoua'));
    expect(screen.getByText('60 gagnés · 0 dépensés')).toBeInTheDocument();
  });

  it('n’est vérifié que si son établissement l’est', () => {
    const { unmount } = renderWithProviders(<ProfilePage />, newAccountState('Université de Bertoua'));
    expect(screen.queryByText('Étudiant vérifié')).not.toBeInTheDocument();
    unmount();
    renderWithProviders(<ProfilePage />, newAccountState('universite de douala'));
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
