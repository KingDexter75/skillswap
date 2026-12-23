import { describe, expect, it } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import { MatchingPage } from '@/components/pages/MatchingPage';
import { renderWithProviders } from './render';

describe('MatchingPage', () => {
  it("affiche l'état vide quand aucun profil ne correspond, puis restaure la liste", async () => {
    renderWithProviders(<MatchingPage />);
    expect(await screen.findAllByRole('button', { name: 'Demander un échange' })).toHaveLength(4);

    fireEvent.change(screen.getByLabelText('Matière'), { target: { value: 'Python pour la science' } });
    expect(await screen.findByText('Aucun profil ne correspond')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Réinitialiser/ }));
    expect(await screen.findAllByRole('button', { name: 'Demander un échange' })).toHaveLength(4);
  });

  it('la case ajoute les étudiants sans matching, soumis aux mêmes filtres, à qui on peut écrire', async () => {
    renderWithProviders(<MatchingPage />);
    expect(screen.queryByRole('link', { name: 'Écrire à Paul N.' })).toBeNull();
    fireEvent.click(screen.getByLabelText('Afficher aussi les étudiants sans matching'));
    expect(screen.getByRole('link', { name: 'Écrire à Paul N.' })).toHaveAttribute('href', '#/messages/stu-005');
    expect(screen.queryByRole('link', { name: 'Écrire à Marie T.' })).toBeNull();
    fireEvent.change(screen.getByLabelText('Rechercher un partenaire'), { target: { value: 'marie' } });
    expect(await screen.findByText('Étudiants sans matching (0)')).toBeInTheDocument();
  });
});
