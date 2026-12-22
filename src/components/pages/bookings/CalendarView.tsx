import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { SessionItem } from '@/types/skillswap';
import { SessionCard } from '@/components/ui/SessionCard';
import { cx } from '@/lib/format';

const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

export const CalendarView = ({ sessions, onDetails }: { sessions: SessionItem[]; onDetails: (s: SessionItem) => void }) => {
  const [month, setMonth] = useState(() => ({ y: new Date().getFullYear(), m: new Date().getMonth() }));
  const [day, setDay] = useState<string | null>(null);
  const first = new Date(month.y, month.m, 1);
  const offset = (first.getDay() + 6) % 7;
  const count = new Date(month.y, month.m + 1, 0).getDate();
  const shift = (delta: number) => {
    const d = new Date(month.y, month.m + delta, 1);
    setMonth({ y: d.getFullYear(), m: d.getMonth() });
    setDay(null);
  };
  const shown = sessions.filter((s) => (day ? s.date === day : s.date.startsWith(iso(month.y, month.m, 1).slice(0, 7)))).sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="grid gap-5 lg:grid-cols-[22rem_1fr]">
      <section className="card-surface p-4" aria-label="Calendrier">
        <div className="mb-3 flex items-center justify-between">
          <button type="button" className="btn btn-ghost btn-sm btn-square" onClick={() => shift(-1)} aria-label="Mois précédent"><ChevronLeft className="size-4" /></button>
          <p className="font-bold capitalize text-ink-900">{first.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</p>
          <button type="button" className="btn btn-ghost btn-sm btn-square" onClick={() => shift(1)} aria-label="Mois suivant"><ChevronRight className="size-4" /></button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {DAYS.map((d) => <span key={d} className="py-1 font-semibold text-slate-500">{d}</span>)}
          {Array.from({ length: offset }, (_, i) => <span key={`e${i}`} />)}
          {Array.from({ length: count }, (_, i) => {
            const date = iso(month.y, month.m, i + 1);
            const busy = sessions.some((s) => s.date === date);
            return (
              <button
                key={date}
                type="button"
                onClick={() => setDay(day === date ? null : date)}
                aria-pressed={day === date}
                aria-label={`${i + 1}${busy ? ', séance prévue' : ''}`}
                className={cx('relative rounded-lg py-2 transition', day === date ? 'bg-brand-700 text-white' : busy ? 'bg-brand-50 font-bold text-brand-700' : 'hover:bg-base-200')}
              >
                {i + 1}
                {busy && day !== date && <span className="absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full bg-brand-600" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </section>
      <div className="space-y-3">
        {shown.length === 0 ? (
          <p className="card-surface p-6 text-center text-sm text-slate-500">Aucune séance confirmée {day ? 'ce jour-là' : 'ce mois-ci'}.</p>
        ) : (
          shown.map((s) => <SessionCard key={s.id} session={s} onDetails={onDetails} />)
        )}
      </div>
    </div>
  );
};
