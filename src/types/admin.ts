import type { SubjectIcon } from './skillswap';

export interface Institution {
  id: string;
  name: string;
  domain: string;
  city: string;
  status: 'Vérifié' | 'En attente' | 'Refusé';
}

export interface ValidationRequest {
  id: string;
  student: string;
  skill: string;
  topic: string;
  proof: string;
}

export interface Topic {
  id: string;
  label: string;
  icon: SubjectIcon;
}

export interface Goals {
  teachHours: number;
  learnHours: number;
}
