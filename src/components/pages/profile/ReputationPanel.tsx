import { MessageSquareQuote } from 'lucide-react';
import { averageByCriterion, overallRating, RATING_CRITERIA, reviewScore } from '@/domain/rating';
import { useAppData } from '@/context/AppData';
import { Avatar } from '@/components/ui/Avatar';
import { Pager, usePager } from '@/components/ui/Pager';
import { StarRating } from '@/components/ui/StarRating';
import { EmptyState } from '@/components/ui/EmptyState';
import { decimalFr, shortDate } from '@/lib/format';

export const ReputationPanel = () => {
  const { reviews } = useAppData();
  const { shown, ...pager } = usePager(reviews, 5);
  if (reviews.length === 0) {
    return <EmptyState icon={MessageSquareQuote} title="Aucune évaluation" description="Après chaque séance terminée, vos partenaires pourront vous évaluer." />;
  }
  const averages = averageByCriterion(reviews);
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className="card-surface p-6" aria-labelledby="reputation-title">
        <h3 id="reputation-title" className="font-bold text-ink-900">Réputation</h3>
        <p className="mt-2 text-4xl font-extrabold text-ink-900">{decimalFr(overallRating(reviews))}<span className="text-lg text-slate-500">/5</span></p>
        <p className="text-sm text-slate-500">Sur la base de {reviews.length} évaluation{reviews.length > 1 ? 's' : ''}</p>
        <ul className="mt-5 space-y-3">
          {RATING_CRITERIA.map(({ id, label }) => (
            <li key={id}>
              <span className="flex justify-between text-sm">
                <span className="text-slate-600">{label}</span>
                <span className="font-semibold text-ink-900">{decimalFr(averages[id])}/5</span>
              </span>
              <progress className="progress progress-warning h-1.5 w-full" value={averages[id]} max={5} aria-label={label} />
            </li>
          ))}
        </ul>
      </section>
      <div className="space-y-3 lg:col-span-2">
        {shown.map((r) => (
          <article key={r.id} className="card-surface p-5">
            <div className="flex items-center gap-3">
              <Avatar initials={r.authorInitials} size="sm" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-ink-900">{r.author}</p>
                <p className="text-xs text-slate-500">Séance {r.subject} · {shortDate(r.date)}</p>
              </div>
              <StarRating value={reviewScore(r)} />
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">{r.comment}</p>
          </article>
        ))}
        <Pager {...pager} />
      </div>
    </div>
  );
};
