import type { AppState } from '@/context/reducer';
import { COINS_PER_HOUR } from '@/domain/wallet';
import type { Student, TutoringOffer } from '@/types/skillswap';

type Shared = 'courses' | 'topics' | 'institutions' | 'leaderboard' | 'weights' | 'disabledBadges';

/** Données communes à tous les comptes. */
export interface Catalog extends Pick<AppState, Shared | 'resources'> {
  students: Student[];
  listings: (Omit<TutoringOffer, 'student' | 'institution' | 'availabilityLabel' | 'rate'> & { userId: string })[];
}

/** Données propres au compte connecté. `resources` : les siennes, quel que soit leur statut, et celles payées puis retirées. */
export type Personal = Omit<AppState, Shared | 'peers' | 'listings'>;

const joinListings = ({ listings, students }: Catalog): TutoringOffer[] => {
  const byId = new Map(students.map((s) => [s.id, s]));
  return listings.flatMap(({ userId, ...l }) => {
    const student = byId.get(userId);
    return student ? [{ ...l, student, institution: student.university, availabilityLabel: student.slots.join(', '), rate: COINS_PER_HOUR }] : [];
  });
};

// Tant que le catalogue n'a pas changé, les mêmes listes sont rendues : le matching n'est pas recalculé pour rien.
const views = new WeakMap<Catalog, { userId: string; peers: Student[]; listings: TutoringOffer[] }>();

const viewOf = (catalog: Catalog, userId: string) => {
  const known = views.get(catalog);
  if (known?.userId === userId) return known;
  const view = { userId, peers: catalog.students.filter((s) => s.id !== userId), listings: joinListings(catalog) };
  views.set(catalog, view);
  return view;
};

export const mergeState = (personal: Personal, catalog: Catalog): AppState => {
  const { peers, listings } = viewOf(catalog, personal.userId);
  const { courses, topics, institutions, leaderboard, weights, disabledBadges } = catalog;
  const own = new Set(personal.resources.map((r) => r.id));
  return {
    ...personal, courses, topics, institutions, leaderboard, weights, disabledBadges, peers, listings,
    resources: [...personal.resources, ...catalog.resources.filter((r) => !own.has(r.id))],
  };
};
