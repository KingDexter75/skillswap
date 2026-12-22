import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { checkDuration, checkVideoFile, courseSeconds, nextLesson, progressPercent, validateCourse } from '@/domain/courses';
import { courses } from '@/data/mockData';
import { CoursePlayerPage } from '@/components/pages/courses/CoursePlayerPage';
import { CourseNewPage } from '@/components/pages/courses/CourseNewPage';
import { CoursesPage } from '@/components/pages/courses/CoursesPage';
import { renderWithProviders } from './render';

vi.mock('@/lib/video', () => ({ readVideoDuration: (f: File) => Promise.resolve(f.name.startsWith('long') ? 601 : 120) }));
vi.mock('@/lib/api', () => ({ uploadFile: (_: string, f: File) => Promise.resolve({ id: f.name, url: `/api/files/${f.name}` }) }));

const py = courses.find((c) => c.id === 'py-101')!;

describe('règles des formations', () => {
  it('T1 : 600 s acceptées ; 601 s, NaN et Infinity refusées', () => {
    expect(checkDuration(600)).toBeNull();
    expect(checkDuration(601)).toMatch(/10 minutes/);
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

describe('lecteur de cours', () => {
  it('T6 : la fin de la vidéo coche la leçon et passe à la suivante', () => {
    renderWithProviders(<CoursePlayerPage courseId="py-101" navigate={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'Installer Python' })).toBeInTheDocument();
    fireEvent.ended(screen.getByLabelText('Vidéo : Installer Python'));
    expect(screen.getByRole('heading', { name: 'Votre premier programme' })).toBeInTheDocument();
    expect(screen.getByText('14 %')).toBeInTheDocument();
  });
});

describe('publication', () => {
  it('refuse une vidéo de plus de 10 min puis publie la formation dans le catalogue', async () => {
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
