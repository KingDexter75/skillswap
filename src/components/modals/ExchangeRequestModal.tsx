import { useEffect, useState, type FormEvent } from 'react';
import { BadgeCheck, Coins } from 'lucide-react';
import type { TutoringOffer } from '@/types/skillswap';
import { Modal } from '@/components/ui/Modal';
import { Avatar } from '@/components/ui/Avatar';
import { StarRating } from '@/components/ui/StarRating';
import { uid, useAppData } from '@/context/AppData';
import { useToast } from '@/components/ui/Toast';
import { ME } from '@/data/mockData';
import { canAfford, sessionCost } from '@/domain/wallet';
import { useWallet } from '@/hooks/useWallet';
import { coins } from '@/lib/format';

const SLOTS = ['Lun. 18:00', 'Mer. 14:00', 'Jeu. 17:00', 'Sam. 09:00', 'Sam. 15:00'] as const;
const SLOT_DATES: Record<(typeof SLOTS)[number], { date: string; start: string; end: string }> = {
  'Lun. 18:00': { date: '2026-12-28', start: '18:00', end: '19:00' },
  'Mer. 14:00': { date: '2026-12-30', start: '14:00', end: '15:00' },
  'Jeu. 17:00': { date: '2026-12-31', start: '17:00', end: '18:00' },
  'Sam. 09:00': { date: '2027-01-02', start: '09:00', end: '10:00' },
  'Sam. 15:00': { date: '2027-01-02', start: '15:00', end: '16:00' },
};

export const ExchangeRequestModal = ({ offer, onClose }: { offer: TutoringOffer | null; onClose: () => void }) => {
  const { dispatch, ledger } = useAppData();
  const wallet = useWallet();
  const { notify } = useToast();
  const [slot, setSlot] = useState<(typeof SLOTS)[number]>('Mer. 14:00');
  const [hours, setHours] = useState(1);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (offer) {
      setMessage(`Bonjour ${offer.student.shortName.split(' ')[0]}, je serais ravi d'échanger avec toi sur « ${offer.subject} ». Es-tu disponible ?`);
      setHours(1);
    }
  }, [offer]);

  if (!offer) return null;

  const isOffer = offer.kind === 'offer';
  const insufficient = isOffer && !canAfford(ledger, ME, hours);
  const cost = coins(sessionCost(hours));

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (insufficient) return;
    const s = SLOT_DATES[slot];
    const [h, m] = s.start.split(':').map(Number);
    const endH = String((h ?? 0) + hours).padStart(2, '0');
    dispatch({ type: 'session/add', session: {
      id: uid('se'),
      partnerId: offer.student.id,
      tutorId: isOffer ? offer.student.id : ME,
      learnerId: isOffer ? ME : offer.student.id,
      validatedBy: { tutor: false, learner: false },
      subject: offer.subject,
      topic: 'Demande d’échange en attente de confirmation',
      icon: offer.student.offers[0]?.icon ?? 'code',
      partnerName: offer.student.shortName,
      partnerInitials: offer.student.initials,
      date: s.date,
      startTime: s.start,
      endTime: `${endH}:${String(m ?? 0).padStart(2, '0')}`,
      mode: offer.mode,
      location: offer.mode === 'Distanciel' ? 'Lien envoyé après confirmation' : 'Présentiel (Bibliothèque)',
      hours,
      status: 'pending',
    } });
    notify(`Demande envoyée à ${offer.student.shortName} : vous serez notifié de sa réponse.`);
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Demander un échange"
      description={isOffer ? 'Réservez un créneau avec ce tuteur.' : 'Proposez votre aide à cet étudiant.'}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Annuler</button>
          <button type="submit" form="exchange-form" className="btn btn-primary" disabled={insufficient}>Envoyer la demande</button>
        </>
      }
    >
      <div className="flex items-center gap-3 rounded-xl bg-base-200 p-3">
        <Avatar initials={offer.student.initials} />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 font-semibold text-ink-900">
            {offer.student.shortName}
            {offer.student.verified && <BadgeCheck className="size-4 text-brand-600" aria-label="Profil vérifié" />}
          </p>
          <p className="truncate text-xs text-slate-500">{offer.subject} · {offer.student.university}</p>
        </div>
        <StarRating value={offer.student.rating} />
      </div>

      <form id="exchange-form" className="mt-5 space-y-4" onSubmit={submit}>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Créneau souhaité</legend>
          <div className="flex flex-wrap gap-2">
            {SLOTS.map((s) => (
              <button key={s} type="button" onClick={() => setSlot(s)} aria-pressed={slot === s} className={`btn btn-sm ${slot === s ? 'btn-primary' : 'btn-outline border-base-300'}`}>
                {s}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="block">
          <span className="mb-1.5 flex justify-between text-sm font-semibold">
            Durée <span className="font-normal text-slate-500">{hours} h = {cost}</span>
          </span>
          <input type="range" min={1} max={3} step={1} value={hours} onChange={(e) => setHours(Number(e.target.value))} className="range range-primary range-sm w-full" aria-label="Durée en heures" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Message</span>
          <textarea className="textarea h-24 w-full" value={message} onChange={(e) => setMessage(e.target.value)} required />
        </label>
        <div className={`flex items-center gap-2 rounded-xl p-3 text-sm ${insufficient ? 'bg-red-50 text-red-700' : 'bg-brand-50 text-brand-800'}`}>
          <Coins className="size-4 shrink-0" aria-hidden="true" />
          {isOffer
            ? insufficient
              ? `Solde insuffisant : ${cost} nécessaires, vous disposez de ${coins(wallet.balance)}.`
              : `${cost} seront débités après validation de la séance (solde actuel : ${coins(wallet.balance)}).`
            : `Vous gagnerez ${cost} une fois la séance validée par les deux participants.`}
        </div>
      </form>
    </Modal>
  );
};
