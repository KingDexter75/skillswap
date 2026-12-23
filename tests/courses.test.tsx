import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { checkDuration, checkVideoFile, courseSeconds, nextLesson, progressPercent, starsOf, validateCourse } from '@/domain/courses';
import { courses } from '@/data/mockData';
import { CoursePlayerPage } from '@/components/pages/courses/CoursePlayerPage';
import { CourseDetailPage } from '@/components/pages/courses/CourseDetailPage';
import { CourseNewPage } from '@/components/pages/courses/CourseNewPage';
import { CoursesPage } from '@/components/pages/courses/CoursesPage';
import { WalletPage } from '@/components/pages/WalletPage';
import { OfferModal } from '@/components/modals/OfferModal';
import { boughtState, demoState } from './demoState';
import { renderWithProviders } from './render';

vi.mock('@/lib/video', () => ({ readVideoDuration: (f: File) => Promise.resolve(f.name.startsWith('long') ? 1801 : 120) }));
vi.mock('@/lib/api', () => ({ uploadCover: () => Promise.resolve('/api/files/couverture'), uploadFile: (_: string, f: File) => Promise.resolve({ id: f.name, url: `/api/files/${f.name}` }) }));

const py = courses.find((c) => c.id === 'py-101')!;

describe('règles des formations', () => {
  it('T1 : 1800 s acceptées ; 1801 s, NaN et Infinity refusées', () => {
    expect(checkDuration(1800)).toBeNull();
    expect(checkDuration(1801)).toMatch(/30 minutes/);
    expect(checkDuration(Number.NaN)).toMatch(/illisible/);
    expect(checkDuration(Number.POSITIVE_INFINITY)).toMatch(/illisible/);
  });

  it('T2 : MP4 et WebM acceptés, AVI refusé', () => {
    expect(checkVideoFile('cours.mp4', 1000)).toBeNull();
    expect(checkVideoFile('cours.WEBM', 1000)).toBeNull();
    expect(checkVideoFile('cours.avi', 1000)).toMatch(/MP4 ou WebM/);
  });

  it('T3 : durée totale et progression', () => {
    expect(courseSeconds(py)).toBe(675);
    expect(progressPercent(py, { completed: ['py-101-1', 'py-101-2'], positions: {} })).toBe(29);
    expect(progressPercent(py)).toBe(0);
  });

  it('T4 : leçon suivante, y compris entre sections, et rien après la dernière', () => {
    expect(nextLesson(py, 'py-101-2')?.id).toBe('py-101-3');
    expect(nextLesson(py, 'py-101-7')).toBeUndefined();
  });

  it('T5 : publication refusée sans titre ou sans leçon', () => {
    expect(validateCourse({ ...py, title: 'Py' })).toMatch(/titre/);
    expect(validateCourse({ ...py, sections: [{ id: 's', title: 'Vide', lessons: [] }] })).toMatch(/aucune vidéo/);
    expect(validateCourse(py)).toBeNull();
  });
});

describe('étoiles', () => {
  it('ramènent la part de votes positifs sur 6, et rien sans vote', () => {
    const l = (likes: number, dislikes: number) => ({ likes, dislikes });
    expect([starsOf([]), starsOf([l(0, 0)]), starsOf([l(4, 0)]), starsOf([l(0, 3)]), starsOf([l(1, 1)]), starsOf([l(3, 0), l(0, 1)])]).toEqual([null, null, 6, 0, 3, 4.5]);
  });

  it('voter, changer d’avis puis retirer son vote', () => {
    renderWithProviders(<CoursePlayerPage courseId="py-101" navigate={vi.fn()} />, boughtState);
    expect(screen.getByText('Aucun vote pour le moment')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'J’aime (0)' }));
    expect(screen.getByLabelText('Note 6,0 sur 6')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Je n’aime pas (0)' }));
    expect(screen.getByLabelText('Note 0,0 sur 6')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Je n’aime pas (1)' }));
    expect(screen.getByText('Aucun vote pour le moment')).toBeInTheDocument();
  });

  it('l’auteur ne peut pas voter pour sa vidéo', () => {
    renderWithProviders(<CoursePlayerPage courseId="react-ts" navigate={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'J’aime (0)' })).toBeDisabled();
  });
});

