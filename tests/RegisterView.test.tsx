import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { RegisterView } from '@/components/auth/RegisterView';
import { renderWithProviders } from './render';

const fill = (values: Record<string, string>) =>
  Object.entries(values).forEach(([label, value]) => fireEvent.change(screen.getByLabelText(label), { target: { value } }));

describe('RegisterView', () => {
  it('affiche les erreurs pour un email non universitaire et des mots de passe différents', () => {
    const onRegister = vi.fn();
    renderWithProviders(<RegisterView navigate={vi.fn()} onRegister={onRegister} />);
    fill({ 'Nom complet': 'Dexter Dakleu', 'Email universitaire': 'dexter@gmail.com', 'Mot de passe': 'Secret123!', 'Confirmer le mot de passe': 'Autre123!' });
    fireEvent.click(screen.getByRole('button', { name: "S'inscrire" }));
    expect(screen.getByText(/Utilisez votre email universitaire/)).toBeInTheDocument();
    expect(screen.getByText('Les mots de passe ne correspondent pas.')).toBeInTheDocument();
    expect(onRegister).not.toHaveBeenCalled();
  });

  it('inscrit un étudiant valide', async () => {
    const onRegister = vi.fn();
    renderWithProviders(<RegisterView navigate={vi.fn()} onRegister={onRegister} />);
    fill({ 'Nom complet': 'Dexter Dakleu', 'Email universitaire': 'dexter@univ-douala.cm', 'Mot de passe': 'Secret123!', 'Confirmer le mot de passe': 'Secret123!' });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: "S'inscrire" }));
    await waitFor(() => expect(onRegister).toHaveBeenCalledOnce(), { timeout: 2000 });
  });
});
