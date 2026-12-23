import { afterEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { AppDataProvider } from '@/context/AppData';
import { AddResourceModal } from '@/components/modals/AddResourceModal';
import { ToastProvider } from '@/components/ui/Toast';

const show = (answer: () => Response) => {
  vi.stubGlobal('fetch', () => Promise.resolve(answer()));
  render(<ToastProvider><AppDataProvider><AddResourceModal open onClose={vi.fn()} /></AppDataProvider></ToastProvider>);
  fireEvent.change(screen.getByLabelText('Choisir un fichier'), { target: { files: [new File(['x'], 'cours.pdf')] } });
};

afterEach(() => vi.unstubAllGlobals());

it('affiche le nombre de pages compté par le serveur, sans saisie', async () => {
  show(() => new Response(JSON.stringify({ id: 'f1', url: '/api/files/f1', pages: 12, status: 'approved' })));
  expect(screen.getByRole('button', { name: 'Envoi en cours…' })).toBeDisabled();
  expect(await screen.findByText('12 page(s) · gain prévu : 24 SkillCoins')).toBeInTheDocument();
  expect(screen.getByText('Document nouveau : il sera publié immédiatement.')).toBeInTheDocument();
  expect(screen.queryByRole('spinbutton')).toBeNull();
  expect(screen.getByRole('button', { name: 'Publier' })).toBeEnabled();
});

it('retire un document dont les pages sont illisibles et dit pourquoi', async () => {
  show(() => new Response(JSON.stringify({ message: 'Document protégé.' }), { status: 400 }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Document protégé.');
  expect(screen.queryByText('cours.pdf')).toBeNull();
});
