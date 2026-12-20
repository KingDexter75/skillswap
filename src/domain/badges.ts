import type { Badge } from '@/types/skillswap';

export interface ActivityStats {
  sessionsDone: number;
  sessionsTaught: number;
  sessionsLearned: number;
  hoursTaught: number;
  certifiedTopics: string[];
  referrals: number;
  streakDays: number;
}

interface BadgeRule extends Omit<Badge, 'earned'> {
  value: (s: ActivityStats) => number;
  target: number;
}

export const BADGE_RULES: BadgeRule[] = [
  { id: 'first-step', label: 'Premier pas', description: 'Première séance terminée', icon: 'star', value: (s) => s.sessionsDone, target: 1 },
  { id: 'pedagogue', label: 'Excellent pédagogue', description: '10 séances enseignées', icon: 'award', value: (s) => s.sessionsTaught, target: 10 },
  { id: 'expert-python', label: 'Expert Python', description: 'Compétence Python certifiée', icon: 'shield', value: (s) => (s.certifiedTopics.includes('python') ? 1 : 0), target: 1 },
  { id: 'mentor-gold', label: "Mentor d'or", description: '50 heures enseignées', icon: 'award', value: (s) => s.hoursTaught, target: 50 },
  { id: 'active', label: 'Étudiant actif', description: '10 séances suivies', icon: 'book', value: (s) => s.sessionsLearned, target: 10 },
  { id: 'ambassador', label: 'Ambassadeur', description: '20 étudiants parrainés', icon: 'users', value: (s) => s.referrals, target: 20 },
  { id: 'streak', label: 'Série de 7 jours', description: "7 jours d'activité", icon: 'flame', value: (s) => s.streakDays, target: 7 },
];

export const computeBadges = (stats: ActivityStats, disabled: string[] = []) =>
  BADGE_RULES.filter((r) => !disabled.includes(r.id)).map(({ value, target, ...badge }) => {
    const current = Math.min(value(stats), target);
    return { ...badge, earned: current >= target, current, target };
  });
