import { describe, expect, it } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import { reducer } from '@/context/reducer';
import { initialState } from '@/context/AppData';
import { checkAttachment } from '@/domain/attachments';
import { MessagesPage } from '@/components/pages/MessagesPage';
import { AdminReportsPage } from '@/components/pages/admin/AdminReportsPage';
import { renderWithProviders } from './render';

const RATING = { teaching: 5, punctuality: 4, clarity: 5, commitment: 5, mastery: 4 };

describe('messagerie', () => {
  it('T16 : envoie un PDF et une image, refuse un exécutable', () => {
    renderWithProviders(<MessagesPage />);
    const input = screen.getByLabelText('Joindre un fichier');
    fireEvent.change(input, { target: { files: [new File(['%PDF'], 'cours-python.pdf', { type: 'application/pdf' })] } });
    fireEvent.change(input, { target: { files: [new File(['img'], 'schema.png', { type: 'image/png' })] } });
    expect(screen.getByText('cours-python.pdf')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'schema.png' })).toBeInTheDocument();
    fireEvent.change(input, { target: { files: [new File(['x'], 'virus.exe')] } });
    expect(screen.getByRole('alert')).toHaveTextContent('Format non pris en charge');
    expect(checkAttachment('gros.pdf', 11 * 1024 * 1024)).toEqual({ error: 'Le fichier dépasse 10 Mo.' });
  });

  it('partage le lien de visioconférence', () => {
    renderWithProviders(<MessagesPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Partager le lien de visioconférence' }));
    expect(screen.getByRole('link', { name: /Rejoindre la salle de visioconférence/ })).toHaveAttribute('href', expect.stringContaining('https://meet.skillswap.cm/'));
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

  it("l'évaluation reçue n'est ajoutée qu'une fois et seulement pour une séance terminée", () => {
    const review = { id: 'rv-se-7', author: 'Paul N.', authorInitials: 'PN', criteria: RATING, comment: '', date: '2026-12-15', subject: 'Réseaux' };
    const once = reducer(initialState, { type: 'review/receive', sessionId: 'se-7', review });
    expect(once.reviews).toHaveLength(initialState.reviews.length + 1);
    expect(reducer(once, { type: 'review/receive', sessionId: 'se-7', review })).toBe(once);
    expect(reducer(initialState, { type: 'review/receive', sessionId: 'se-1', review })).toBe(initialState);
  });
});
