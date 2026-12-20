import { CRITERIA, type Criterion, type Weights } from '@/domain/matching';

export const ScoreDetails = ({ details, weights }: { details: Record<Criterion, number>; weights: Weights }) => (
  <details className="mt-3 rounded-lg bg-base-200 px-3 py-2 text-xs">
    <summary className="cursor-pointer font-semibold text-slate-600">Détail du score</summary>
    <ul className="mt-2 space-y-1.5">
      {CRITERIA.map(({ id, label }) => (
        <li key={id}>
          <span className="flex justify-between text-slate-600">
            {label}
            <span className="font-semibold text-ink-900">{Math.round(details[id] * weights[id])} / {weights[id]}</span>
          </span>
          <progress className="progress progress-primary h-1 w-full" value={details[id]} max={1} aria-label={label} />
        </li>
      ))}
    </ul>
  </details>
);
