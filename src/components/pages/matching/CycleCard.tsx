import { ArrowRight, Repeat } from 'lucide-react';
import type { CycleStep } from '@/hooks/useMatching';
import { ME } from '@/data/mockData';
import { Avatar } from '@/components/ui/Avatar';

const name = (s: CycleStep['learner']) => (s.id === ME ? 'Vous' : s.shortName);

export const CycleCard = ({ steps }: { steps: CycleStep[] }) => (
  <article className="card-surface border-brand-200 bg-brand-50/40 p-5">
    <h3 className="flex items-center gap-2 font-bold text-ink-900">
      <Repeat className="size-5 text-brand-700" aria-hidden="true" /> Échange indirect à {steps.length}
    </h3>
    <div className="mt-3 flex flex-wrap items-center gap-2" aria-hidden="true">
      {[...steps, steps[0]!].map((s, i) => (
        <span key={i} className="flex items-center gap-2">
          {i > 0 && <ArrowRight className="size-4 text-brand-600" />}
          <Avatar initials={s.learner.initials} size="sm" />
          <span className="text-sm font-semibold text-ink-900">{name(s.learner)}</span>
        </span>
      ))}
    </div>
    <ul className="mt-3 space-y-1 text-sm text-slate-600">
      {steps.map((s) => (
        <li key={s.learner.id}>
          {name(s.learner)} {s.learner.id === ME ? 'apprenez' : 'apprend'} <strong className="text-ink-900">{s.topic}</strong> avec {s.teacher.id === ME ? 'vous' : s.teacher.shortName}
        </li>
      ))}
    </ul>
  </article>
);
