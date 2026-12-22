import { useMemo } from 'react';
import type { Student } from '@/types/skillswap';
import { ME } from '@/lib/me';
import { criterionScores, findCycles, matchScore, toMatchProfile, type MatchProfile } from '@/domain/matching';
import { useAppData } from '@/context/AppData';

export interface CycleStep {
  learner: Student;
  teacher: Student;
  topic: string;
}

export const useMatching = () => {
  const { offers, wants, weights, profile, topics, peers } = useAppData();
  return useMemo(() => {
    const topicLabel = (id: string) => topics.find((t) => t.id === id)?.label ?? id;
    const self: Student = { ...profile, id: ME, verified: true, rating: 0, reviewsCount: 0, availability: 'Disponible', learningMode: 'Les deux', offers, wants, reviews: [] };
    const me = toMatchProfile(self);
    const profiles = new Map<string, MatchProfile>([[me.id, me], ...peers.map((p) => [p.id, toMatchProfile(p)] as const)]);
    const students = new Map<string, Student>([[me.id, self], ...peers.map((p) => [p.id, p] as const)]);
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
  }, [offers, wants, weights, profile, topics, peers]);
};
