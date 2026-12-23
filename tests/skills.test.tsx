import { describe, expect, it } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import { gradeTest } from '@/domain/skillTest';
import { averageByCriterion, overallRating } from '@/domain/rating';
import { ProfilePage } from '@/components/pages/ProfilePage';
import { currentStudent } from '@/data/mockData';
import { renderWithProviders } from './render';

describe('test de compétence', () => {
  it('T13 : 3 bonnes réponses sur 4 valident, 2 sur 4 non', () => {
    const good = { html: '<a>', css: 'color', js: 'object', exo: ' 2,4,6 ' };
    expect(gradeTest('web', good)).toEqual({ correct: 4, total: 4, passed: true });
    expect(gradeTest('web', { ...good, exo: 'faux' }).passed).toBe(true);
    expect(gradeTest('web', { ...good, exo: 'faux', js: 'array' }).passed).toBe(false);
    expect(gradeTest('chimie', {}).passed).toBe(false);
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

  it('passer le test fait évoluer la compétence de Non vérifiée à Évaluée', () => {
    renderWithProviders(<ProfilePage />);
    const row = screen.getByText('Bases de données SQL').closest('li')!;
    expect(within(row).getByText('Non vérifiée')).toBeInTheDocument();
    fireEvent.click(within(row).getByRole('button', { name: /Passer le test/ }));
    const dialog = screen.getByRole('dialog');
    for (const answer of ['WHERE', 'LEFT JOIN', 'COUNT']) fireEvent.click(within(dialog).getByLabelText(answer));
    fireEvent.change(within(dialog).getByLabelText('Réponse 4'), { target: { value: 'distinct' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Valider mes réponses' }));
    expect(within(dialog).getByText(/Test réussi/)).toBeInTheDocument();
    expect(within(screen.getByText('Bases de données SQL').closest('li')!).getByText('Évaluée')).toBeInTheDocument();
  });
});
