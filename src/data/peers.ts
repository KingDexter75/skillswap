import type { Student } from '@/types/skillswap';
import { skill } from './catalog';

type PeerBase = Omit<Student, 'schedule' | 'reviews' | 'badges' | 'verified' | 'availability'> & Partial<Pick<Student, 'verified' | 'availability'>>;

const peer = (p: PeerBase): Student => ({ verified: true, availability: 'Disponible', schedule: [], reviews: [], badges: [], ...p });

export const marie = peer({
  id: 'stu-002', fullName: 'Marie Tchamba', shortName: 'Marie T.', initials: 'MT', email: 'marie.tchamba@univ-yaounde1.cm',
  university: 'Université de Yaoundé I', faculty: 'Faculté des Sciences', field: 'Mathématiques', level: 'Licence 3', city: 'Yaoundé',
  bio: 'Étudiante en mathématiques, j’adore rendre l’analyse et l’algèbre accessibles.',
  rating: 4.9, reviewsCount: 41, joinedAt: '2025-10-02', slots: ['Soir', 'Week-end'], learningMode: 'En ligne',
  offers: [
    skill('m-1', 'Mathématiques appliquées', 'maths', 'Avancé', { experience: '3 ans', availability: 'Soir', mode: 'En ligne', validation: 'certified' }),
    skill('m-2', 'Statistiques', 'stats', 'Avancé'),
  ],
  wants: [skill('m-3', 'Développement Web', 'web', 'Débutant')],
});

export const yann = peer({
  id: 'stu-003', fullName: 'Yann Kamga', shortName: 'Yann K.', initials: 'YK', email: 'yann.kamga@univ-douala.cm',
  university: 'Université de Douala', faculty: 'Faculté des Lettres et Sciences Humaines', field: 'Langues étrangères appliquées', level: 'Master 2', city: 'Douala',
  bio: 'Bilingue français-anglais, j’accompagne les étudiants en anglais académique et technique.',
  rating: 4.7, reviewsCount: 28, joinedAt: '2025-11-20', availability: 'Occupé', slots: ['Week-end'], learningMode: 'Présentiel',
  offers: [
    skill('y-1', 'Anglais technique', 'anglais', 'Avancé', { experience: '4 ans', validation: 'evaluated', mode: 'Présentiel' }),
    skill('y-2', 'Rédaction académique', 'redaction', 'Intermédiaire'),
  ],
  wants: [skill('y-3', 'Bases de données SQL', 'sql', 'Débutant')],
});

export const aicha = peer({
  id: 'stu-004', fullName: 'Aïcha Bello', shortName: 'Aïcha B.', initials: 'AB', email: 'aicha.bello@univ-ngaoundere.cm',
  university: 'Université de Ngaoundéré', faculty: 'Faculté des Arts, Lettres et Sciences Humaines', field: 'Design graphique', level: 'Licence 2', city: 'Ngaoundéré',
  bio: 'Designer junior, passionnée par Figma et les interfaces accessibles.', verified: false,
  rating: 4.5, reviewsCount: 12, joinedAt: '2026-01-08', slots: ['Après-midi'], learningMode: 'En ligne',
  offers: [skill('a-1', 'Design UI / UX', 'design', 'Intermédiaire')],
  wants: [skill('a-2', 'Algorithmique', 'algo', 'Débutant')],
});

export const paul = peer({
  id: 'stu-005', fullName: 'Paul Ndongo', shortName: 'Paul N.', initials: 'PN', email: 'paul.ndongo@univ-dschang.cm',
  university: 'Université de Dschang', faculty: 'Faculté des Sciences', field: 'Physique', level: 'Licence 3', city: 'Dschang',
  bio: 'Physique fondamentale et Python scientifique. Toujours partant pour une session au tableau.',
  rating: 4.6, reviewsCount: 19, joinedAt: '2025-12-01', availability: 'Absent', slots: ['Week-end', 'Soir'], learningMode: 'Les deux',
  offers: [
    skill('p-1', 'Physique — Mécanique', 'physique', 'Avancé'),
    skill('p-3', 'Python scientifique', 'python', 'Intermédiaire', { experience: '2 ans', validation: 'evaluated' }),
  ],
  wants: [skill('p-2', 'Développement Web', 'web', 'Débutant')],
});

export const grace = peer({
  id: 'stu-006', fullName: 'Grâce Eyenga', shortName: 'Grâce E.', initials: 'GE', email: 'grace.eyenga@univ-douala.cm',
  university: 'Université de Douala', faculty: 'Faculté des Sciences Économiques et de Gestion', field: 'Finance & Comptabilité', level: 'Master 1', city: 'Douala',
  bio: 'Je partage mes fiches de comptabilité générale et d’analyse financière.',
  rating: 4.8, reviewsCount: 23, joinedAt: '2025-10-17', slots: ['Soir'], learningMode: 'Présentiel',
  offers: [skill('g-1', 'Comptabilité générale', 'compta', 'Avancé', { experience: '2 ans', availability: 'Soir', mode: 'Présentiel', validation: 'certified' })],
  wants: [skill('g-2', 'Python pour la finance', 'python', 'Débutant')],
});

export const peers = [marie, yann, aicha, paul, grace];
