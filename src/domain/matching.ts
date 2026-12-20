import type { Skill, SkillLevel, Student } from '@/types/skillswap';

export interface MatchProfile {
  id: string;
  teaches: { topic: string; level: SkillLevel }[];
  learns: string[];
  slots: string[];
  city: string;
  mode: 'En ligne' | 'Présentiel' | 'Les deux';
  rating: number;
}

export type Criterion = 'skills' | 'availability' | 'level' | 'proximity' | 'reputation' | 'mode';
export type Weights = Record<Criterion, number>;

export const CRITERIA: { id: Criterion; label: string }[] = [
  { id: 'skills', label: 'Correspondance des compétences' },
  { id: 'availability', label: 'Disponibilité' },
  { id: 'level', label: 'Niveau de compétence' },
  { id: 'proximity', label: 'Proximité géographique' },
  { id: 'reputation', label: 'Réputation' },
  { id: 'mode', label: "Mode d'apprentissage" },
];

export const DEFAULT_WEIGHTS: Weights = { skills: 40, availability: 20, level: 15, proximity: 10, reputation: 10, mode: 5 };

const LEVEL_VALUE: Record<SkillLevel, number> = { Débutant: 1 / 3, Intermédiaire: 2 / 3, Avancé: 1 };

export const weightsTotal = (w: Weights): number => Object.values(w).reduce((s, v) => s + v, 0);

export const validateWeights = (w: Weights): string | null => {
  if (Object.values(w).some((v) => !Number.isFinite(v) || v < 0)) return 'Chaque pondération doit être un nombre positif.';
  return weightsTotal(w) === 100 ? null : `Le total doit être de 100 % (actuellement ${weightsTotal(w)} %).`;
};

const teachesTo = (teacher: MatchProfile, learner: MatchProfile) => teacher.teaches.filter((t) => learner.learns.includes(t.topic));

/** Notes de 0 à 1 par critère, du point de vue de `me` qui cherche un partenaire. */
export const criterionScores = (me: MatchProfile, other: MatchProfile): Record<Criterion, number> => {
  const taught = teachesTo(other, me);
  const sharedSlots = other.slots.filter((s) => me.slots.includes(s)).length;
  const minSlots = Math.min(me.slots.length, other.slots.length);
  return {
    skills: ((taught.length > 0 ? 1 : 0) + (teachesTo(me, other).length > 0 ? 1 : 0)) / 2,
    availability: minSlots === 0 ? 0 : Math.min(1, sharedSlots / minSlots),
    level: Math.max(0, ...taught.map((t) => LEVEL_VALUE[t.level])),
    proximity: me.city === other.city ? 1 : 0,
    reputation: Math.min(1, Math.max(0, other.rating / 5)),
    mode: me.mode === other.mode || me.mode === 'Les deux' || other.mode === 'Les deux' ? 1 : 0,
  };
};

export const matchScore = (me: MatchProfile, other: MatchProfile, w: Weights = DEFAULT_WEIGHTS): number => {
  const scores = criterionScores(me, other);
  return Math.round(CRITERIA.reduce((sum, { id }) => sum + scores[id] * w[id], 0));
};

/** Cycles de 3 étudiants où chacun apprend du suivant : [a, b, c] signifie a apprend de b, b de c, c de a. */
export const findCycles = (profiles: MatchProfile[], requiredId?: string): string[][] => {
  const learnsFrom = (a: MatchProfile, b: MatchProfile) => a.id !== b.id && teachesTo(b, a).length > 0;
  const seen = new Set<string>();
  const cycles: string[][] = [];
  for (const a of profiles)
    for (const b of profiles)
      for (const c of profiles) {
        if (new Set([a.id, b.id, c.id]).size < 3 || !learnsFrom(a, b) || !learnsFrom(b, c) || !learnsFrom(c, a)) continue;
        const cycle = [a.id, b.id, c.id];
        const start = requiredId ? cycle.indexOf(requiredId) : cycle.indexOf([...cycle].sort()[0]!);
        if (start < 0) continue;
        const rotated = [...cycle.slice(start), ...cycle.slice(0, start)];
        if (!seen.has(rotated.join('>'))) {
          seen.add(rotated.join('>'));
          cycles.push(rotated);
        }
      }
  return cycles;
};

export const toMatchProfile = (s: Student, offers: Skill[] = s.offers, wants: Skill[] = s.wants): MatchProfile => ({
  id: s.id,
  teaches: offers.map((o) => ({ topic: o.topic, level: o.level })),
  learns: wants.map((w) => w.topic),
  slots: s.slots,
  city: s.city,
  mode: s.learningMode,
  rating: s.rating,
});
