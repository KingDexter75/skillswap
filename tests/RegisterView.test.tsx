import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { RegisterView } from '@/components/auth/RegisterView';
import { toProfile, type AccountForm, type ProfileForm } from '@/domain/registration';
import { renderWithProviders } from './render';

const fill = (values: Record<string, string>) =>
  Object.entries(values).forEach(([label, value]) => fireEvent.change(screen.getByLabelText(label), { target: { value } }));

const ACCOUNT = { 'Nom complet': 'Sarah Nkoa', 'Email universitaire': 'sarah@univ-douala.cm', 'Mot de passe': 'Secret123!', 'Confirmer le mot de passe': 'Secret123!' };

const goToStep2 = (onRegister = vi.fn()) => {
  renderWithProviders(<RegisterView navigate={vi.fn()} onRegister={onRegister} />);
  fill(ACCOUNT);
  fireEvent.click(screen.getByRole('button', { name: 'Continuer' }));
  return onRegister;
};

describe('RegisterView', () => {
  it('étape 1 : email non universitaire et mots de passe différents affichent les erreurs', () => {
    renderWithProviders(<RegisterView navigate={vi.fn()} onRegister={vi.fn()} />);
    fill({ ...ACCOUNT, 'Email universitaire': 'sarah@gmail.com', 'Confirmer le mot de passe': 'Autre123!' });
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }));
    expect(screen.getByText(/Utilisez votre email universitaire/)).toBeInTheDocument();
    expect(screen.getByText('Les mots de passe ne correspondent pas.')).toBeInTheDocument();
    expect(screen.queryByLabelText('Ville')).not.toBeInTheDocument();
  });

  it('T14 : étape 2 refuse les champs manquants et une photo qui n’est pas une image', () => {
    const onRegister = goToStep2();
    fireEvent.change(screen.getByLabelText('Photo de profil'), { target: { files: [new File(['x'], 'cv.pdf', { type: 'application/pdf' })] } });
    fireEvent.click(screen.getByRole('button', { name: "S'inscrire" }));
    for (const msg of ['Indiquez votre établissement (3 caractères au minimum).', 'Indiquez votre faculté ou école.', 'Indiquez votre filière.', "Choisissez votre niveau d'étude.", 'Indiquez votre ville.', 'La photo doit être une image (JPG, PNG, WebP).']) {
      expect(screen.getByText(msg)).toBeInTheDocument();
    }
    expect(onRegister).not.toHaveBeenCalled();
  });

  it('inscrit un étudiant avec son profil complet', async () => {
    const onRegister = goToStep2();
    fill({ 'Établissement universitaire': 'Université de Douala', 'Faculté ou école': 'Faculté des Sciences', 'Filière': 'Informatique', "Niveau d'étude": 'Licence 3', Ville: 'Douala', Présentation: 'J’aime les maths.' });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: "S'inscrire" }));
    await waitFor(() => expect(onRegister).toHaveBeenCalledOnce());
    const [account, details] = onRegister.mock.calls[0] as [AccountForm, ProfileForm];
    expect(toProfile(account, details)).toMatchObject({ fullName: 'Sarah Nkoa', shortName: 'Sarah N.', initials: 'SN', university: 'Université de Douala', level: 'Licence 3', city: 'Douala' });
  });
});
