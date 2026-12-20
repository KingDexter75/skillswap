import { parseIsoDate } from '@/lib/format';

export const SLOT_START: Record<string, string> = { Matin: '09:00', 'Après-midi': '14:00', Soir: '18:00', 'Week-end': '10:00' };

export const isWeekend = (iso: string): boolean => [0, 6].includes(parseIsoDate(iso).getDay());

export const validateBooking = (slot: string, date: string, today: string): string | null => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return 'Choisissez une date.';
  if (date <= today) return 'La date doit être postérieure à aujourd’hui.';
  if (!(slot in SLOT_START)) return 'Choisissez un créneau proposé par le formateur.';
  if (slot === 'Week-end' && !isWeekend(date)) return 'Le créneau Week-end impose un samedi ou un dimanche.';
  if (slot !== 'Week-end' && isWeekend(date)) return 'Ce créneau est proposé en semaine uniquement.';
  return null;
};

export const endTime = (start: string, hours: number): string => {
  const [h, m] = start.split(':').map(Number);
  const total = (h ?? 0) * 60 + (m ?? 0) + Math.round(hours * 60);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};
