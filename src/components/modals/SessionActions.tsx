import type { SessionItem, SessionStatus } from '@/types/skillswap';
import { ME } from '@/data/mockData';
import { canTransition } from '@/domain/sessionFlow';
import { useAppData } from '@/context/AppData';
import { useToast } from '@/components/ui/Toast';

interface ActionDef {
  label: string;
  to?: SessionStatus;
  validate?: boolean;
  primary?: boolean;
  danger?: boolean;
  when: (s: SessionItem, isTutor: boolean) => boolean;
  message: string;
}

const ACTIONS: ActionDef[] = [
  { label: 'Accepter', to: 'accepted', primary: true, when: (s, t) => s.status === 'pending' && t, message: 'Demande acceptée.' },
  { label: 'Refuser', to: 'declined', danger: true, when: (s, t) => s.status === 'pending' && t, message: 'Demande refusée.' },
  { label: 'Confirmer la réservation', to: 'confirmed', primary: true, when: (s, t) => s.status === 'accepted' && !t, message: 'Réservation confirmée.' },
  { label: 'Démarrer la séance', to: 'ongoing', primary: true, when: (s) => s.status === 'confirmed', message: 'Séance démarrée.' },
  { label: 'Terminer la séance', to: 'completed', primary: true, when: (s) => s.status === 'ongoing', message: 'Séance terminée : validez-la pour déclencher le transfert de SkillCoins.' },
  { label: 'Valider la séance', validate: true, primary: true, when: (s, t) => s.status === 'completed' && !s.validatedBy[t ? 'tutor' : 'learner'], message: 'Validation enregistrée.' },
  { label: 'Contester', to: 'disputed', danger: true, when: (s) => s.status === 'completed' && !(s.validatedBy.tutor && s.validatedBy.learner), message: "Séance contestée : l'administrateur va arbitrer." },
  { label: 'Annuler', to: 'cancelled', danger: true, when: (s) => ['pending', 'accepted', 'confirmed'].includes(s.status) && canTransition(s.status, 'cancelled'), message: 'Séance annulée.' },
];

// Pas de second utilisateur réel : la validation du partenaire est simulée après un court délai.
const PARTNER_DELAY_MS = 1500;

export const SessionActions = ({ session }: { session: SessionItem }) => {
  const { dispatch } = useAppData();
  const { notify } = useToast();
  const isTutor = session.tutorId === ME;

  const run = (a: ActionDef) => {
    if (a.validate) {
      dispatch({ type: 'session/validate', id: session.id, by: isTutor ? 'tutor' : 'learner' });
      window.setTimeout(() => dispatch({ type: 'session/validate', id: session.id, by: isTutor ? 'learner' : 'tutor' }), PARTNER_DELAY_MS);
    } else if (a.to) {
      dispatch({ type: 'session/status', id: session.id, status: a.to });
    }
    notify(a.message, a.danger ? 'info' : 'success');
  };

  return (
    <>
      {ACTIONS.filter((a) => a.when(session, isTutor)).map((a) => (
        <button key={a.label} type="button" className={a.primary ? 'btn btn-primary' : a.danger ? 'btn btn-ghost text-error' : 'btn btn-outline'} onClick={() => run(a)}>
          {a.label}
        </button>
      ))}
    </>
  );
};
