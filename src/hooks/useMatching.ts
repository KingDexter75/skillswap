import { useMemo } from 'react';
import type { Student } from '@/types/skillswap';
import { currentStudent, peers, topicLabel } from '@/data/mockData';
import { criterionScores, findCycles, matchScore, toMatchProfile, type MatchProfile } from '@/domain/matching';
import { useAppData } from '@/context/AppData';

export interface CycleStep {
  learner: Student;
  teacher: Student;
  topic: string;
}

export const useMatching = () => {
  const { offers, wants, weights, profile } = useAppData();
  return useMemo(() => {
    const me = toMatchProfile({ ...currentStudent, ...profile }, offers, wants);
    const profiles = new Map<string, MatchProfile>([[me.id, me], ...peers.map((p) => [p.id, toMatchProfile(p)] as const)]);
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
  }, [offers, wants, weights, profile]);
};
