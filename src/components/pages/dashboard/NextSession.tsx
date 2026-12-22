import { CalendarDays, Clock3, MapPin, Video } from 'lucide-react';
import type { SessionItem } from '@/types/skillswap';
import { ME } from '@/data/mockData';
import { shortDate } from '@/lib/format';

export const NextSession = ({ session, onDetails }: { session: SessionItem; onDetails: () => void }) => {
  const remote = session.mode === 'Distanciel';
  const PlaceIcon = remote ? Video : MapPin;
  return (
    <section aria-labelledby="next-title" className="mb-6 flex flex-col gap-4 rounded-xl border border-brand-200 bg-brand-50 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h2 id="next-title" className="text-sm font-semibold text-brand-700">Prochaine séance</h2>
        <p className="mt-1 text-lg font-bold text-ink-900">{session.subject}</p>
        <p className="text-sm text-slate-600">{session.topic}, {session.tutorId === ME ? 'avec' : 'par'} {session.partnerName}</p>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
          <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-4" aria-hidden="true" />{shortDate(session.date)}</span>
          <span className="inline-flex items-center gap-1.5"><Clock3 className="size-4" aria-hidden="true" />{session.startTime} – {session.endTime}</span>
          <span className="inline-flex items-center gap-1.5"><PlaceIcon className="size-4" aria-hidden="true" />{remote ? 'Distanciel' : session.location}</span>
        </p>
      </div>
      <button type="button" className="btn btn-primary shrink-0" onClick={onDetails}>Voir la séance</button>
    </section>
  );
};
