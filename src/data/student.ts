import type { Student, TimeCredit } from '@/types/skillswap';

export const currentStudent: Student = {
  id: 'stu-001',
  fullName: 'Dexter Dakleu',
  shortName: 'Dexter',
  initials: 'DD',
  email: 'dexter.dakleu@univ-douala.cm',
  university: 'Université de Douala',
  field: 'Génie Informatique',
  level: 'Master 1',
  city: 'Douala',
  bio: "Passionné par le développement web et l'algorithmique. J'aime transmettre ce que j'apprends et je cherche à progresser en mathématiques appliquées et en anglais technique.",
  verified: true,
  rating: 4.8,
  reviewsCount: 32,
  availability: 'Disponible',
  joinedAt: '2025-09-14',
  offers: [
    { id: 'sk-1', name: 'Développement Web (React, TypeScript)', level: 'Avancé', icon: 'code' },
    { id: 'sk-2', name: 'Algorithmique & Structures de données', level: 'Avancé', icon: 'code' },
    { id: 'sk-3', name: 'Bases de données SQL', level: 'Intermédiaire', icon: 'database' },
    { id: 'sk-4', name: 'Réseaux informatiques', level: 'Intermédiaire', icon: 'network' },
  ],
  wants: [
    { id: 'sk-5', name: 'Mathématiques appliquées', level: 'Intermédiaire', icon: 'math' },
    { id: 'sk-6', name: 'Anglais technique', level: 'Débutant', icon: 'language' },
    { id: 'sk-7', name: 'Design UI / UX', level: 'Débutant', icon: 'design' },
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
    {
      id: 'rv-1',
      author: 'Marie Tchamba',
      authorInitials: 'MT',
      rating: 5,
      comment: 'Explications très claires sur les hooks React. Dexter prend le temps de vérifier que tout est compris.',
      date: '2026-12-12',
      subject: 'React',
    },
    {
      id: 'rv-2',
      author: 'Yann Kamga',
      authorInitials: 'YK',
      rating: 5,
      comment: 'Super session sur les arbres binaires, avec des exercices concrets. Je recommande.',
      date: '2026-12-03',
      subject: 'Algorithmique',
    },
    {
      id: 'rv-3',
      author: 'Aïcha Bello',
      authorInitials: 'AB',
      rating: 4,
      comment: 'Bonne pédagogie, la session aurait pu être un peu plus longue pour les jointures SQL.',
      date: '2026-11-21',
      subject: 'SQL',
    },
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

export const timeCredit: TimeCredit = {
  balance: 12,
  earned: 27,
  spent: 15,
};

export const studentKpis = {
  credits: 12,
  skills: 18,
  rating: 4.8,
};
