import type { Student } from '@/types/skillswap';

type PeerBase = Omit<Student, 'schedule' | 'reviews' | 'badges' | 'verified' | 'availability'> & Partial<Pick<Student, 'verified' | 'availability'>>;

const peer = (p: PeerBase): Student => ({ verified: true, availability: 'Disponible', schedule: [], reviews: [], badges: [], ...p });

export const marie = peer({
  id: 'stu-002', fullName: 'Marie Tchamba', shortName: 'Marie T.', initials: 'MT', email: 'marie.tchamba@univ-yaounde1.cm',
  university: 'Université de Yaoundé I', field: 'Mathématiques', level: 'Licence 3', city: 'Yaoundé',
  bio: 'Étudiante en mathématiques, j’adore rendre l’analyse et l’algèbre accessibles.',
  rating: 4.9, reviewsCount: 41, joinedAt: '2025-10-02', slots: ['Soir', 'Week-end'], learningMode: 'En ligne',
  offers: [
    { id: 'm-1', name: 'Mathématiques appliquées', topic: 'maths', level: 'Avancé', icon: 'math' },
    { id: 'm-2', name: 'Statistiques', topic: 'stats', level: 'Avancé', icon: 'math' },
  ],
  wants: [{ id: 'm-3', name: 'Développement Web', topic: 'web', level: 'Débutant', icon: 'code' }],
});

export const yann = peer({
  id: 'stu-003', fullName: 'Yann Kamga', shortName: 'Yann K.', initials: 'YK', email: 'yann.kamga@univ-douala.cm',
  university: 'Université de Douala', field: 'Langues étrangères appliquées', level: 'Master 2', city: 'Douala',
  bio: 'Bilingue français-anglais, j’accompagne les étudiants en anglais académique et technique.',
  rating: 4.7, reviewsCount: 28, joinedAt: '2025-11-20', availability: 'Occupé', slots: ['Week-end'], learningMode: 'Présentiel',
  offers: [
    { id: 'y-1', name: 'Anglais technique', topic: 'anglais', level: 'Avancé', icon: 'language' },
    { id: 'y-2', name: 'Rédaction académique', topic: 'redaction', level: 'Intermédiaire', icon: 'language' },
  ],
  wants: [{ id: 'y-3', name: 'Bases de données SQL', topic: 'sql', level: 'Débutant', icon: 'database' }],
});

export const aicha = peer({
  id: 'stu-004', fullName: 'Aïcha Bello', shortName: 'Aïcha B.', initials: 'AB', email: 'aicha.bello@univ-ngaoundere.cm',
  university: 'Université de Ngaoundéré', field: 'Design graphique', level: 'Licence 2', city: 'Ngaoundéré',
  bio: 'Designer junior, passionnée par Figma et les interfaces accessibles.', verified: false,
  rating: 4.5, reviewsCount: 12, joinedAt: '2026-01-08', slots: ['Après-midi'], learningMode: 'En ligne',
  offers: [{ id: 'a-1', name: 'Design UI / UX', topic: 'design', level: 'Intermédiaire', icon: 'design' }],
  wants: [{ id: 'a-2', name: 'Algorithmique', topic: 'algo', level: 'Débutant', icon: 'code' }],
});

export const paul = peer({
  id: 'stu-005', fullName: 'Paul Ndongo', shortName: 'Paul N.', initials: 'PN', email: 'paul.ndongo@univ-dschang.cm',
  university: 'Université de Dschang', field: 'Physique', level: 'Licence 3', city: 'Dschang',
  bio: 'Physique fondamentale et Python scientifique. Toujours partant pour une session au tableau.',
  rating: 4.6, reviewsCount: 19, joinedAt: '2025-12-01', availability: 'Absent', slots: ['Week-end', 'Soir'], learningMode: 'Les deux',
  offers: [
    { id: 'p-1', name: 'Physique — Mécanique', topic: 'physique', level: 'Avancé', icon: 'physics' },
    { id: 'p-3', name: 'Python scientifique', topic: 'python', level: 'Intermédiaire', icon: 'code' },
  ],
  wants: [{ id: 'p-2', name: 'Développement Web', topic: 'web', level: 'Débutant', icon: 'code' }],
});

export const grace = peer({
  id: 'stu-006', fullName: 'Grâce Eyenga', shortName: 'Grâce E.', initials: 'GE', email: 'grace.eyenga@univ-douala.cm',
  university: 'Université de Douala', field: 'Finance & Comptabilité', level: 'Master 1', city: 'Douala',
  bio: 'Je partage mes fiches de comptabilité générale et d’analyse financière.',
  rating: 4.8, reviewsCount: 23, joinedAt: '2025-10-17', slots: ['Soir'], learningMode: 'Présentiel',
  offers: [{ id: 'g-1', name: 'Comptabilité générale', topic: 'compta', level: 'Avancé', icon: 'finance' }],
  wants: [{ id: 'g-2', name: 'Python pour la finance', topic: 'python', level: 'Débutant', icon: 'code' }],
});

export const peers = [marie, yann, aicha, paul, grace];
