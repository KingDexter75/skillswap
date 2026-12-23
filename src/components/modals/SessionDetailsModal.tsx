import { CalendarDays, Clock3, Coins, GraduationCap, MapPin, StickyNote, Video } from 'lucide-react';
import { ME } from '@/lib/me';
import { isPaid, sessionCost } from '@/domain/wallet';
import { Modal } from '@/components/ui/Modal';
import { Avatar } from '@/components/ui/Avatar';
import { VisioAccess } from '@/components/ui/VisioAccess';
import { SubjectIcon } from '@/components/ui/SubjectIcon';
import { useAppData } from '@/context/AppData';
import { coins, longDate, statusBadge } from '@/lib/format';
import { SessionActions } from './SessionActions';

export const SessionDetailsModal = ({ sessionId, onClose }: { sessionId: string | null; onClose: () => void }) => {
  const { sessions, ledger } = useAppData();
  const session = sessions.find((s) => s.id === sessionId);
  if (!session) return null;

  const status = statusBadge(session.status);
  const remote = session.mode === 'Distanciel';
  const isTutor = session.tutorId === ME;
  const cost = coins(sessionCost(session.hours, session.rate));
  const payment = isPaid(ledger, session.id)
    ? `${isTutor ? '+' : '-'}${cost} (transférés)`
    : `${cost} ${isTutor ? 'à gagner' : 'à dépenser'} après validation des deux participants`;
  const validation = session.status === 'completed' && `Validée par le tuteur : ${session.validatedBy.tutor ? 'oui' : 'non'} · par l'apprenant : ${session.validatedBy.learner ? 'oui' : 'non'}`;

  const rows = [
    { icon: CalendarDays, label: 'Date', value: longDate(session.date) },
    { icon: Clock3, label: 'Créneau', value: `${session.startTime} – ${session.endTime} (${session.hours} h)` },
    { icon: remote ? Video : MapPin, label: remote ? 'Lien de visio' : 'Lieu', value: remote ? <VisioAccess session={session} /> : session.location },
    { icon: Coins, label: 'SkillCoins', value: payment },
  ];

  return (
    <Modal
      open
      onClose={onClose}
      title="Détails de la séance"
      footer={
        <>
          <SessionActions session={session} />
          <button type="button" className="btn btn-ghost" onClick={onClose}>Fermer</button>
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
            {isTutor ? 'Vous êtes le tuteur' : 'Vous êtes l’apprenant'}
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

      {validation && <p className="mt-4 rounded-xl bg-base-200 p-3 text-sm text-slate-600">{validation}</p>}
      {session.status === 'disputed' && <p className="mt-4 rounded-xl bg-orange-50 p-3 text-sm text-orange-800">Séance contestée : aucun transfert tant que l'administrateur n'a pas tranché.</p>}
      {session.notes && (
        <div className="mt-4 flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <StickyNote className="size-4 shrink-0" aria-hidden="true" />
          {session.notes}
        </div>
      )}
    </Modal>
  );
};
