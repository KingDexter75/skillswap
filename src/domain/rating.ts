import type { RatingCriterion, Review } from '@/types/skillswap';

export const RATING_CRITERIA: { id: RatingCriterion; label: string }[] = [
  { id: 'teaching', label: "Qualité de l'enseignement" },
  { id: 'punctuality', label: 'Ponctualité' },
  { id: 'clarity', label: 'Clarté des explications' },
  { id: 'commitment', label: 'Respect des engagements' },
  { id: 'mastery', label: 'Maîtrise de la compétence' },
];

const mean = (values: number[]): number => (values.length ? values.reduce((s, v) => s + v, 0) / values.length : 0);
const round1 = (v: number): number => Math.round(v * 10) / 10;

export const reviewScore = (r: Pick<Review, 'criteria'>): number => round1(mean(Object.values(r.criteria)));

export const averageByCriterion = (reviews: Review[]): Record<RatingCriterion, number> =>
  Object.fromEntries(RATING_CRITERIA.map(({ id }) => [id, round1(mean(reviews.map((r) => r.criteria[id])))])) as Record<RatingCriterion, number>;

export const overallRating = (reviews: Pick<Review, 'criteria'>[]): number => round1(mean(reviews.map((r) => mean(Object.values(r.criteria)))));

export const isCompleteRating = (c: Partial<Record<RatingCriterion, number>>): c is Record<RatingCriterion, number> =>
  RATING_CRITERIA.every(({ id }) => Number.isInteger(c[id]) && c[id]! >= 1 && c[id]! <= 5);
