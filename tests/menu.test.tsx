import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import { AppShell } from '@/components/layout/AppShell';
import { LandingNavbar } from '@/components/landing/LandingNavbar';
import { renderWithProviders } from './render';

describe('menu hamburger', () => {
  it("ouvre la barre latérale avec un bouton Fermer qui la referme", () => {
    renderWithProviders(
      <AppShell route="dashboard" role="student" navigate={vi.fn()} onRoleChange={vi.fn()} onLogout={vi.fn()}>
        contenu
      </AppShell>,
    );
    const drawer = screen.getByLabelText('Ouvrir le menu de navigation') as HTMLInputElement;
    fireEvent.click(screen.getByRole('button', { name: 'Ouvrir le menu' }));
    expect(drawer.checked).toBe(true);
    const close = screen.getAllByRole('button', { name: 'Fermer le menu' }).find((b) => b.closest('aside'))!;
    fireEvent.click(close);
    expect(drawer.checked).toBe(false);
  });

  it("le menu mobile de l'accueil est rendu hors de l'en-tête", () => {
    renderWithProviders(<LandingNavbar navigate={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Ouvrir le menu' }));
    const panel = document.getElementById('mobile-menu')!;
    expect(panel.closest('header')).toBeNull();
    expect(within(panel).getByRole('link', { name: 'Fonctionnement' })).toBeInTheDocument();
  });
});
