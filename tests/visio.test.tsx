import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen } from '@testing-library/react';
import { VisioReminder } from '@/components/layout/VisioReminder';
import { MessageBubble } from '@/components/pages/messages/MessageBubble';
import { VisioPage } from '@/components/pages/visio/VisioPage';
import { visioPhase } from '@/domain/visio';
import type { CallStatus } from '@/lib/visio';
import type { SessionItem } from '@/types/skillswap';
import { demoState } from './demoState';
import { renderWithProviders } from './render';

const call = vi.hoisted(() => ({ onStatus: vi.fn<(status: CallStatus) => void>(), close: vi.fn() }));
vi.mock('@/lib/visio', () => ({
  openMedia: () => Promise.resolve(null),
  VisioCall: class {
    close = call.close;
    constructor(_id: string, _tracks: object, on: { onStatus: (status: CallStatus) => void }) { call.onStatus.mockImplementation(on.onStatus); }
  },
}));

const session: SessionItem = { ...demoState.sessions[0]!, id: 'se-visio', date: '2026-12-23', startTime: '17:00', endTime: '18:00', hours: 1, mode: 'Distanciel', status: 'accepted' };
const state = (changes: Partial<SessionItem> = {}) => ({ ...demoState, sessions: [{ ...session, ...changes }] });
const at = (time: string) => vi.setSystemTime(new Date(`2026-12-23T${time}:00+01:00`));
const popup = () => screen.queryByRole('button', { name: /C’est l’heure de votre visio/ });
const SECOND = { timeout: 2500 };

beforeEach(() => sessionStorage.clear());

describe('créneau de la visio', () => {
  it('ouvre à l’heure de début et ferme à l’heure de fin, à l’heure du Cameroun', () => {
    const phase = (time: string, changes = {}) => visioPhase({ ...session, ...changes }, Date.parse(`2026-12-23T${time}+01:00`));
    expect([phase('16:59:59'), phase('17:00:00'), phase('17:59:59'), phase('18:00:00')]).toEqual(['before', 'open', 'open', 'over']);
    expect(phase('17:30:00', { status: 'pending' })).toBe('closed');
    expect(phase('17:30:00', { mode: 'Présentiel' })).toBe('closed');
    expect(visioPhase({ ...session, startTime: '23:30' }, Date.parse('2026-12-24T00:15:00+01:00'))).toBe('open');
  });
});

describe('rappel', () => {
  it('apparaît quand le créneau commence et disparaît à la fin', async () => {
    at('16:59');
    renderWithProviders(<VisioReminder navigate={vi.fn()} />, state());
    expect(popup()).toBeNull();
    at('17:00');
    expect(await screen.findByRole('button', { name: /C’est l’heure/ }, SECOND)).toHaveTextContent('jusqu’à 18:00');
    at('18:00');
    await vi.waitFor(() => expect(popup()).toBeNull(), SECOND);
  });

  it('ouvre la salle au clic et ne revient pas, même après un rechargement', () => {
    at('17:20');
    const navigate = vi.fn();
    const view = renderWithProviders(<VisioReminder navigate={navigate} />, state());
    fireEvent.click(popup()!);
    expect(navigate).toHaveBeenCalledWith('visio', 'se-visio');
    expect(popup()).toBeNull();
    view.unmount();
    renderWithProviders(<VisioReminder navigate={navigate} />, state());
    expect(popup()).toBeNull();
  });
});

describe('lien et salle', () => {
  const bubble = <MessageBubble message={{ id: 'm-1', fromMe: false, text: 'Visio « Python » #/visio/se-visio', time: '10:00' }} />;

  it('le lien reçu n’est cliquable que pendant le créneau', async () => {
    at('16:59');
    renderWithProviders(bubble, state());
    expect(screen.getByText(/Le lien s’ouvrira le 23 déc. 2026 à 17:00/)).toBeInTheDocument();
    expect(screen.queryByRole('link')).toBeNull();
    at('17:00');
    expect(await screen.findByRole('link', { name: /Rejoindre la visio/ }, SECOND)).toHaveAttribute('href', '#/visio/se-visio');
    at('18:00');
    expect(await screen.findByText('Visio terminée', undefined, SECOND)).toBeInTheDocument();
  });

  it('la page refuse l’entrée avant l’heure et pour une séance inconnue', () => {
    at('16:00');
    renderWithProviders(<VisioPage sessionId="se-visio" navigate={vi.fn()} />, state());
    expect(screen.getByText('La salle n’est pas encore ouverte')).toBeInTheDocument();
    renderWithProviders(<VisioPage sessionId="se-inconnue" navigate={vi.fn()} />, state());
    expect(screen.getByText('Salle introuvable')).toBeInTheDocument();
  });

  it('attend le partenaire, prévient sans caméra et raccroche à la fin du créneau', async () => {
    at('17:58');
    renderWithProviders(<VisioPage sessionId="se-visio" navigate={vi.fn()} />, state());
    expect(screen.getByText('2 min restantes')).toBeInTheDocument();
    await act(async () => { await Promise.resolve(); });
    act(() => call.onStatus('waiting'));
    expect(screen.getByText(`En attente de ${session.partnerName}…`)).toBeInTheDocument();
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /micro/ })).toBeDisabled();
    call.close.mockClear();
    at('18:00');
    expect(await screen.findByText('La visio est terminée', undefined, SECOND)).toBeInTheDocument();
    expect(call.close).toHaveBeenCalled();
  });
});
