import type { Institution, ValidationRequest } from '@/types/admin';
import type { AdminStats, AdminUserRow, ReportItem } from '@/types/skillswap';

export const adminStats: AdminStats = {
  studentsCount: 2847,
  studentsTrend: 12.4,
  sessionsDone: 1563,
  sessionsTrend: 8.1,
  coinsExchanged: 257400,
  coinsTrend: 15.3,
  globalRating: 4.7,
  ratingTrend: 0.2,
  monthly: [
    { month: 'Juil.', sessions: 142, hours: 257 },
    { month: 'Août', sessions: 118, hours: 208 },
    { month: 'Sept.', sessions: 236, hours: 443 },
    { month: 'Oct.', sessions: 312, hours: 592 },
    { month: 'Nov.', sessions: 389, hours: 731 },
    { month: 'Déc.', sessions: 366, hours: 694 },
  ],
  activities: [
    { id: 'ac-1', type: 'signup', message: 'Nouvelle inscription', actor: 'Brice Fotso — Université de Buea', minutesAgo: 4 },
    { id: 'ac-2', type: 'session', message: 'Session terminée : Hooks React avancés', actor: 'Dexter D. & Marie T.', minutesAgo: 18 },
    { id: 'ac-3', type: 'resource', message: 'Ressource déposée : Fiches Analyse L2', actor: 'Marie T.', minutesAgo: 52 },
    { id: 'ac-4', type: 'report', message: 'Signalement : contenu inapproprié', actor: 'Ressource #rs-212', minutesAgo: 95 },
    { id: 'ac-5', type: 'review', message: 'Nouvel avis 5 étoiles', actor: 'Yann K. → Dexter D.', minutesAgo: 140 },
    { id: 'ac-6', type: 'signup', message: 'Nouvelle inscription', actor: 'Sandrine Mbarga — Université de Douala', minutesAgo: 260 },
  ],
};

export const adminUsers: AdminUserRow[] = [
  { id: 'u-1', name: 'Dexter Dakleu', initials: 'DD', email: 'dexter.dakleu@univ-douala.cm', university: 'Université de Douala', status: 'Actif', sessions: 34, joinedAt: '2025-09-14' },
  { id: 'u-2', name: 'Marie Tchamba', initials: 'MT', email: 'marie.tchamba@univ-yaounde1.cm', university: 'Université de Yaoundé I', status: 'Actif', sessions: 41, joinedAt: '2025-10-02' },
  { id: 'u-3', name: 'Yann Kamga', initials: 'YK', email: 'yann.kamga@univ-douala.cm', university: 'Université de Douala', status: 'Actif', sessions: 28, joinedAt: '2025-11-20' },
  { id: 'u-4', name: 'Aïcha Bello', initials: 'AB', email: 'aicha.bello@univ-ngaoundere.cm', university: 'Université de Ngaoundéré', status: 'En attente', sessions: 12, joinedAt: '2026-01-08' },
  { id: 'u-5', name: 'Paul Ndongo', initials: 'PN', email: 'paul.ndongo@univ-dschang.cm', university: 'Université de Dschang', status: 'Actif', sessions: 19, joinedAt: '2025-12-01' },
  { id: 'u-6', name: 'Kevin Essomba', initials: 'KE', email: 'kevin.essomba@univ-buea.cm', university: 'Université de Buea', status: 'Suspendu', sessions: 3, joinedAt: '2026-06-11' },
];

export const adminReports: ReportItem[] = [
  { id: 'rp-1', reason: 'Contenu inapproprié dans une ressource', target: 'Ressource #rs-212', reporter: 'Marie T.', minutesAgo: 95, severity: 'Élevée' },
  { id: 'rp-2', reason: 'Absence non justifiée à une session', target: 'Kevin E.', reporter: 'Paul N.', minutesAgo: 600, severity: 'Moyenne' },
  { id: 'rp-3', reason: 'Fichier corrompu', target: 'Ressource #rs-187', reporter: 'Aïcha B.', minutesAgo: 2100, severity: 'Faible' },
];

export const institutions: Institution[] = [
  { id: 'in-1', name: 'Université de Douala', domain: 'univ-douala.cm', city: 'Douala', status: 'Vérifié' },
  { id: 'in-2', name: 'Université de Yaoundé I', domain: 'univ-yaounde1.cm', city: 'Yaoundé', status: 'Vérifié' },
  { id: 'in-3', name: 'Université de Ngaoundéré', domain: 'univ-ngaoundere.cm', city: 'Ngaoundéré', status: 'Vérifié' },
  { id: 'in-4', name: 'Université de Dschang', domain: 'univ-dschang.cm', city: 'Dschang', status: 'Vérifié' },
  { id: 'in-5', name: 'Université de Buea', domain: 'univ-buea.cm', city: 'Buea', status: 'Vérifié' },
  { id: 'in-6', name: 'Université de Bamenda', domain: 'univ-bamenda.cm', city: 'Bamenda', status: 'En attente' },
  { id: 'in-7', name: 'Université de Maroua', domain: 'univ-maroua.cm', city: 'Maroua', status: 'En attente' },
];

export const peerValidations: ValidationRequest[] = [
  { id: 'val-1', student: 'Paul N.', skill: 'Python scientifique', topic: 'python', proof: 'Test réussi (4/4) et projet de simulation publié' },
  { id: 'val-2', student: 'Yann K.', skill: 'Anglais technique', topic: 'anglais', proof: 'Test réussi (4/4) et certificat TOEIC 945' },
];

export const leaderboardSeed = [
  { id: 'stu-002', name: 'Marie T.', initials: 'MT', hoursTaught: 46, sessions: 41, rating: 4.9 },
  { id: 'stu-003', name: 'Yann K.', initials: 'YK', hoursTaught: 31, sessions: 28, rating: 4.7 },
  { id: 'stu-006', name: 'Grâce E.', initials: 'GE', hoursTaught: 24, sessions: 23, rating: 4.8 },
  { id: 'stu-005', name: 'Paul N.', initials: 'PN', hoursTaught: 17, sessions: 19, rating: 4.6 },
  { id: 'stu-004', name: 'Aïcha B.', initials: 'AB', hoursTaught: 9, sessions: 12, rating: 4.5 },
];
