import { useState } from 'react';
import { CalendarX2, Plus } from 'lucide-react';
import type { SessionItem, SessionStatus } from '@/types/skillswap';
import { ME } from '@/data/mockData';
import { useAppData } from '@/context/AppData';
import { PageHeader } from '@/components/ui/PageHeader';
import { Tabs } from '@/components/ui/Tabs';
import { SessionCard } from '@/components/ui/SessionCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { SessionDetailsModal } from '@/components/modals/SessionDetailsModal';
import { PlanSessionModal } from '@/components/modals/PlanSessionModal';
import { useSimulatedLoading } from '@/hooks/useSimulatedLoading';
import { CalendarView } from './bookings/CalendarView';

type BookingTab = 'received' | 'sent' | 'calendar' | 'completed' | 'cancelled';

const has = (s: SessionItem, ...statuses: SessionStatus[]) => statuses.includes(s.status);

const TABS: { id: BookingTab; label: string; filter: (s: SessionItem) => boolean; empty: string }[] = [
  { id: 'received', label: 'Demandes reçues', filter: (s) => has(s, 'pending', 'accepted') && s.requestedBy !== ME, empty: 'Aucune demande reçue en attente.' },
  { id: 'sent', label: 'Demandes envoyées', filter: (s) => has(s, 'pending', 'accepted') && s.requestedBy === ME, empty: 'Aucune demande envoyée en attente.' },
  { id: 'calendar', label: 'Calendrier', filter: (s) => has(s, 'confirmed', 'ongoing'), empty: 'Aucune séance confirmée.' },
  { id: 'completed', label: 'Terminées', filter: (s) => has(s, 'completed', 'disputed'), empty: 'Aucune séance terminée.' },
  { id: 'cancelled', label: 'Annulées', filter: (s) => has(s, 'cancelled', 'declined'), empty: 'Aucune séance annulée ou refusée.' },
];

export const SessionsPage = () => {
  const { sessions } = useAppData();
  const [tab, setTab] = useState<BookingTab>('received');
  const [selected, setSelected] = useState<string | null>(null);
  const [planOpen, setPlanOpen] = useState(false);
  const loading = useSimulatedLoading(`sessions-${tab}`, 350);
  const current = TABS.find((t) => t.id === tab)!;
  const list = sessions.filter(current.filter).sort((a, b) => b.date.localeCompare(a.date));

  return (
    <>
      <PageHeader
        title="Réservations"
        subtitle="Demandes reçues et envoyées, calendrier et historique de vos séances."
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setPlanOpen(true)}>
            <Plus className="size-4" aria-hidden="true" /> Planifier une séance
          </button>
        }
      />

      <Tabs<BookingTab> ariaLabel="Réservations" active={tab} onChange={setTab} items={TABS.map((t) => ({ id: t.id, label: t.label, count: sessions.filter(t.filter).length }))} />

      <div className="mt-5" role="tabpanel" aria-live="polite">
        {loading ? (
          <ListSkeleton count={3} lines={1} />
        ) : tab === 'calendar' ? (
          <CalendarView sessions={list} onDetails={(s) => setSelected(s.id)} />
        ) : list.length === 0 ? (
          <EmptyState icon={CalendarX2} title={current.empty} description="Les séances apparaissent ici selon leur statut." />
        ) : (
          <div className="space-y-3">
            {list.map((s) => <SessionCard key={s.id} session={s} onDetails={(x) => setSelected(x.id)} />)}
          </div>
        )}
      </div>

      <SessionDetailsModal sessionId={selected} onClose={() => setSelected(null)} />
      <PlanSessionModal open={planOpen} onClose={() => setPlanOpen(false)} />
    </>
  );
};
