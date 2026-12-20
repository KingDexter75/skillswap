import { useState } from 'react';
import { Star } from 'lucide-react';
import type { RatingCriterion, SessionItem } from '@/types/skillswap';
import { isCompleteRating, RATING_CRITERIA } from '@/domain/rating';
import { useAppData } from '@/context/AppData';
import { usePartner } from '@/hooks/usePartner';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { cx } from '@/lib/format';

export const RatingModal = ({ session, onClose }: { session: SessionItem; onClose: () => void }) => {
  const { dispatch } = useAppData();
  const partner = usePartner();
  const { notify } = useToast();
  const [criteria, setCriteria] = useState<Partial<Record<RatingCriterion, number>>>({});

  const submit = () => {
    if (!isCompleteRating(criteria)) return;
    dispatch({ type: 'session/rate', id: session.id, criteria });
    partner.rateMe(session);
    notify(`Merci ! Votre évaluation de ${session.partnerName} est enregistrée.`);
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`Évaluer ${session.partnerName}`}
      description={`Séance « ${session.subject} » du ${session.date.split('-').reverse().join('/')}`}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Annuler</button>
          <button type="button" className="btn btn-primary" onClick={submit} disabled={!isCompleteRating(criteria)}>Envoyer l'évaluation</button>
        </>
      }
    >
      <ul className="space-y-3">
        {RATING_CRITERIA.map(({ id, label }) => (
          <li key={id} className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium text-ink-900">{label}</span>
            <span className="flex" role="radiogroup" aria-label={label}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" role="radio" aria-checked={criteria[id] === n} aria-label={`${label} : ${n} sur 5`} className="btn btn-ghost btn-xs btn-square" onClick={() => setCriteria({ ...criteria, [id]: n })}>
                  <Star className={cx('size-5', n <= (criteria[id] ?? 0) ? 'fill-amber-400 text-amber-400' : 'text-base-300')} />
                </button>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </Modal>
  );
};
