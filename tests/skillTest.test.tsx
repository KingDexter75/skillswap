import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { SkillTestModal } from '@/components/modals/SkillTestModal';
import { currentStudent } from '@/data/mockData';
import { renderWithProviders } from './render';

afterEach(() => vi.unstubAllGlobals());

const sent = vi.fn<(answers: number[]) => void>();
const open = async (seconds = 600) => {
  sent.mockClear();
  vi.stubGlobal('fetch', vi.fn((url: string, init?: { body?: string }) => {
    if (url.endsWith('/test')) return Promise.resolve(new Response(JSON.stringify({ seconds, questions: Array.from({ length: 15 }, (_, i) => ({ prompt: `Enoncé ${i + 1}`, choices: ['un', 'deux', 'trois', 'quatre'] })) })));
    if (!url.endsWith('/answers')) return Promise.resolve(new Response('{}', { status: 401 }));
    sent((JSON.parse(init!.body!) as { answers: number[] }).answers);
    return Promise.resolve(new Response('{"correct":12,"total":15,"passed":true}'));
  }));
  renderWithProviders(<SkillTestModal skill={currentStudent.offers[0]!} onClose={() => undefined} />);
  fireEvent.click(screen.getByRole('button', { name: 'Commencer le test' }));
  await screen.findByText('Enoncé 1');
};

describe('passage du test', () => {
  it('répondre à une question puis terminer envoie les réponses et affiche le résultat', async () => {
    await open();
    expect(screen.getByRole('timer')).toHaveTextContent('10:00');
    fireEvent.click(screen.getByLabelText('trois'));
    for (let i = 0; i < 14; i += 1) fireEvent.click(screen.getByRole('button', { name: 'Suivante' }));
    fireEvent.click(screen.getByRole('button', { name: 'Terminer le test' }));
    expect(await screen.findByText(/Test réussi/)).toBeInTheDocument();
    expect(sent).toHaveBeenCalledTimes(1);
    expect(sent).toHaveBeenCalledWith([2, ...Array<number>(14).fill(-1)]);
  });

  it('le test est envoyé seul à la fin du temps', async () => {
    await open(60);
    vi.setSystemTime(new Date('2026-12-22T10:01:01'));
    await waitFor(() => expect(sent).toHaveBeenCalledTimes(1), { timeout: 2000 });
  });

  it('masque les questions à chaque sortie ou capture, et termine à la troisième', async () => {
    await open();
    fireEvent.blur(window);
    expect(screen.queryByText('Enoncé 1')).not.toBeInTheDocument();
    fireEvent.blur(window);
    fireEvent.click(screen.getByRole('button', { name: 'Reprendre le test' }));
    expect(screen.getByText('Enoncé 1')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Meta' });
    expect(screen.getByText(/2 sur 3/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reprendre le test' }));
    expect(fireEvent.copy(document)).toBe(false);
    expect(sent).not.toHaveBeenCalled();
    fireEvent.keyUp(window, { key: 'PrintScreen' });
    await waitFor(() => expect(sent).toHaveBeenCalledTimes(1));
  });
});
