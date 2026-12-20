import { useState, type FormEvent } from 'react';
import type { SessionMode, SkillLevel } from '@/types/skillswap';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { subjectsList } from '@/data/mockData';

interface QuickActionModalProps {
  kind: 'offer' | 'request' | null;
  onClose: () => void;
}

export const QuickActionModal = ({ kind, onClose }: QuickActionModalProps) => {
  const { notify } = useToast();
  const [subject, setSubject] = useState<string>(subjectsList[0]);
  const [title, setTitle] = useState('');
  const [level, setLevel] = useState<SkillLevel>('Intermédiaire');
  const [mode, setMode] = useState<SessionMode>('Distanciel');
  const [details, setDetails] = useState('');

  if (!kind) return null;
  const isOffer = kind === 'offer';

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    notify(isOffer ? 'Votre offre de tutorat est en ligne.' : 'Votre demande d’aide a été publiée.');
    setTitle('');
    setDetails('');
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={isOffer ? 'Publier une offre de tutorat' : "Créer une demande d'aide"}
      description={isOffer ? 'Chaque heure donnée vous rapporte 60 SkillCoins, après validation de la séance.' : 'Décrivez ce dont vous avez besoin, la communauté vous répond.'}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Annuler</button>
          <button type="submit" form="quick-action-form" className="btn btn-primary">Publier</button>
        </>
      }
    >
      <form id="quick-action-form" className="grid gap-4 sm:grid-cols-2" onSubmit={submit}>
        <label className="block sm:col-span-2">
          <span className="mb-1.5 block text-sm font-semibold">Intitulé</span>
          <input className="input w-full" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder={isOffer ? 'Ex. Initiation à React et TypeScript' : 'Ex. Aide en probabilités avant l’examen'} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Matière</span>
          <select className="select w-full" value={subject} onChange={(e) => setSubject(e.target.value)}>
            {subjectsList.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Niveau</span>
          <select className="select w-full" value={level} onChange={(e) => setLevel(e.target.value as SkillLevel)}>
            <option>Débutant</option>
            <option>Intermédiaire</option>
            <option>Avancé</option>
          </select>
        </label>
        <fieldset className="sm:col-span-2">
          <legend className="mb-1.5 text-sm font-semibold">Mode</legend>
          <div className="flex gap-4">
            {(['Distanciel', 'Présentiel'] as const).map((m) => (
              <label key={m} className="flex cursor-pointer items-center gap-2 text-sm">
                <input type="radio" name="qa-mode" className="radio radio-primary radio-sm" checked={mode === m} onChange={() => setMode(m)} />
                {m}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="block sm:col-span-2">
          <span className="mb-1.5 block text-sm font-semibold">Détails</span>
          <textarea className="textarea h-24 w-full" value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Chapitres, objectifs, disponibilités…" />
        </label>
      </form>
    </Modal>
  );
};
