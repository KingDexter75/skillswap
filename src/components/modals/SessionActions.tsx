import { useState } from 'react';
import type { SessionItem, SessionStatus } from '@/types/skillswap';
import { ME } from '@/data/mockData';
import { canTransition } from '@/domain/sessionFlow';
import { useAppData } from '@/context/AppData';
import { usePartner } from '@/hooks/usePartner';
import { useToast } from '@/components/ui/Toast';
import { RatingModal } from './RatingModal';
import { ReportModal } from './ReportModal';

type Extra = 'validate' | 'rate' | 'report';

interface ActionDef {
  label: string;
  to?: SessionStatus;
  extra?: Extra;
  style: 'primary' | 'danger' | 'ghost';
  when: (s: SessionItem, ctx: { isTutor: boolean; mine: boolean }) => boolean;
  message?: string;
}

const ACTIONS: ActionDef[] = [
  { label: 'Accepter', to: 'accepted', style: 'primary', when: (s, c) => s.status === 'pending' && !c.mine, message: 'Demande acceptée.' },
  { label: 'Refuser', to: 'declined', style: 'danger', when: (s, c) => s.status === 'pending' && !c.mine, message: 'Demande refusée.' },
  { label: 'Confirmer la réservation', to: 'confirmed', style: 'primary', when: (s, c) => s.status === 'accepted' && c.mine, message: 'Réservation confirmée.' },
  { label: 'Démarrer la séance', to: 'ongoing', style: 'primary', when: (s) => s.status === 'confirmed', message: 'Séance démarrée.' },
  { label: 'Terminer la séance', to: 'completed', style: 'primary', when: (s) => s.status === 'ongoing', message: 'Séance terminée : validez-la pour déclencher le transfert de SkillCoins.' },
  { label: 'Valider la séance', extra: 'validate', style: 'primary', when: (s, c) => s.status === 'completed' && !s.validatedBy[c.isTutor ? 'tutor' : 'learner'], message: 'Validation enregistrée.' },
  { label: 'Évaluer', extra: 'rate', style: 'primary', when: (s) => s.status === 'completed' && !s.myRating },
  { label: 'Contester', to: 'disputed', style: 'danger', when: (s) => s.status === 'completed' && !(s.validatedBy.tutor && s.validatedBy.learner), message: "Séance contestée : l'administrateur va arbitrer." },
  { label: 'Annuler', to: 'cancelled', style: 'danger', when: (s) => ['pending', 'accepted', 'confirmed'].includes(s.status) && canTransition(s.status, 'cancelled'), message: 'Séance annulée.' },
  { label: 'Signaler', extra: 'report', style: 'ghost', when: () => true },
];

const STYLE = { primary: 'btn btn-primary', danger: 'btn btn-ghost text-error', ghost: 'btn btn-ghost' } as const;

export const SessionActions = ({ session }: { session: SessionItem }) => {
  const { dispatch } = useAppData();
  const partner = usePartner();
  const { notify } = useToast();
  const [modal, setModal] = useState<'rate' | 'report' | null>(null);
  const isTutor = session.tutorId === ME;
  const ctx = { isTutor, mine: session.requestedBy === ME };

  const run = (a: ActionDef) => {
    if (a.extra === 'rate' || a.extra === 'report') return setModal(a.extra);
    if (a.extra === 'validate') {
      dispatch({ type: 'session/validate', id: session.id, by: isTutor ? 'tutor' : 'learner' });
      partner.validate(session, isTutor ? 'learner' : 'tutor');
    } else if (a.to) {
      dispatch({ type: 'session/status', id: session.id, status: a.to });
      if (a.to === 'accepted') partner.confirm(session);
    }
    if (a.message) notify(a.message, a.style === 'danger' ? 'info' : 'success');
  };

  return (
    <>
      {ACTIONS.filter((a) => a.when(session, ctx)).map((a) => (
        <button key={a.label} type="button" className={STYLE[a.style]} onClick={() => run(a)}>{a.label}</button>
      ))}
      {modal === 'rate' && <RatingModal session={session} onClose={() => setModal(null)} />}
      {modal === 'report' && <ReportModal target={`Séance « ${session.subject} » avec ${session.partnerName}`} onClose={() => setModal(null)} />}
    </>
  );
};
