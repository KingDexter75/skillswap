import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { ProfilePage } from '@/components/pages/ProfilePage';
import { Pager, usePager } from '@/components/ui/Pager';
import { renderWithProviders } from './render';

afterEach(() => vi.unstubAllGlobals());

describe('profil', () => {
  it('modifie les informations et refuse une ville vide', async () => {
    renderWithProviders(<ProfilePage />);
    fireEvent.click(screen.getByRole('button', { name: 'Modifier le profil' }));
    const dialog = within(screen.getByRole('dialog'));
    fireEvent.change(dialog.getByLabelText('Ville'), { target: { value: ' ' } });
    fireEvent.click(dialog.getByRole('button', { name: 'Enregistrer' }));
    expect(dialog.getByRole('alert')).toHaveTextContent('obligatoires');
    fireEvent.change(dialog.getByLabelText('Ville'), { target: { value: 'Kribi' } });
    fireEvent.change(dialog.getByLabelText("Niveau d'étude"), { target: { value: 'Doctorat' } });
    fireEvent.click(dialog.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByText('Kribi')).toBeInTheDocument();
    expect(screen.getByText(/Doctorat/)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('change le mot de passe et montre le refus du serveur', async () => {
    const fetch = vi.fn(() => Promise.resolve(new Response('{"message":"Le mot de passe actuel est incorrect."}', { status: 403 })));
    vi.stubGlobal('fetch', fetch);
    renderWithProviders(<ProfilePage />);
    fireEvent.click(screen.getByRole('button', { name: 'Changer le mot de passe' }));
    const dialog = within(screen.getByRole('dialog'));
    const type = (label: string, value: string) => fireEvent.change(dialog.getByLabelText(label), { target: { value } });
    type('Mot de passe actuel', 'ancien-mdp');
    type('Nouveau mot de passe', 'nouveau-mdp');
    type('Confirmer le nouveau mot de passe', 'autre-chose');
    fireEvent.click(dialog.getByRole('button', { name: 'Enregistrer' }));
    expect(dialog.getByText('Les mots de passe ne correspondent pas.')).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
    type('Confirmer le nouveau mot de passe', 'nouveau-mdp');
    fireEvent.click(dialog.getByRole('button', { name: 'Enregistrer' }));
    expect(await dialog.findByText('Le mot de passe actuel est incorrect.')).toBeInTheDocument();
    fetch.mockResolvedValue(new Response('{"ok":true}'));
    fireEvent.click(dialog.getByRole('button', { name: 'Enregistrer' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});

const List = ({ filter, size }: { filter: string; size: number }) => {
  const { shown, ...pager } = usePager(Array.from({ length: size }, (_, i) => `n${i + 1}`), 10, filter);
  return <div><p>{shown.join(' ')}</p><Pager {...pager} /></div>;
};

describe('pagination', () => {
  it('avance, recule, et revient à la première page si le filtre change', () => {
    const { rerender } = render(<List filter="a" size={25} />);
    expect(screen.getByRole('button', { name: /Précédent/ })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: /Suivant/ }));
    fireEvent.click(screen.getByRole('button', { name: /Suivant/ }));
    expect(screen.getByText('n21 n22 n23 n24 n25')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Suivant/ })).toBeDisabled();
    rerender(<List filter="a" size={12} />);
    expect(screen.getByText('Page 2 sur 2')).toBeInTheDocument();
    rerender(<List filter="b" size={12} />);
    expect(screen.getByText('Page 1 sur 2')).toBeInTheDocument();
    rerender(<List filter="b" size={10} />);
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });
});
