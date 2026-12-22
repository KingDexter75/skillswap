import { Flame, Medal, Trophy } from 'lucide-react';
import type { LeaderRow } from '@/domain/gamification';
import { ME } from '@/data/mockData';
import { useGamification } from '@/hooks/useGamification';
import { PageHeader } from '@/components/ui/PageHeader';
import { Avatar } from '@/components/ui/Avatar';
import { cx, decimalFr } from '@/lib/format';
import { GoalsCard } from './leaderboard/GoalsCard';
import { BadgesPanel } from './profile/ProfilePanels';

const Ranking = ({ title, rows, metric }: { title: string; rows: LeaderRow[]; metric: (r: LeaderRow) => string }) => (
  <section className="card-surface p-5" aria-label={title}>
    <h2 className="flex items-center gap-2 font-bold text-ink-900"><Trophy className="size-5 text-amber-500" aria-hidden="true" /> {title}</h2>
    <ol className="mt-4 space-y-2">
      {rows.map((r, i) => (
        <li key={r.id} className={cx('flex items-center gap-3 rounded-xl p-2', r.id === ME ? 'bg-brand-50' : i < 3 && 'bg-amber-50/50')}>
          <span className={cx('grid size-7 place-items-center rounded-full text-xs font-bold', i < 3 ? 'bg-amber-400 text-ink-900' : 'bg-base-200 text-slate-600')}>{i + 1}</span>
          <Avatar initials={r.initials} size="sm" />
          <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink-900">{r.name}</span>
          <span className="text-sm font-bold text-ink-900">{metric(r)}</span>
        </li>
      ))}
    </ol>
  </section>
);

export const LeaderboardPage = () => {
  const { challenges, tutors, active, goals, goalProgress } = useGamification();
  return (
    <>
      <PageHeader title="Classements et défis" subtitle="Progressez, relevez les défis de la semaine et débloquez des badges." />
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card-surface p-5" aria-labelledby="challenges-title">
          <h2 id="challenges-title" className="flex items-center gap-2 font-bold text-ink-900"><Flame className="size-5 text-orange-500" aria-hidden="true" /> Défis de la semaine</h2>
          <ul className="mt-4 space-y-4">
            {challenges.map((c) => (
              <li key={c.id}>
                <span className="flex justify-between text-sm">
                  <span className="text-slate-600">{c.label}</span>
                  <span className={cx('font-semibold', c.current >= c.target ? 'text-success' : 'text-ink-900')}>{c.current >= c.target ? 'Relevé' : `${c.current} / ${c.target}`}</span>
                </span>
                <progress className="progress progress-warning h-2 w-full" value={c.current} max={c.target} aria-label={c.label} />
              </li>
            ))}
          </ul>
        </section>
        <GoalsCard goals={goals} progress={goalProgress} />
        <Ranking title="Meilleurs tuteurs" rows={tutors} metric={(r) => `${decimalFr(r.hoursTaught, 0)} h · ${decimalFr(r.rating)}`} />
        <Ranking title="Étudiants les plus actifs" rows={active} metric={(r) => `${r.sessions} séances`} />
      </div>
      <h2 className="mb-4 mt-8 flex items-center gap-2 text-lg font-bold text-ink-900"><Medal className="size-5 text-brand-700" aria-hidden="true" /> Mes badges</h2>
      <BadgesPanel />
    </>
  );
};
