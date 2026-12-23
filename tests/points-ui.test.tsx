import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import { useAppData } from '@/context/AppData';
import { balance } from '@/domain/wallet';
import { ME } from '@/data/mockData';
import { ResourcesPage } from '@/components/pages/ResourcesPage';
import { ModerationQueue } from '@/components/pages/admin/ModerationQueue';
import { CoursePlayerPage } from '@/components/pages/courses/CoursePlayerPage';
import { boughtState } from './demoState';
import { renderWithProviders } from './render';

const Balance = ({ account }: { account: string }) => <output aria-label={`solde ${account}`}>{balance(useAppData().ledger, account)}</output>;
const solde = (account: string) => Number(screen.getByLabelText(`solde ${account}`).textContent);

const watch = (video: HTMLElement, until: number, step = 1, from = 0) => {
  for (let t = from; t <= until; t += step) {
    Object.defineProperty(video, 'currentTime', { value: t, configurable: true });
    fireEvent.timeUpdate(video);
  }
  fireEvent.ended(video);
};

describe('points dans l’interface', () => {
  it("acheter une ressource débite l'acheteur et crédite l'auteur, puis donne le téléchargement", async () => {
    renderWithProviders(<><ResourcesPage /><Balance account={ME} /><Balance account="stu-002" /></>);
    const [me, marie] = [solde(ME), solde('stu-002')];
    fireEvent.click(await screen.findByRole('button', { name: /Obtenir Fiches de révision — Analyse mathématique L2 pour 30 SkillCoins/ }));
    expect([solde(ME), solde('stu-002')]).toEqual([me - 30, marie + 30]);
    expect(screen.getByRole('button', { name: 'Télécharger Fiches de révision — Analyse mathématique L2' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Télécharger Cours complet — Algorithmique/ })).toBeInTheDocument();
    expect(screen.queryByText('Modèle Excel de bilan comptable')).not.toBeInTheDocument();
  });

  it("valider une ressource en attente verse les points de publication à l'auteur", () => {
    renderWithProviders(<><ModerationQueue onPreview={() => undefined} /><Balance account="stu-006" /></>);
    const before = solde('stu-006');
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    expect(solde('stu-006')).toBe(before + 12);
    expect(screen.getByText('Aucune ressource en attente.')).toBeInTheDocument();
  });

  it("une vue complète crédite l'auteur une fois ; un saut à la fin ne compte pas", () => {
    renderWithProviders(<><CoursePlayerPage courseId="py-101" navigate={vi.fn()} /><Balance account="stu-005" /></>, boughtState);
    const before = solde('stu-005');
    watch(screen.getByLabelText('Vidéo : Installer Python'), 75);
    expect(solde('stu-005')).toBe(before + 1);
    const second = screen.getByLabelText('Vidéo : Votre premier programme');
    watch(second, 90, 1, 88);
    expect(solde('stu-005')).toBe(before + 1);
  });
});
