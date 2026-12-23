import { Video } from 'lucide-react';
import type { SessionItem } from '@/types/skillswap';
import { visioLink, visioPhase } from '@/domain/visio';
import { useNow } from '@/hooks/useNow';
import { shortDate } from '@/lib/format';

/** Lien vers la salle, utilisable seulement pendant le créneau. */
export const VisioAccess = ({ session }: { session: SessionItem }) => {
  const phase = visioPhase(session, useNow(1000));
  if (phase === 'open') return <a href={visioLink(session.id)} className="btn btn-primary btn-sm"><Video className="size-4" aria-hidden="true" /> Rejoindre la visio</a>;
  if (phase === 'before') return <span>Le lien s’ouvrira le {shortDate(session.date)} à {session.startTime}</span>;
  if (phase === 'over') return <span>Visio terminée</span>;
  return <span>{session.status === 'pending' ? 'Lien envoyé dès que la séance est acceptée' : 'Lien désactivé'}</span>;
};
