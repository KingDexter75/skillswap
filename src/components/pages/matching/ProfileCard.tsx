import type { CSSProperties } from 'react';
import { BadgeCheck, Building2, Clock3, MapPin, Video } from 'lucide-react';
import type { TutoringOffer } from '@/types/skillswap';
import { Avatar } from '@/components/ui/Avatar';
import { StarRating } from '@/components/ui/StarRating';
import { cx } from '@/lib/format';
import type { Criterion, Weights } from '@/domain/matching';
import { ScoreDetails } from './ScoreDetails';

interface ProfileCardProps {
  offer: TutoringOffer;
  score?: number;
  details?: Record<Criterion, number>;
  weights: Weights;
  onRequest: (o: TutoringOffer) => void;
}

const AVAILABILITY_TONE = {
  Disponible: 'bg-emerald-50 text-emerald-700',
  Occupé: 'bg-amber-50 text-amber-700',
  Absent: 'bg-slate-100 text-slate-500',
} as const;

export const ProfileCard = ({ offer, score, details, weights, onRequest }: ProfileCardProps) => {
  const { student } = offer;
  const remote = offer.mode === 'Distanciel';
  return (
    <article className="card-surface flex flex-col p-5 transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift">
      <div className="flex items-start gap-3">
        <Avatar initials={student.initials} size="lg" online={student.availability === 'Disponible'} />
        <div className="min-w-0 flex-1">
          <h3 className="flex items-center gap-1.5 font-bold text-ink-900">
            {student.shortName}
            {student.verified && <BadgeCheck className="size-4 text-brand-600" aria-label="Étudiant vérifié" />}
          </h3>
          <p className="truncate text-xs text-slate-500">{student.field} · {student.level}</p>
          <StarRating value={student.rating} reviews={student.reviewsCount} className="mt-1" />
        </div>
        {score !== undefined && (
        <div className="text-right">
          <span className="radial-progress bg-brand-50 text-xs font-bold text-brand-700" style={{ '--value': score, '--size': '2.75rem', '--thickness': '4px' } as CSSProperties} role="img" aria-label={`Compatibilité ${score} %`}>
            {score}%
          </span>
        </div>
        )}
      </div>

      <span className={cx('mt-3 inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold', AVAILABILITY_TONE[student.availability])}>
        <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
        {student.availability}
      </span>

      <p className="mt-3 line-clamp-2 text-sm text-slate-600">{offer.description}</p>

      <div className="mt-4 space-y-2 text-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="w-20 shrink-0 text-xs font-semibold uppercase tracking-wide text-slate-400">Propose</span>
          {student.offers.map((s) => (
            <span key={s.id} className="badge badge-sm border-0 bg-brand-100 font-medium text-brand-700">{s.name}</span>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="w-20 shrink-0 text-xs font-semibold uppercase tracking-wide text-slate-400">Recherche</span>
          {student.wants.map((s) => (
            <span key={s.id} className="badge badge-sm border border-base-300 bg-base-100 font-medium text-slate-600">{s.name}</span>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-base-300 pt-3 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1">{remote ? <Video className="size-3.5" aria-hidden="true" /> : <MapPin className="size-3.5" aria-hidden="true" />}{offer.mode}</span>
        <span className="inline-flex items-center gap-1"><Clock3 className="size-3.5" aria-hidden="true" />{offer.availabilityLabel}</span>
        <span className="inline-flex items-center gap-1"><Building2 className="size-3.5" aria-hidden="true" />{offer.institution.replace('Université de ', 'U. ')}</span>
      </div>

      {details && <ScoreDetails details={details} weights={weights} />}

      {score === undefined ? (
        <p className="mt-4 rounded-lg bg-brand-50 py-2 text-center text-sm font-semibold text-brand-700">Votre publication</p>
      ) : (
        <button type="button" className="btn btn-primary mt-4 w-full" onClick={() => onRequest(offer)}>
          {offer.kind === 'offer' ? 'Demander un échange' : 'Proposer mon aide'}
        </button>
      )}
    </article>
  );
};
