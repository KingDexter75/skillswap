import { useState } from 'react';
import { Clock3, Coins, MapPin } from 'lucide-react';
import type { TutoringOffer } from '@/types/skillswap';
import { ME } from '@/lib/me';
import { sessionCost } from '@/domain/wallet';
import { endTime, SLOT_START, validateBooking } from '@/domain/booking';
import { uid, useAppData } from '@/context/AppData';
import { useWallet } from '@/hooks/useWallet';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { addDays, coins, cx, todayIso } from '@/lib/format';
import { TrainerCard } from './booking/TrainerCard';
import { ReportModal } from './ReportModal';

const STEPS = ['Offre', 'Profil', 'Date', 'Demande'] as const;
export const BookingModal = ({ offer, onClose }: { offer: TutoringOffer; onClose: () => void }) => {
  const { dispatch } = useAppData();
  const wallet = useWallet();
  const { notify } = useToast();
  const [step, setStep] = useState(0);
  const [slot, setSlot] = useState(offer.student.slots[0] ?? '');
  const [date, setDate] = useState('');
  const [message, setMessage] = useState(`Bonjour ${offer.student.shortName.split(' ')[0]}, je suis intéressé par « ${offer.subject} ».`);
  const [error, setError] = useState('');
  const [reporting, setReporting] = useState(false);
  const [sending, setSending] = useState(false);

  const learner = offer.kind === 'offer';
  const cost = sessionCost(offer.hours, offer.rate);
  const insufficient = learner && wallet.available < cost;

  const next = () => {
    const problem = step === 2 ? validateBooking(slot, date, todayIso()) : null;
    setError(problem ?? '');
    if (!problem) setStep(step + 1);
  };

  const send = async () => {
    if (insufficient) return setError(`Solde insuffisant : ${coins(cost)} nécessaires.`);
    const start = SLOT_START[slot]!;
    const session = {
      id: uid('se'), subject: offer.subject, topic: message.trim() || offer.description, icon: offer.student.offers[0]?.icon ?? 'code',
      partnerId: offer.student.id, partnerName: offer.student.shortName, partnerInitials: offer.student.initials,
      tutorId: learner ? offer.student.id : ME, learnerId: learner ? ME : offer.student.id, requestedBy: ME,
      date, startTime: start, endTime: endTime(start, offer.hours), mode: offer.mode,
      location: offer.mode === 'Distanciel' ? 'Lien de visio partagé dans la messagerie' : 'Présentiel (Bibliothèque)',
      hours: offer.hours, rate: offer.rate, status: 'pending' as const, validatedBy: { tutor: false, learner: false },
    };
    setSending(true);
    const added = await dispatch({ type: 'session/add', session });
    setSending(false);
    if (!added) return;
    void dispatch({ type: 'conversation/open', conversation: { id: uid('cv'), partnerId: offer.student.id, name: offer.student.shortName, initials: offer.student.initials, lastMessage: '', minutesAgo: 0, unread: 0, messages: [] } });
    notify(`Demande envoyée à ${offer.student.shortName} : en attente d'acceptation.`);
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={learner ? 'Réserver une séance' : 'Proposer mon aide'}
      description={`${offer.subject} · ${offer.student.shortName}`}
      size="lg"
      footer={
        <>
          {step > 0 && <button type="button" className="btn btn-ghost" onClick={() => setStep(step - 1)}>Retour</button>}
          {step < 3 ? <button type="button" className="btn btn-primary" onClick={next}>Continuer</button> : <button type="button" className="btn btn-primary" onClick={() => void send()} disabled={insufficient || sending}>Envoyer la demande</button>}
        </>
      }
    >
      <ul className="steps mb-5 w-full text-xs">
        {STEPS.map((label, i) => <li key={label} className={cx('step', i <= step && 'step-primary')}>{label}</li>)}
      </ul>

      {step === 0 && (
        <div className="space-y-3">
          <p className="text-sm text-slate-600">{offer.description}</p>
          <dl className="grid gap-3 sm:grid-cols-3">
            {[
              { icon: Clock3, label: 'Durée', value: `${offer.hours} h` },
              { icon: MapPin, label: 'Mode', value: offer.mode === 'Distanciel' ? 'En ligne' : 'Présentiel' },
              { icon: Coins, label: 'Coût', value: coins(cost) },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="rounded-xl border border-base-300 p-3">
                <dt className="flex items-center gap-1 text-xs text-slate-500"><Icon className="size-3.5" aria-hidden="true" />{label}</dt>
                <dd className="text-sm font-bold text-ink-900">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      {step === 1 && <TrainerCard student={offer.student} onReport={() => setReporting(true)} />}
      {step === 2 && (
        <div className="space-y-4">
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Disponibilités de {offer.student.shortName}</legend>
            <div className="flex flex-wrap gap-2">
              {offer.student.slots.map((s) => (
                <button key={s} type="button" aria-pressed={slot === s} onClick={() => setSlot(s)} className={cx('btn btn-sm', slot === s ? 'btn-primary' : 'btn-outline border-base-300')}>
                  {s} ({SLOT_START[s]})
                </button>
              ))}
            </div>
          </fieldset>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Date</span>
            <input type="date" className="input w-full" min={addDays(todayIso(), 1)} value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
        </div>
      )}
      {step === 3 && (
        <div className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Message</span>
            <textarea className="textarea h-24 w-full" value={message} maxLength={500} onChange={(e) => setMessage(e.target.value)} />
          </label>
          <p className={cx('flex items-center gap-2 rounded-xl p-3 text-sm', insufficient ? 'bg-red-50 text-red-700' : 'bg-brand-50 text-brand-800')}>
            <Coins className="size-4 shrink-0" aria-hidden="true" />
            {learner ? `${coins(cost)} débités après validation de la séance (disponible : ${coins(wallet.available)}).` : `Vous gagnerez ${coins(cost)} après validation de la séance.`}
          </p>
        </div>
      )}
      {error && <p className="mt-3 text-sm font-medium text-error" role="alert">{error}</p>}
      {reporting && <ReportModal target={offer.student.fullName} onClose={() => setReporting(false)} />}
    </Modal>
  );
};
