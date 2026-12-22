import type { SessionStatus } from '@/types/skillswap';
import { STATUS_LABEL } from '@/domain/sessionFlow';

const MONTHS_SHORT = ['Janv.', 'Févr.', 'Mars', 'Avr.', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.'] as const;

// new Date('yyyy-mm-dd') est interprété en UTC et peut décaler le jour selon le fuseau.
export const parseIsoDate = (iso: string): Date => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
};

// Le format suédois est celui d'une date ISO, dans le fuseau de l'utilisateur.
export const todayIso = (): string => new Date().toLocaleDateString('sv-SE');

export const addDays = (iso: string, days: number): string => {
  const date = parseIsoDate(iso);
  date.setDate(date.getDate() + days);
  return date.toLocaleDateString('sv-SE');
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

const STATUS_TONE: Record<SessionStatus, string> = {
  pending: 'bg-amber-100 text-amber-700',
  accepted: 'bg-sky-100 text-sky-700',
  declined: 'bg-slate-100 text-slate-600',
  confirmed: 'bg-brand-100 text-brand-700',
  ongoing: 'bg-emerald-100 text-emerald-700',
  completed: 'bg-slate-100 text-slate-600',
  cancelled: 'bg-red-100 text-red-700',
  disputed: 'bg-orange-100 text-orange-700',
};

export const statusBadge = (status: SessionStatus) => ({ label: STATUS_LABEL[status], tone: STATUS_TONE[status] });

export const coins = (amount: number): string => `${integerFr(amount)} SkillCoins`;

export const durationLabel = (seconds: number): string => {
  const s = Math.round(seconds);
  if (s < 60) return `${s} s`;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min${s % 60 ? ` ${String(s % 60).padStart(2, '0')} s` : ''}`;
};
