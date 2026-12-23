import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import { reducer } from '@/context/reducer';
import { checkAttachment } from '@/domain/attachments';
import { MessagesPage } from '@/components/pages/MessagesPage';
import { AdminReportsPage } from '@/components/pages/admin/AdminReportsPage';
import { demoState as initialState } from './demoState';
import { renderWithProviders } from './render';

vi.mock('@/lib/api', () => ({ fetchFile: () => Promise.resolve(new Blob(['%PDF'])), fileText: () => Promise.resolve('Chapitre premier'), uploadFile: (_: string, f: File) => Promise.resolve({ id: f.name, url: `/api/files/${f.name}` }) }));

const RATING = { teaching: 5, punctuality: 4, clarity: 5, commitment: 5, mastery: 4 };

describe('messagerie', () => {
  it('T16 : envoie un PDF et une image, refuse un exécutable', async () => {
    renderWithProviders(<MessagesPage />);
    const input = screen.getByLabelText('Joindre un fichier');
    fireEvent.change(input, { target: { files: [new File(['%PDF'], 'cours-python.pdf', { type: 'application/pdf' })] } });
    fireEvent.change(input, { target: { files: [new File(['img'], 'schema.png', { type: 'image/png' })] } });
    expect(await screen.findByText('cours-python.pdf')).toBeInTheDocument();
    expect(await screen.findByRole('img', { name: 'schema.png' })).toHaveAttribute('src', '/api/files/schema.png');
    fireEvent.change(input, { target: { files: [new File(['x'], 'virus.exe')] } });
    expect(screen.getByRole('alert')).toHaveTextContent('Format non pris en charge');
    expect(checkAttachment('gros.pdf', 11 * 1024 * 1024)).toEqual({ error: 'Le fichier dépasse 10 Mo.' });
  });

  it('visualise et télécharge une image, un PDF et un document partagés', async () => {
    Object.assign(URL, { createObjectURL: () => 'blob:document', revokeObjectURL: vi.fn() });
    renderWithProviders(<MessagesPage />);
    const preview = async (name: string) => {
      fireEvent.change(screen.getByLabelText('Joindre un fichier'), { target: { files: [new File(['x'], name)] } });
      expect(await screen.findByRole('link', { name: `Télécharger ${name}` })).toHaveAttribute('download', name);
      fireEvent.click(screen.getByRole('button', { name: `Aperçu de ${name}` }));
      const dialog = within(screen.getByRole('dialog', { name }));
      expect(dialog.getByRole('link', { name: 'Télécharger' })).toHaveAttribute('href', `/api/files/${name}`);
      return dialog;
    };
    const close = () => fireEvent.click(screen.getByRole('button', { name: 'Fermer la fenêtre' }));
    expect(await (await preview('schema.png')).findByRole('img')).toHaveAttribute('src', '/api/files/schema.png');
    close();
    expect(await (await preview('cours.pdf')).findByTitle('Contenu de cours.pdf')).toHaveAttribute('src', 'blob:document');
    close();
    expect(await (await preview('notes.docx')).findByText('Chapitre premier')).toBeInTheDocument();
    close();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('nouvelle discussion', () => {
  it('propose les étudiants jamais contactés et crée la discussion au premier message', async () => {
    renderWithProviders(<MessagesPage />);
    const list = within(screen.getByRole('complementary', { name: 'Conversations' }));
    fireEvent.click(screen.getByRole('button', { name: 'Nouvelle discussion' }));
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.queryByText('Marie T.')).toBeNull();
    fireEvent.change(dialog.getByLabelText('Rechercher un étudiant'), { target: { value: 'paul' } });
    expect(dialog.queryByText('Grâce E.')).toBeNull();
    fireEvent.click(dialog.getByRole('button', { name: /Paul N\./ }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('Votre premier message à Paul N.')).toBeInTheDocument();
    expect(list.queryByText('Paul N.')).toBeNull();
    fireEvent.change(screen.getByLabelText('Votre message'), { target: { value: 'Bonjour Paul' } });
    fireEvent.click(screen.getByRole('button', { name: 'Envoyer' }));
    expect(await list.findByText('Paul N.')).toBeInTheDocument();
    expect(await list.findByText('Bonjour Paul')).toBeInTheDocument();
  });

  it('une adresse directe ouvre la discussion de l’étudiant', () => {
    renderWithProviders(<MessagesPage partnerId="stu-006" />);
    expect(screen.getByText(/premier message à Grâce E/)).toBeInTheDocument();
  });
});

describe('signalements', () => {
  it('T18 : un signalement envoyé depuis une conversation arrive chez l’administrateur', () => {
    renderWithProviders(
      <>
        <MessagesPage />
        <AdminReportsPage />
      </>,
    );
    fireEvent.click(screen.getByRole('button', { name: /Signaler/ }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Précisions (facultatif)'), { target: { value: 'Propos insultants' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Envoyer le signalement' }));
    expect(screen.getByText(/Propos insultants/)).toBeInTheDocument();
    expect(screen.getByText(/4 signalements en attente/)).toBeInTheDocument();
  });
});

describe('notation mutuelle', () => {
  it('une séance terminée se note une seule fois, sur les 5 critères', () => {
    let state = reducer(initialState, { type: 'session/rate', id: 'se-7', criteria: { ...RATING, mastery: 0 } });
    expect(state.sessions.find((s) => s.id === 'se-7')!.myRating).toBeUndefined();
    state = reducer(state, { type: 'session/rate', id: 'se-7', criteria: RATING });
    expect(state.sessions.find((s) => s.id === 'se-7')!.myRating).toEqual(RATING);
    expect(reducer(state, { type: 'session/rate', id: 'se-7', criteria: { ...RATING, teaching: 1 } })).toBe(state);
    expect(reducer(state, { type: 'session/rate', id: 'se-1', criteria: RATING })).toBe(state);
  });
});
