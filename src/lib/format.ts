import type { SessionStatus } from '@/types/skillswap';

const MONTHS_SHORT = ['Janv.', 'Févr.', 'Mars', 'Avr.', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.'] as const;

// new Date('yyyy-mm-dd') est interprété en UTC et peut décaler le jour selon le fuseau.
export const parseIsoDate = (iso: string): Date => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
};

export const dateBadge = (iso: string): { day: string; month: string } => {
  const date = parseIsoDate(iso);
  return { day: String(date.getDate()).padStart(2, '0'), month: MONTHS_SHORT[date.getMonth()] ?? '' };
};

export const longDate = (iso: string): string =>
  parseIsoDate(iso).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export const shortDate = (iso: string): string =>
  parseIsoDate(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

export const decimalFr = (value: number, digits = 1): string =>
  value.toLocaleString('fr-FR', { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const integerFr = (value: number): string => value.toLocaleString('fr-FR');

export const relativeTime = (minutesAgo: number): string => {
  if (minutesAgo < 1) return "à l'instant";
  if (minutesAgo < 60) return `il y a ${minutesAgo} min`;
  const hours = Math.floor(minutesAgo / 60);
  return hours < 24 ? `il y a ${hours} h` : `il y a ${Math.floor(hours / 24)} j`;
};

export const cx = (...classes: Array<string | false | null | undefined>): string => classes.filter(Boolean).join(' ');

export const SESSION_STATUS: Record<SessionStatus, { label: string; tone: string }> = {
  upcoming: { label: 'À venir', tone: 'bg-brand-100 text-brand-700' },
  ongoing: { label: 'En cours', tone: 'bg-emerald-100 text-emerald-700' },
  completed: { label: 'Terminée', tone: 'bg-slate-100 text-slate-600' },
  cancelled: { label: 'Annulée', tone: 'bg-red-100 text-red-700' },
};
