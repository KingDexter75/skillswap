import type { AdminStats, AdminUserRow, ReportItem } from '@/types/skillswap';

export const adminStats: AdminStats = {
  studentsCount: 2847,
  studentsTrend: 12.4,
  sessionsDone: 1563,
  sessionsTrend: 8.1,
  creditsExchanged: 4290,
  creditsTrend: 15.3,
  globalRating: 4.7,
  ratingTrend: 0.2,
  monthly: [
    { month: 'Juil.', sessions: 142, credits: 198 },
    { month: 'Août', sessions: 118, credits: 160 },
    { month: 'Sept.', sessions: 236, credits: 341 },
    { month: 'Oct.', sessions: 312, credits: 455 },
    { month: 'Nov.', sessions: 389, credits: 562 },
    { month: 'Déc.', sessions: 366, credits: 534 },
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
