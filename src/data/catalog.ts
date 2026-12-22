import type { Skill, SkillLevel, SubjectIcon } from '@/types/skillswap';

export const TOPICS: { id: string; label: string; icon: SubjectIcon }[] = [
  { id: 'web', label: 'Développement web', icon: 'code' },
  { id: 'python', label: 'Python', icon: 'code' },
  { id: 'java', label: 'Java', icon: 'code' },
  { id: 'algo', label: 'Algorithmique', icon: 'code' },
  { id: 'sql', label: 'Bases de données', icon: 'database' },
  { id: 'reseaux', label: 'Réseaux', icon: 'network' },
  { id: 'maths', label: 'Mathématiques', icon: 'math' },
  { id: 'stats', label: 'Probabilités et statistiques', icon: 'math' },
  { id: 'physique', label: 'Physique', icon: 'physics' },
  { id: 'anglais', label: 'Anglais', icon: 'language' },
  { id: 'redaction', label: 'Rédaction', icon: 'language' },
  { id: 'compta', label: 'Comptabilité', icon: 'finance' },
  { id: 'excel', label: 'Excel', icon: 'finance' },
  { id: 'design', label: 'Graphisme et design', icon: 'design' },
  { id: 'marketing', label: 'Marketing digital', icon: 'design' },
];

export const topicLabel = (id: string): string => TOPICS.find((t) => t.id === id)?.label ?? id;

export const SLOTS = ['Matin', 'Après-midi', 'Soir', 'Week-end'] as const;

export const skill = (id: string, name: string, topic: string, level: SkillLevel, extra: Partial<Skill> = {}): Skill => ({
  id,
  name,
  topic,
  level,
  icon: TOPICS.find((t) => t.id === topic)?.icon ?? 'code',
  experience: '1 an',
  availability: 'Week-end',
  mode: 'Les deux',
  rate: 60,
  validation: 'declared',
  ...extra,
});

export const subjectsList = [
  'Informatique',
  'Mathématiques',
  'Langues',
  'Design',
  'Finance',
  'Physique',
] as const;
