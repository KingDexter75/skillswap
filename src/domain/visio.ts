import type { SessionItem } from '@/types/skillswap';

export type VisioPhase = 'closed' | 'before' | 'open' | 'over';
type Slot = Pick<SessionItem, 'date' | 'startTime' | 'hours' | 'mode' | 'status'>;

/** Reconnaît, à la fin d'un message, l'adresse d'une salle. */
export const VISIO_LINK = /#\/visio\/([a-z0-9-]+)$/;

export const visioLink = (sessionId: string): string => `#/visio/${sessionId}`;

export const visioWindow = ({ date, startTime, hours }: Slot): { start: number; end: number } => {
  // Les séances sont saisies à l'heure du Cameroun, quel que soit le fuseau de l'appareil.
  const start = Date.parse(`${date}T${startTime}:00+01:00`);
  return { start, end: start + hours * 3_600_000 };
};

export const visioPhase = (s: Slot, now: number): VisioPhase => {
  if (s.mode !== 'Distanciel' || !['accepted', 'confirmed', 'ongoing'].includes(s.status)) return 'closed';
  const { start, end } = visioWindow(s);
  if (now < start) return 'before';
  return now < end ? 'open' : 'over';
};
