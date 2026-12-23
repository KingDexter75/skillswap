import { afterEach, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PreviewModal } from '@/components/modals/PreviewModal';
import { ToastProvider } from '@/components/ui/Toast';
import type { ResourceFileType } from '@/types/skillswap';
import { demoState } from './demoState';

const show = (fileType: ResourceFileType, answer: () => Response) => {
  vi.stubGlobal('fetch', () => Promise.resolve(answer()));
  Object.assign(URL, { createObjectURL: () => 'blob:document', revokeObjectURL: vi.fn() });
  return render(<ToastProvider><PreviewModal resource={{ ...demoState.resources[0]!, title: 'Droit', fileType }} onClose={vi.fn()} /></ToastProvider>);
};

afterEach(() => vi.unstubAllGlobals());

it('affiche un PDF, puis libère sa mémoire à la fermeture', async () => {
  const { unmount } = show('PDF', () => new Response('%PDF'));
  expect(await screen.findByTitle('Contenu de Droit')).toHaveAttribute('src', 'blob:document');
  unmount();
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:document');
});

it('affiche le texte d’un document Word, ou dit qu’il n’y en a pas', async () => {
  const { unmount } = show('DOCX', () => new Response(JSON.stringify({ text: 'Article premier' })));
  expect(await screen.findByText('Article premier')).toBeInTheDocument();
  unmount();
  show('DOC', () => new Response(JSON.stringify({ text: '' })));
  expect(await screen.findByText(/pas de texte lisible/)).toBeInTheDocument();
});

it('explique un échec', async () => {
  show('PDF', () => new Response(JSON.stringify({ message: 'Ressource introuvable.' }), { status: 404 }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Ressource introuvable.');
});
