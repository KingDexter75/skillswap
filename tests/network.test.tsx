import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AppDataProvider } from '@/context/AppData';
import { MessagesPage } from '@/components/pages/MessagesPage';
import { App } from '@/App';
import { ToastProvider } from '@/components/ui/Toast';
import { findCycles, type MatchProfile } from '@/domain/matching';
import { fetchState, login, logout, sendAction } from '@/lib/api';
import { demoState } from './demoState';

const catalog = { ...demoState, students: demoState.peers, listings: [] };
const json = (data: unknown, etag = 'W/"1"') => new Response(JSON.stringify(data), { headers: { ETag: etag } });
const cut = () => Promise.reject(new TypeError('Failed to fetch'));

/** Serveur simulé ; `down` coupe le réseau. */
const server = { down: false, calls: [] as [string, RequestInit][] };
const stub = () => {
  Object.assign(server, { down: false, calls: [] });
  vi.stubGlobal('fetch', (url: string, init: RequestInit) => {
    server.calls.push([url, init]);
    if (server.down) return cut();
    if ((init.headers as Record<string, string>)['If-None-Match']) return Promise.resolve(new Response(null, { status: 304 }));
    return Promise.resolve(url === '/api/state' ? json(demoState) : url === '/api/catalog' ? json(catalog) : json({ ok: true }));
  });
};

afterEach(async () => {
  stub();
  await logout();
  vi.unstubAllGlobals();
  window.location.hash = '';
});

const show = (hash: string) => {
  window.location.hash = hash;
  render(<ToastProvider><AppDataProvider><App /></AppDataProvider></ToastProvider>);
};

describe('réseau instable', () => {
  it('renvoie une écriture perdue avec la même clé, trois essais au plus', async () => {
    stub();
    server.down = true;
    await expect(sendAction({ type: 'conversation/read', id: 'c1' })).rejects.toThrow('Serveur injoignable');
    const keys = server.calls.map(([, init]) => (init.headers as Record<string, string>)['Idempotency-Key']);
    expect(keys).toHaveLength(3);
    expect(new Set(keys).size).toBe(1);
  });

  it('ne renvoie ni un refus du serveur, ni une connexion', async () => {
    const refuse = vi.fn(() => Promise.resolve(new Response('{"message":"Non"}', { status: 409 })));
    vi.stubGlobal('fetch', refuse);
    await expect(sendAction({ type: 'conversation/read', id: 'c1' })).rejects.toThrow('Non');
    expect(refuse).toHaveBeenCalledTimes(1);
    const lost = vi.fn(cut);
    vi.stubGlobal('fetch', lost);
    await expect(login('a@b.cm', 'x')).rejects.toThrow();
    expect(lost).toHaveBeenCalledTimes(1);
  });

  it('rend le même état tant que le serveur répond 304', async () => {
    stub();
    const first = await fetchState();
    expect(await fetchState()).toBe(first);
  });

  it('garde l’écran et affiche un bandeau pendant la coupure, retiré au retour du réseau', async () => {
    stub();
    show('#/wallet');
    expect(await screen.findByRole('heading', { name: 'Portefeuille SkillCoins' }, { timeout: 5000 })).toBeInTheDocument();
    server.down = true;
    fireEvent(window, new Event('online'));
    expect(await screen.findByText(/Connexion perdue/, undefined, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Portefeuille SkillCoins' })).toBeInTheDocument();
    server.down = false;
    fireEvent(window, new Event('online'));
    await waitFor(() => expect(screen.queryByText(/Connexion perdue/)).not.toBeInTheDocument());
  }, 15_000);

  it('n’envoie pas vers la connexion si le serveur est absent au démarrage', async () => {
    stub();
    server.down = true;
    show('#/wallet');
    expect(await screen.findByText(/Connexion perdue/, undefined, { timeout: 5000 })).toBeInTheDocument();
    expect(window.location.hash).toBe('#/wallet');
  });

  it('rend le texte d’un message qui n’a pas pu partir', async () => {
    stub();
    window.location.hash = '#/messages';
    render(<ToastProvider><AppDataProvider><MessagesPage /></AppDataProvider></ToastProvider>);
    const field = await screen.findByLabelText('Votre message', undefined, { timeout: 5000 });
    server.down = true;
    fireEvent.change(field, { target: { value: 'Rendez-vous à 14 h' } });
    fireEvent.click(screen.getByRole('button', { name: 'Envoyer' }));
    await waitFor(() => expect(screen.getByLabelText('Votre message')).toHaveValue('Rendez-vous à 14 h'), { timeout: 5000 });
    expect(screen.queryByText('Rendez-vous à 14 h', { selector: '.chat-bubble' })).not.toBeInTheDocument();
  });
});

describe('matching avec beaucoup d’étudiants', () => {
  it('cherche les cycles parmi 1 000 profils sans figer la page', () => {
    const profiles = Array.from({ length: 1000 }, (_, i): MatchProfile => ({ id: `p${i}`, teaches: [{ topic: `t${i % 15}`, level: 'Avancé' }], learns: [`t${(i * 7 + 3) % 15}`], slots: [], city: '', mode: 'Les deux', rating: 0 }));
    const start = performance.now();
    findCycles(profiles, 'p0');
    expect(performance.now() - start).toBeLessThan(500);
  });
});
