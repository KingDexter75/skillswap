import type { SessionStatus } from '@/types/skillswap';

export const STATUS_LABEL: Record<SessionStatus, string> = {
  pending: 'En attente',
  accepted: 'Acceptée',
  declined: 'Refusée',
  confirmed: 'Confirmée',
  ongoing: 'En cours',
  completed: 'Terminée',
  cancelled: 'Annulée',
  disputed: 'Contestée',
};

const TRANSITIONS: Record<SessionStatus, SessionStatus[]> = {
  pending: ['accepted', 'declined', 'cancelled'],
  accepted: ['confirmed', 'cancelled'],
  confirmed: ['ongoing', 'cancelled'],
  ongoing: ['completed'],
  completed: ['disputed'],
  disputed: ['completed', 'cancelled'],
  declined: [],
  cancelled: [],
};

export const canTransition = (from: SessionStatus, to: SessionStatus): boolean => TRANSITIONS[from].includes(to);

export const nextStatuses = (from: SessionStatus): SessionStatus[] => TRANSITIONS[from];

export const STATUS_GROUPS = {
  upcoming: ['pending', 'accepted', 'confirmed'],
  ongoing: ['ongoing'],
  completed: ['completed', 'disputed'],
  cancelled: ['cancelled', 'declined'],
} satisfies Record<string, SessionStatus[]>;

export type StatusGroup = keyof typeof STATUS_GROUPS;

export const inGroup = (status: SessionStatus, group: StatusGroup): boolean => (STATUS_GROUPS[group] as SessionStatus[]).includes(status);
