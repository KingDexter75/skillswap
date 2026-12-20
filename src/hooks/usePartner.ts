import type { NotificationItem, SessionItem } from '@/types/skillswap';
import { uid, useAppData } from '@/context/AppData';
import { useToast } from '@/components/ui/Toast';

// Pas de second utilisateur réel : les réponses du partenaire sont simulées après un court délai.
export const PARTNER_DELAY_MS = 1500;

const REPLIES = ['Merci, bien reçu !', 'Parfait, je regarde ça et je te réponds.', 'Ça me va, à bientôt pour la séance.'];

export const usePartner = () => {
  const { dispatch } = useAppData();
  const { notify } = useToast();

  const later = (fn: () => void) => window.setTimeout(fn, PARTNER_DELAY_MS);
  const alert = (title: string, body: string, kind: NotificationItem['kind']) => {
    dispatch({ type: 'notification/add', notification: { id: uid('nt'), title, body, kind, minutesAgo: 0, read: false } });
    notify(`${title} : ${body}`, 'info');
  };

  return {
    accept: (s: SessionItem) =>
      later(() => {
        dispatch({ type: 'session/status', id: s.id, status: 'accepted' });
        alert('Demande acceptée', `${s.partnerName} a accepté « ${s.subject} ». Confirmez la réservation.`, 'session');
      }),
    confirm: (s: SessionItem) =>
      later(() => {
        dispatch({ type: 'session/status', id: s.id, status: 'confirmed' });
        alert('Réservation confirmée', `${s.partnerName} a confirmé « ${s.subject} ».`, 'session');
      }),
    validate: (s: SessionItem, partnerRole: 'tutor' | 'learner') =>
      later(() => dispatch({ type: 'session/validate', id: s.id, by: partnerRole })),
    rateMe: (s: SessionItem) =>
      later(() => {
        const criteria = { teaching: 5, punctuality: 5, clarity: 4, commitment: 5, mastery: 5 };
        dispatch({ type: 'review/receive', sessionId: s.id, review: { id: `rv-${s.id}`, author: s.partnerName, authorInitials: s.partnerInitials, criteria, comment: 'Séance utile et bien préparée.', date: s.date, subject: s.subject } });
        alert('Nouvelle évaluation', `${s.partnerName} vous a évalué après « ${s.subject} ».`, 'review');
      }),
    reply: (conversationId: string, partnerName: string) =>
      later(() => {
        const text = REPLIES[Math.floor(Math.random() * REPLIES.length)]!;
        dispatch({ type: 'message/receive', conversationId, message: { id: uid('m'), fromMe: false, text, time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) } });
        alert('Nouveau message', `${partnerName} : « ${text} »`, 'message');
      }),
  };
};
