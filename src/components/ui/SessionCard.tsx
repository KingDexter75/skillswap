import { ArrowRight, Clock3, MapPin, Video } from 'lucide-react';
import type { SessionItem } from '@/types/skillswap';
import { SubjectIcon } from './SubjectIcon';
import { Avatar } from './Avatar';
import { cx, dateBadge, statusBadge } from '@/lib/format';
import { ME } from '@/data/mockData';

interface SessionCardProps {
  session: SessionItem;
  onDetails: (session: SessionItem) => void;
  compact?: boolean;
}

export const SessionCard = ({ session, onDetails, compact = false }: SessionCardProps) => {
  const badge = dateBadge(session.date);
  const remote = session.mode === 'Distanciel';
  const muted = session.status === 'cancelled';
  return (
    <article className={cx('card-surface flex flex-col gap-4 p-4 transition hover:border-brand-200 hover:shadow-lift sm:flex-row sm:items-center', muted && 'opacity-75')}>
      <div className="flex items-center gap-4">
        <div className={cx('flex w-14 shrink-0 flex-col items-center rounded-xl py-1.5', muted ? 'bg-base-200 text-slate-500' : 'bg-brand-700 text-white')}>
          <span className="text-lg font-extrabold leading-tight">{badge.day}</span>
          <span className="text-[11px] font-semibold uppercase">{badge.month}</span>
        </div>
        {!compact && <SubjectIcon icon={session.icon} />}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className={cx('font-bold text-ink-900', muted && 'line-through decoration-slate-400')}>{session.subject}</h3>
          <span className={cx('badge badge-sm border-0 font-semibold', statusBadge(session.status).tone)}>{statusBadge(session.status).label}</span>
        </div>
        <p className="truncate text-sm text-slate-500">{session.topic}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1"><Clock3 className="size-3.5" aria-hidden="true" />{session.startTime} – {session.endTime}</span>
          <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold', remote ? 'bg-sky-50 text-sky-700' : 'bg-amber-50 text-amber-700')}>
            {remote ? <Video className="size-3.5" aria-hidden="true" /> : <MapPin className="size-3.5" aria-hidden="true" />}
            {remote ? 'Distanciel' : session.location}
          </span>
          {!compact && (
            <span className="inline-flex items-center gap-1.5">
              <Avatar initials={session.partnerInitials} size="xs" />
              {session.tutorId === ME ? 'avec' : 'par'} {session.partnerName}
            </span>
          )}
        </div>
      </div>

      <button type="button" className="btn btn-outline btn-sm border-base-300 hover:border-brand-700 hover:bg-brand-700 hover:text-white" onClick={() => onDetails(session)} aria-label={`Détails de la session ${session.subject} du ${badge.day} ${badge.month}`}>
        Détails <ArrowRight className="size-4" aria-hidden="true" />
      </button>
    </article>
  );
};
