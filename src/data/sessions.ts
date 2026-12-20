import type { SessionItem, Student } from '@/types/skillswap';
import { ME } from './student';
import { aicha, grace, marie, paul, yann } from './peers';

type SessionSeed = Omit<SessionItem, 'partnerId' | 'partnerName' | 'partnerInitials' | 'tutorId' | 'learnerId' | 'validatedBy' | 'requestedBy'> & {
  partner: Student;
  asTutor: boolean;
};

const session = ({ partner, asTutor, ...s }: SessionSeed): SessionItem => ({
  ...s,
  partnerId: partner.id,
  partnerName: partner.shortName,
  partnerInitials: partner.initials,
  tutorId: asTutor ? ME : partner.id,
  learnerId: asTutor ? partner.id : ME,
  requestedBy: asTutor ? partner.id : ME,
  validatedBy: { tutor: s.status === 'completed', learner: s.status === 'completed' },
});

const LIB = 'Présentiel (Bibliothèque)';

export const sessions: SessionItem[] = [
  session({ id: 'se-1', subject: 'Développement Web', topic: 'Hooks React avancés', icon: 'code', partner: marie, asTutor: true, date: '2026-12-25', startTime: '10:00', endTime: '11:30', mode: 'Distanciel', location: 'meet.skillswap.cm/react-hooks', hours: 1.5, status: 'confirmed', notes: 'Préparer un exemple avec useReducer et useContext.' }),
  session({ id: 'se-2', subject: 'Mathématiques appliquées', topic: 'Équations différentielles', icon: 'math', partner: marie, asTutor: false, date: '2026-12-27', startTime: '15:00', endTime: '16:00', mode: 'Présentiel', location: LIB, hours: 1, status: 'confirmed' }),
  session({ id: 'se-3', subject: 'Anglais technique', topic: 'Rédiger un rapport de stage', icon: 'language', partner: yann, asTutor: false, date: '2026-12-29', startTime: '18:00', endTime: '19:00', mode: 'Distanciel', location: 'meet.skillswap.cm/english-report', hours: 1, status: 'accepted' }),
  session({ id: 'se-4', subject: 'Bases de données SQL', topic: 'Jointures et sous-requêtes', icon: 'database', partner: yann, asTutor: true, date: '2027-01-03', startTime: '09:00', endTime: '11:00', mode: 'Présentiel', location: LIB, hours: 2, status: 'pending' }),
  session({ id: 'se-5', subject: 'Algorithmique', topic: 'Tris et complexité', icon: 'code', partner: aicha, asTutor: true, date: '2027-01-06', startTime: '14:00', endTime: '15:00', mode: 'Distanciel', location: 'meet.skillswap.cm/algo-tris', hours: 1, status: 'confirmed' }),
  session({ id: 'se-6', subject: 'Design UI / UX', topic: 'Wireframes sur Figma', icon: 'design', partner: aicha, asTutor: false, date: '2026-12-20', startTime: '16:00', endTime: '17:30', mode: 'Distanciel', location: 'meet.skillswap.cm/figma', hours: 1.5, status: 'ongoing' }),
  session({ id: 'se-7', subject: 'Réseaux informatiques', topic: 'Modèle OSI et TCP/IP', icon: 'network', partner: paul, asTutor: true, date: '2026-12-15', startTime: '10:00', endTime: '12:00', mode: 'Présentiel', location: 'Présentiel (Salle B12)', hours: 2, status: 'completed' }),
  session({ id: 'se-8', subject: 'Développement Web', topic: 'Introduction à TypeScript', icon: 'code', partner: grace, asTutor: true, date: '2026-12-10', startTime: '17:00', endTime: '18:00', mode: 'Distanciel', location: 'meet.skillswap.cm/ts-intro', hours: 1, status: 'completed' }),
  session({ id: 'se-9', subject: 'Anglais technique', topic: 'Vocabulaire IT', icon: 'language', partner: yann, asTutor: false, date: '2026-12-05', startTime: '18:00', endTime: '19:00', mode: 'Distanciel', location: 'meet.skillswap.cm/vocab-it', hours: 1, status: 'completed' }),
  session({ id: 'se-10', subject: 'Physique — Mécanique', topic: 'Dynamique du point', icon: 'physics', partner: paul, asTutor: false, date: '2026-12-08', startTime: '13:00', endTime: '14:00', mode: 'Présentiel', location: LIB, hours: 1, status: 'cancelled', notes: 'Annulée par le tuteur (indisponibilité).' }),
  session({ id: 'se-11', subject: 'Développement Web', topic: 'Bases de HTML et CSS', icon: 'code', partner: marie, asTutor: true, date: '2026-11-28', startTime: '14:00', endTime: '16:00', mode: 'Distanciel', location: 'meet.skillswap.cm/html-css', hours: 2, status: 'completed' }),
  session({ id: 'se-12', subject: 'Algorithmique', topic: 'Récursivité', icon: 'code', partner: aicha, asTutor: true, date: '2026-11-14', startTime: '14:00', endTime: '16:00', mode: 'Distanciel', location: 'meet.skillswap.cm/recursivite', hours: 2, status: 'completed' }),
  session({ id: 'se-13', subject: 'Bases de données SQL', topic: 'Modélisation Merise', icon: 'database', partner: yann, asTutor: true, date: '2026-10-30', startTime: '09:00', endTime: '11:00', mode: 'Présentiel', location: LIB, hours: 2, status: 'completed' }),
  session({ id: 'se-15', subject: 'Comptabilité générale', topic: 'Bilan et compte de résultat', icon: 'finance', partner: grace, asTutor: false, date: '2026-12-17', startTime: '18:00', endTime: '19:00', mode: 'Présentiel', location: LIB, hours: 1, status: 'disputed', notes: 'Contestée : la séance a duré 20 minutes au lieu d’une heure.' }),
  session({ id: 'se-14', subject: 'Mathématiques appliquées', topic: 'Suites et séries', icon: 'math', partner: marie, asTutor: false, date: '2026-10-21', startTime: '18:00', endTime: '19:00', mode: 'Distanciel', location: 'meet.skillswap.cm/suites', hours: 1, status: 'completed' }),
];
