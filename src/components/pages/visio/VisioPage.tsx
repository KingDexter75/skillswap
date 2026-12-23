import { CalendarClock } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAppData } from '@/context/AppData';
import { visioPhase, visioWindow } from '@/domain/visio';
import type { Navigate } from '@/hooks/useHashRoute';
import { useNow } from '@/hooks/useNow';
import { longDate } from '@/lib/format';
import { VisioRoom } from './VisioRoom';

const ENDING_MIN = 5;

export const VisioPage = ({ sessionId, navigate }: { sessionId: string; navigate: Navigate }) => {
  const session = useAppData().sessions.find((s) => s.id === sessionId);
  const now = useNow(1000);
  const back = () => navigate('sessions');
  const refuse = (title: string, description: string) => (
    <EmptyState icon={CalendarClock} title={title} description={description} action={<button type="button" className="btn btn-primary" onClick={back}>Mes séances</button>} />
  );

  if (!session) return refuse('Salle introuvable', 'Cette visio est réservée aux deux participants de la séance.');
  const phase = visioPhase(session, now);
  if (phase === 'before') return refuse('La salle n’est pas encore ouverte', `Elle ouvrira le ${longDate(session.date)} à ${session.startTime}. Cette page s’ouvrira d’elle-même.`);
  if (phase === 'over') return refuse('La visio est terminée', `Le créneau s’est achevé à ${session.endTime}.`);
  if (phase === 'closed') return refuse('Pas de visio pour cette séance', 'Elle n’est pas acceptée, a été annulée ou terminée, ou se déroule sur place.');

  const minutes = Math.ceil((visioWindow(session).end - now) / 60_000);
  return (
    <div className="grid gap-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-ink-900">{session.subject}</h1>
          <p className="text-sm text-slate-500">{session.topic}</p>
        </div>
        <span className={`badge border-0 font-semibold ${minutes <= ENDING_MIN ? 'bg-red-100 text-red-700' : 'bg-brand-100 text-brand-700'}`}>{minutes} min restantes</span>
      </header>
      <VisioRoom key={session.id} session={session} onLeave={back} />
    </div>
  );
};
