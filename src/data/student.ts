import type { Profile, Review, Student } from '@/types/skillswap';
import { skill } from './catalog';

const review = (id: string, author: string, authorInitials: string, [teaching, punctuality, clarity, commitment, mastery]: number[], comment: string, date: string, subject: string): Review => ({
  id, author, authorInitials, comment, date, subject,
  criteria: { teaching: teaching!, punctuality: punctuality!, clarity: clarity!, commitment: commitment!, mastery: mastery! },
});

export const currentStudent: Student = {
  id: 'stu-001',
  fullName: 'Dexter Dakleu',
  shortName: 'Dexter',
  initials: 'DD',
  email: 'dexter.dakleu@univ-douala.cm',
  university: 'Université de Douala',
  faculty: 'École Nationale Supérieure Polytechnique',
  field: 'Génie Informatique',
  level: 'Master 1',
  city: 'Douala',
  bio: "Passionné par le développement web et l'algorithmique. J'aime transmettre ce que j'apprends et je cherche à progresser en mathématiques appliquées et en anglais technique.",
  verified: true,
  rating: 4.8,
  reviewsCount: 32,
  availability: 'Disponible',
  slots: ['Après-midi', 'Soir', 'Week-end'],
  learningMode: 'Les deux',
  joinedAt: '2025-09-14',
  offers: [
    skill('sk-1', 'Développement Web (React, TypeScript)', 'web', 'Avancé', { experience: '3 ans', availability: 'Soir', validation: 'evaluated' }),
    skill('sk-2', 'Algorithmique & Structures de données', 'algo', 'Avancé', { experience: '2 ans', availability: 'Week-end', validation: 'certified' }),
    skill('sk-3', 'Bases de données SQL', 'sql', 'Intermédiaire', { experience: '1 an', availability: 'Après-midi' }),
    skill('sk-4', 'Réseaux informatiques', 'reseaux', 'Intermédiaire', { experience: '1 an', mode: 'Présentiel' }),
  ],
  wants: [
    skill('sk-5', 'Mathématiques appliquées', 'maths', 'Intermédiaire'),
    skill('sk-6', 'Anglais technique', 'anglais', 'Débutant'),
    skill('sk-7', 'Design UI / UX', 'design', 'Débutant'),
    skill('sk-8', 'Comptabilité de base', 'compta', 'Débutant'),
  ],
  schedule: [
    { day: 'Lundi', slots: ['18:00 – 20:00'] },
    { day: 'Mardi', slots: [] },
    { day: 'Mercredi', slots: ['14:00 – 16:00', '18:00 – 19:00'] },
    { day: 'Jeudi', slots: ['17:00 – 19:00'] },
    { day: 'Vendredi', slots: [] },
    { day: 'Samedi', slots: ['09:00 – 12:00', '15:00 – 17:00'] },
    { day: 'Dimanche', slots: [] },
  ],
  reviews: [
    review('rv-1', 'Marie Tchamba', 'MT', [5, 5, 5, 5, 5], 'Explications très claires sur les hooks React. Dexter prend le temps de vérifier que tout est compris.', '2026-12-12', 'React'),
    review('rv-2', 'Yann Kamga', 'YK', [5, 5, 4, 5, 5], 'Super session sur les arbres binaires, avec des exercices concrets. Je recommande.', '2026-12-03', 'Algorithmique'),
    review('rv-3', 'Aïcha Bello', 'AB', [4, 4, 5, 4, 5], 'Bonne pédagogie, la session aurait pu être un peu plus longue pour les jointures SQL.', '2026-11-21', 'SQL'),
  ],
  badges: [
    { id: 'b-1', label: 'Tuteur confirmé', description: '20 sessions données', icon: 'award', earned: true },
    { id: 'b-2', label: 'Série de 7 jours', description: 'Actif 7 jours consécutifs', icon: 'flame', earned: true },
    { id: 'b-3', label: 'Note d’excellence', description: 'Note moyenne ≥ 4,5', icon: 'star', earned: true },
    { id: 'b-4', label: 'Profil vérifié', description: 'Email universitaire validé', icon: 'shield', earned: true },
    { id: 'b-5', label: 'Contributeur', description: '10 ressources déposées', icon: 'book', earned: false },
    { id: 'b-6', label: 'Mentor communautaire', description: '50 étudiants aidés', icon: 'users', earned: false },
  ],
};

export const ME = currentStudent.id;

export const demoProfile: Profile = {
  fullName: currentStudent.fullName,
  shortName: currentStudent.shortName,
  initials: currentStudent.initials,
  email: currentStudent.email,
  university: currentStudent.university,
  faculty: currentStudent.faculty,
  field: currentStudent.field,
  level: currentStudent.level,
  city: currentStudent.city,
  bio: currentStudent.bio,
};
