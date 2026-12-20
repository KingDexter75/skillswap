import { CalendarDays, Clock3, Coins, MapPin, Video, StickyNote, GraduationCap } from 'lucide-react';
import type { SessionItem } from '@/types/skillswap';
import { Modal } from '@/components/ui/Modal';
import { Avatar } from '@/components/ui/Avatar';
import { SubjectIcon } from '@/components/ui/SubjectIcon';
import { useAppData } from '@/context/AppData';
import { useToast } from '@/components/ui/Toast';
import { SESSION_STATUS, decimalFr, longDate } from '@/lib/format';

export const SessionDetailsModal = ({ session, onClose }: { session: SessionItem | null; onClose: () => void }) => {
  const { updateSessionStatus } = useAppData();
  const { notify } = useToast();
  if (!session) return null;

  const status = SESSION_STATUS[session.status];
  const remote = session.mode === 'Distanciel';

  const rows = [
    { icon: CalendarDays, label: 'Date', value: longDate(session.date) },
    { icon: Clock3, label: 'Créneau', value: `${session.startTime} – ${session.endTime}` },
    { icon: remote ? Video : MapPin, label: remote ? 'Lien de visio' : 'Lieu', value: session.location },
    { icon: Coins, label: 'Crédits-temps', value: `${decimalFr(session.credits)} crédit${session.credits > 1 ? 's' : ''} ${session.role === 'tutor' ? 'gagnés' : 'dépensés'}` },
  ];

  return (
    <Modal
      open
      onClose={onClose}
      title="Détails de la session"
      footer={
        <>
          {session.status === 'upcoming' && (
            <button
              type="button"
              className="btn btn-ghost text-error"
              onClick={() => {
                updateSessionStatus(session.id, 'cancelled');
                notify('La session a été annulée. Votre partenaire a été prévenu.', 'info');
                onClose();
              }}
            >
              Annuler la session
            </button>
          )}
          {session.status === 'ongoing' && (
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                updateSessionStatus(session.id, 'completed');
                notify('Session marquée comme terminée. Les crédits ont été transférés.');
                onClose();
              }}
            >
              Terminer la session
            </button>
          )}
          {remote && session.status !== 'cancelled' && session.status !== 'completed' ? (
            <button type="button" className="btn btn-primary" onClick={() => notify('Ouverture de la salle de visioconférence…', 'info')}>
              <Video className="size-4" aria-hidden="true" /> Rejoindre
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={onClose}>Fermer</button>
          )}
        </>
      }
    >
      <div className="flex items-start gap-4">
        <SubjectIcon icon={session.icon} size="lg" />
        <div className="min-w-0 flex-1">
          <span className={`badge badge-sm border-0 font-semibold ${status.tone}`}>{status.label}</span>
          <h3 className="mt-1.5 text-lg font-bold text-ink-900">{session.subject}</h3>
          <p className="text-sm text-slate-500">{session.topic}</p>
        </div>
      </div>

      <div className="mt-5 flex items-center gap-3 rounded-xl bg-base-200 p-3">
        <Avatar initials={session.partnerInitials} size="sm" />
        <div className="flex-1">
          <p className="text-sm font-semibold text-ink-900">{session.partnerName}</p>
          <p className="flex items-center gap-1 text-xs text-slate-500">
            <GraduationCap className="size-3.5" aria-hidden="true" />
            {session.role === 'tutor' ? 'Vous êtes le tuteur' : 'Vous êtes l’apprenant'}
          </p>
        </div>
      </div>

      <dl className="mt-5 grid gap-3 sm:grid-cols-2">
        {rows.map(({ icon: Icon, label, value }) => (
          <div key={label} className="rounded-xl border border-base-300 p-3">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Icon className="size-3.5" aria-hidden="true" /> {label}
            </dt>
            <dd className="mt-1 break-words text-sm font-semibold text-ink-900">{value}</dd>
          </div>
        ))}
      </dl>

      {session.notes && (
        <div className="mt-4 flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <StickyNote className="size-4 shrink-0" aria-hidden="true" />
          {session.notes}
        </div>
      )}
    </Modal>
  );
};
