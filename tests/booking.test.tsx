import { describe, expect, it } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import { validateBooking } from '@/domain/booking';
import { BookingModal } from '@/components/modals/BookingModal';
import { SessionsPage } from '@/components/pages/SessionsPage';
import { useAppData } from '@/context/AppData';
import { ME, tutoringOffers } from '@/data/mockData';
import { renderWithProviders } from './render';

describe('règles de réservation', () => {
  it('impose une date future cohérente avec le créneau choisi', () => {
    expect(validateBooking('Week-end', '2026-12-26', '2026-12-20')).toBeNull();
    expect(validateBooking('Week-end', '2026-12-23', '2026-12-20')).toMatch(/samedi ou un dimanche/);
    expect(validateBooking('Soir', '2026-12-26', '2026-12-20')).toMatch(/semaine/);
    expect(validateBooking('Soir', '2026-12-19', '2026-12-20')).toMatch(/postérieure/);
    expect(validateBooking('Nuit', '2026-12-22', '2026-12-20')).toMatch(/créneau/);
  });
});

// Joue la réponse du partenaire, qui vient normalement du serveur.
const PartnerAccepts = () => {
  const { sessions, dispatch } = useAppData();
  const sent = sessions.find((s) => s.status === 'pending' && s.requestedBy === ME)!;
  return <button type="button" onClick={() => void dispatch({ type: 'session/status', id: sent.id, status: 'accepted' })}>Le partenaire accepte</button>;
};

describe('parcours de réservation', () => {
  it("offre, profil, disponibilités, date, demande, acceptation puis confirmation", async () => {
    const marie = tutoringOffers.find((o) => o.id === 'of-1')!;
    renderWithProviders(
      <>
        <BookingModal offer={marie} onClose={() => {}} />
        <SessionsPage />
        <PartnerAccepts />
      </>,
    );
    const dialog = screen.getAllByRole('dialog')[0]!;
    expect(within(dialog).getByText('60 SkillCoins')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Continuer' }));
    expect(within(dialog).getByText('Marie Tchamba')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Continuer' }));
    fireEvent.click(within(dialog).getByRole('button', { name: /Week-end/ }));
    fireEvent.change(within(dialog).getByLabelText('Date'), { target: { value: '2026-12-26' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Continuer' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Envoyer la demande' }));

    fireEvent.click(await screen.findByRole('tab', { name: /Demandes envoyées 2/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Le partenaire accepte' }));
    expect(screen.getAllByText('Acceptée')).toHaveLength(2);
    const calendarBefore = screen.getByRole('tab', { name: /Calendrier/ }).textContent;
    fireEvent.click(screen.getByRole('button', { name: /Détails de la session Mathématiques appliquées du 26/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirmer la réservation' }));
    expect(screen.getByRole('tab', { name: /Demandes envoyées/ })).toHaveTextContent('1');
    expect(screen.getByRole('tab', { name: /Calendrier/ }).textContent).not.toBe(calendarBefore);
  });
});
