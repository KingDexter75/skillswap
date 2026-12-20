import type { SessionItem, Skill } from '@/types/skillswap';

export const topTopics = (lists: Skill[][], limit = 5): { topic: string; count: number }[] => {
  const counts = new Map<string, number>();
  lists.forEach((skills) => new Set(skills.map((s) => s.topic)).forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1)));
  return [...counts].map(([topic, count]) => ({ topic, count })).sort((a, b) => b.count - a.count || a.topic.localeCompare(b.topic)).slice(0, limit);
};

// Taux de réussite : séances terminées parmi les séances arrivées à leur terme (terminées, annulées, refusées, contestées).
export const successRate = (sessions: SessionItem[]): number => {
  const closed = sessions.filter((s) => ['completed', 'cancelled', 'declined', 'disputed'].includes(s.status));
  return closed.length ? Math.round((100 * closed.filter((s) => s.status === 'completed').length) / closed.length) : 0;
};
