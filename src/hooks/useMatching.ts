import { useMemo } from 'react';
import type { SessionItem, Student } from '@/types/skillswap';
import { reviewScore } from '@/domain/rating';
import { currentStudent, peers } from '@/data/mockData';
import { criterionScores, findCycles, matchScore, toMatchProfile, type MatchProfile } from '@/domain/matching';
import { useAppData } from '@/context/AppData';

export interface CycleStep {
  learner: Student;
  teacher: Student;
  topic: string;
}

// Les évaluations données après une séance s'ajoutent à la note historique du partenaire.
const reputation = (p: Student, sessions: SessionItem[]): number => {
  const given = sessions.filter((s) => s.partnerId === p.id && s.myRating).map((s) => reviewScore({ criteria: s.myRating! }));
  return (p.rating * p.reviewsCount + given.reduce((a, b) => a + b, 0)) / (p.reviewsCount + given.length);
};

export const useMatching = () => {
  const { offers, wants, weights, profile, sessions, topics } = useAppData();
  return useMemo(() => {
    const topicLabel = (id: string) => topics.find((t) => t.id === id)?.label ?? id;
    const me = toMatchProfile({ ...currentStudent, ...profile }, offers, wants);
    const profiles = new Map<string, MatchProfile>([[me.id, me], ...peers.map((p) => [p.id, toMatchProfile({ ...p, rating: reputation(p, sessions) })] as const)]);
    const students = new Map<string, Student>([[me.id, currentStudent], ...peers.map((p) => [p.id, p] as const)]);
    const matches = peers
      .map((student) => {
        const other = profiles.get(student.id)!;
        return { student, score: matchScore(me, other, weights), details: criterionScores(me, other) };
      })
      .sort((a, b) => b.score - a.score);
    const cycles: CycleStep[][] = findCycles([...profiles.values()], me.id).map((ids) =>
      ids.map((id, i) => {
        const teacherId = ids[(i + 1) % ids.length]!;
        const topic = profiles.get(teacherId)!.teaches.find((t) => profiles.get(id)!.learns.includes(t.topic))!.topic;
        return { learner: students.get(id)!, teacher: students.get(teacherId)!, topic: topicLabel(topic) };
      }),
    );
    const byId = new Map(matches.map((m) => [m.student.id, m]));
    return { matches, cycles, matchOf: (id: string) => byId.get(id), weights };
  }, [offers, wants, weights, profile, sessions, topics]);
};