describe('gestion par l’auteur', () => {
  it('seul l’auteur voit Modifier et Supprimer ; la suppression est confirmée', async () => {
    const other = renderWithProviders(<CourseDetailPage courseId="py-101" navigate={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Supprimer' })).not.toBeInTheDocument();
    other.unmount();
    const navigate = vi.fn();
    renderWithProviders(<CourseDetailPage courseId="react-ts" navigate={navigate} />);
    expect(screen.getByRole('button', { name: 'Modifier' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Supprimer' }));
    expect(navigate).not.toHaveBeenCalled();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Supprimer' }));
    await waitFor(() => expect(navigate).toHaveBeenCalledWith('my-courses'));
  });

  it('modifier reprend la formation, sa couverture et ses ressources', async () => {
    const navigate = vi.fn();
    renderWithProviders(<><CourseNewPage courseId="react-ts" navigate={navigate} /><CourseDetailPage courseId="react-ts" navigate={vi.fn()} /></>);
    fireEvent.change(screen.getByLabelText('Titre'), { target: { value: 'React en 2027' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }));
    fireEvent.change(screen.getByLabelText('Choisir l’image de couverture'), { target: { files: [new File(['x'], 'c.png', { type: 'image/png' })] } });
    expect(await screen.findByText('Changer l’image')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Joindre des ressources à Créer un projet Vite'), { target: { files: [new File(['x'], 'exercices.zip'), new File(['x'], 'virus.exe')] } });
    expect(await screen.findByRole('button', { name: 'Retirer exercices.zip' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('virus.exe');
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }));
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer les modifications' }));
    await waitFor(() => expect(navigate).toHaveBeenCalledWith('courses', 'react-ts'));
    expect(screen.getByRole('heading', { level: 1, name: 'React en 2027' })).toBeInTheDocument();
  });

  it('la formation d’un autre ne s’ouvre pas en modification', () => {
    renderWithProviders(<CourseNewPage courseId="py-101" navigate={vi.fn()} />);
    expect(screen.getByText(/n'est pas la vôtre/)).toBeInTheDocument();
  });
});

describe('offre de tutorat', () => {
  it('ne propose que les compétences certifiées', () => {
    renderWithProviders(<OfferModal kind="offer" onClose={vi.fn()} />);
    const options = within(screen.getByLabelText('Compétence certifiée')).getAllByRole('option').map((o) => o.textContent);
    expect(options).toEqual(['Développement Web (React, TypeScript) (Avancé)', 'Algorithmique & Structures de données (Avancé)']);
  });

  it('sans certification, explique quoi faire et ne publie pas', () => {
    renderWithProviders(<OfferModal kind="offer" onClose={vi.fn()} />, { ...demoState, offers: [] });
    expect(screen.getByRole('button', { name: 'Publier' })).toBeDisabled();
    expect(screen.getByText(/pas encore de compétence certifiée/)).toBeInTheDocument();
  });
});

describe('achat d’une formation', () => {
  const page = (view: 'detail' | 'player', state = demoState) =>
    renderWithProviders(view === 'detail' ? <CourseDetailPage courseId="py-101" navigate={vi.fn()} /> : <CoursePlayerPage courseId="py-101" navigate={vi.fn()} />, state);

  it('le prix suit la durée, l’achat le débite et ouvre la formation', () => {
    renderWithProviders(<><WalletPage /><CourseDetailPage courseId="py-101" navigate={vi.fn()} /></>);
    const shown = () => Number(screen.getByText('SkillCoins disponibles').previousElementSibling!.textContent);
    const before = shown();
    expect(screen.queryByRole('button', { name: 'Commencer la formation' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Acheter la formation Python pour débutants' }));
    expect(shown()).toBe(before - 11);
    expect(screen.getByText('Formation obtenue : Python pour débutants', { exact: false })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Commencer la formation' })).toBeInTheDocument();
  });

  it('des SkillCoins réservés à une séance ne paient pas une formation, et l’écran le dit', () => {
    const welcome = demoState.ledger.filter((t) => t.kind === 'welcome');
    const session = { ...demoState.sessions[0]!, learnerId: demoState.userId, tutorId: 'stu-002', hours: 1, rate: undefined, status: 'confirmed' as const };
    const state = { ...demoState, ledger: welcome, sessions: [session] };
    page('detail', state).unmount();
    renderWithProviders(<><WalletPage /><CourseDetailPage courseId="py-101" navigate={vi.fn()} /></>, state);
    expect(screen.getByRole('button', { name: 'Acheter la formation Python pour débutants' })).toBeDisabled();
    expect(screen.getByText('Solde insuffisant : 0 disponibles, 60 réservés à vos séances')).toBeInTheDocument();
    expect(screen.getByText('SkillCoins disponibles').previousElementSibling).toHaveTextContent(/^0$/);
    expect(screen.getByRole('heading', { name: '60 SkillCoins réservés' })).toBeInTheDocument();
    expect(screen.getByText(new RegExp(`${session.subject} avec ${session.partnerName}.*confirmée`))).toBeInTheDocument();
  });

  it('dans le catalogue, le prix et le bouton disparaissent après l’achat', async () => {
    renderWithProviders(<CoursesPage navigate={vi.fn()} />);
    const card = within(screen.getByRole('button', { name: 'Ouvrir la formation Python pour débutants' }).closest('article')!);
    expect(card.getByText('11 SkillCoins')).toBeInTheDocument();
    fireEvent.click(card.getByRole('button', { name: 'Acheter la formation Python pour débutants' }));
    expect(card.queryByRole('button', { name: /Acheter/ })).toBeNull();
    expect(card.queryByText('11 SkillCoins')).toBeNull();
    expect(await screen.findByText(/Formation achetée/)).toBeInTheDocument();
  });

  it('sans achat, seul l’aperçu gratuit se lit', () => {
    page('player');
    expect(screen.getByRole('button', { name: /Votre premier programme/ })).toBeDisabled();
    fireEvent.ended(screen.getByLabelText('Vidéo : Installer Python'));
    expect(screen.getByLabelText('Vidéo : Installer Python')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Voir le prix et acheter' })).toBeInTheDocument();
  });
});

describe('lecteur de cours', () => {
  it('T6 : la fin de la vidéo coche la leçon et passe à la suivante', () => {
    renderWithProviders(<CoursePlayerPage courseId="py-101" navigate={vi.fn()} />, boughtState);
    expect(screen.getByRole('heading', { name: 'Installer Python' })).toBeInTheDocument();
    fireEvent.ended(screen.getByLabelText('Vidéo : Installer Python'));
    expect(screen.getByRole('heading', { name: 'Votre premier programme' })).toBeInTheDocument();
    expect(screen.getByText('14 %')).toBeInTheDocument();
  });
});

describe('publication', () => {
  it('refuse une vidéo de plus de 30 min puis publie la formation dans le catalogue', async () => {
    const navigate = vi.fn();
    renderWithProviders(<><CourseNewPage navigate={navigate} /><CoursesPage navigate={vi.fn()} /></>);
    fireEvent.change(screen.getByLabelText('Titre'), { target: { value: 'Excel pour les étudiants' } });
    fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Tableaux, formules et graphiques pour vos projets.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }));
    const input = screen.getByLabelText('Ajouter des vidéos à la section 1');
    fireEvent.change(input, { target: { files: [new File(['x'], 'long-cours.mp4', { type: 'video/mp4' }), new File(['x'], 'formules.mp4', { type: 'video/mp4' })] } });
    expect(await screen.findByRole('alert')).toHaveTextContent('long-cours.mp4');
    expect(await screen.findByLabelText('Titre de la vidéo 1')).toHaveValue('formules');
    fireEvent.click(screen.getByRole('button', { name: 'Continuer' }));
    fireEvent.click(screen.getByRole('button', { name: 'Publier la formation' }));
    await waitFor(() => expect(navigate).toHaveBeenCalledWith('courses', expect.stringMatching(/^cr-/)));
    expect(screen.getByRole('button', { name: 'Ouvrir la formation Excel pour les étudiants' })).toBeInTheDocument();
  });
});
