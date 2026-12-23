import { describe, expect, it } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import { gradeTest, NO_ANSWER, QUESTION_COUNT } from '@/domain/skillTest';
import { averageByCriterion, overallRating } from '@/domain/rating';
import { ProfilePage } from '@/components/pages/ProfilePage';
import { currentStudent } from '@/data/mockData';
import { renderWithProviders } from './render';

describe('test de compétence', () => {
  it('T13 : 12 bonnes réponses sur 15 valident, 11 non, une absence de réponse compte comme fausse', () => {
    const questions = Array.from({ length: QUESTION_COUNT }, (_, i) => ({ answer: i % 4 }));
    const right = (count: number) => questions.map((q, i) => (i < count ? q.answer : NO_ANSWER));
    expect(gradeTest(questions, right(12))).toEqual({ correct: 12, total: 15, passed: true });
    expect(gradeTest(questions, right(11)).passed).toBe(false);
    expect(gradeTest(questions, []).correct).toBe(0);
  });
});

describe('réputation', () => {
  it('T17 : moyennes par critère et note globale', () => {
    const reviews = currentStudent.reviews;
    expect(averageByCriterion(reviews)).toEqual({ teaching: 4.7, punctuality: 4.7, clarity: 4.7, commitment: 4.7, mastery: 5 });
    expect(overallRating(reviews)).toBe(4.7);
  });
});

describe('gestion des compétences', () => {
  it('T15 : modifier puis supprimer une compétence', () => {
    renderWithProviders(<ProfilePage />);
    fireEvent.click(screen.getByRole('button', { name: 'Modifier Bases de données SQL' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Compétence'), { target: { value: 'SQL avancé' } });
    fireEvent.change(within(dialog).getByLabelText('Expérience'), { target: { value: '5 ans' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }));
    expect(screen.getByText('SQL avancé')).toBeInTheDocument();
    expect(screen.getByText(/5 ans d'expérience/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Supprimer SQL avancé' }));
    // Rien n'est supprimé avant la confirmation.
    expect(screen.getByRole('button', { name: 'Modifier SQL avancé' })).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Supprimer' }));
    expect(screen.queryByText('SQL avancé')).not.toBeInTheDocument();
  });

  it('le tarif est affiché sans pouvoir être modifié', () => {
    renderWithProviders(<ProfilePage />);
    fireEvent.click(screen.getByRole('button', { name: 'Modifier Bases de données SQL' }));
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByText('60 SkillCoins par heure')).toBeInTheDocument();
    expect(dialog.queryByRole('spinbutton')).not.toBeInTheDocument();
  });

  it('ajouter une compétence à enseigner propose aussitôt le test, pas une compétence à apprendre', async () => {
    renderWithProviders(<ProfilePage />);
    const add = (column: RegExp, name: string) => {
      fireEvent.click(screen.getByRole('button', { name: column }));
      const dialog = within(screen.getByRole('dialog'));
      fireEvent.change(dialog.getByLabelText('Compétence'), { target: { value: name } });
      fireEvent.click(dialog.getByRole('button', { name: 'Ajouter' }));
    };
    add(/Ajouter : .*apprendre/, 'Espagnol');
    expect(await screen.findByText('Espagnol')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    add(/Ajouter : .*enseigner/, 'Docker');
    expect(await screen.findByRole('heading', { name: 'Test : Docker' })).toBeInTheDocument();
  });
});
