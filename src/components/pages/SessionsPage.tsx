import { useMemo, useState } from 'react';
import { CalendarX2, Plus } from 'lucide-react';
import type { SessionItem, SessionStatus } from '@/types/skillswap';
import { useAppData } from '@/context/AppData';
import { PageHeader } from '@/components/ui/PageHeader';
import { Tabs } from '@/components/ui/Tabs';
import { SessionCard } from '@/components/ui/SessionCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { SessionDetailsModal } from '@/components/modals/SessionDetailsModal';
import { PlanSessionModal } from '@/components/modals/PlanSessionModal';
import { useSimulatedLoading } from '@/hooks/useSimulatedLoading';

const EMPTY_COPY: Record<SessionStatus, { title: string; description: string }> = {
  upcoming: { title: 'Aucune session à venir', description: 'Planifiez une session avec un partenaire pour la voir ici.' },
  ongoing: { title: 'Aucune session en cours', description: 'Les sessions démarrées apparaîtront ici en temps réel.' },
  completed: { title: 'Aucune session terminée', description: 'Votre historique de sessions s’affichera ici.' },
  cancelled: { title: 'Aucune session annulée', description: 'Tant mieux ! Continuez comme ça.' },
};

export const SessionsPage = () => {
  const { sessions } = useAppData();
  const [tab, setTab] = useState<SessionStatus>('upcoming');
  const [selected, setSelected] = useState<SessionItem | null>(null);
  const [planOpen, setPlanOpen] = useState(false);
  const loading = useSimulatedLoading(`sessions-${tab}`, 350);

  const counts = useMemo(() => {
    const base: Record<SessionStatus, number> = { upcoming: 0, ongoing: 0, completed: 0, cancelled: 0 };
    sessions.forEach((s) => { base[s.status] += 1; });
    return base;
  }, [sessions]);

  const list = useMemo(
    () =>
      sessions
        .filter((s) => s.status === tab)
        .sort((a, b) => (tab === 'upcoming' ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date))),
    [sessions, tab],
  );

  return (
    <>
      <PageHeader
        title="Mes sessions"
        subtitle="Suivez vos séances de tutorat données et reçues."
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setPlanOpen(true)}>
            <Plus className="size-4" aria-hidden="true" /> Planifier une session
          </button>
        }
      />

      <Tabs<SessionStatus>
        ariaLabel="Statut des sessions"
        active={tab}
        onChange={setTab}
        items={[
          { id: 'upcoming', label: 'À venir', count: counts.upcoming },
          { id: 'ongoing', label: 'En cours', count: counts.ongoing },
          { id: 'completed', label: 'Terminées', count: counts.completed },
          { id: 'cancelled', label: 'Annulées', count: counts.cancelled },
        ]}
      />

      <div className="mt-5" role="tabpanel" aria-live="polite">
        {loading ? (
          <ListSkeleton count={3} lines={1} />
        ) : list.length === 0 ? (
          <EmptyState
            icon={CalendarX2}
            title={EMPTY_COPY[tab].title}
            description={EMPTY_COPY[tab].description}
            action={tab === 'upcoming' ? <button type="button" className="btn btn-primary btn-sm" onClick={() => setPlanOpen(true)}>Planifier une session</button> : undefined}
          />
        ) : (
          <div className="space-y-3">
            {list.map((s) => <SessionCard key={s.id} session={s} onDetails={setSelected} />)}
          </div>
        )}
      </div>

      <SessionDetailsModal session={selected} onClose={() => setSelected(null)} />
      <PlanSessionModal open={planOpen} onClose={() => setPlanOpen(false)} />
    </>
  );
};
