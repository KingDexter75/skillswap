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
});
