import { useState, type FormEvent } from 'react';
import type { SessionMode, SkillLevel, Student } from '@/types/skillswap';
import { ME } from '@/lib/me';
import { COINS_PER_HOUR, sessionCost } from '@/domain/wallet';
import { uid, useAppData } from '@/context/AppData';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { coins } from '@/lib/format';

const label = 'mb-1.5 block text-sm font-semibold';

export const OfferModal = ({ kind, onClose }: { kind: 'offer' | 'request'; onClose: () => void }) => {
  const { dispatch, profile, offers, wants } = useAppData();
  const { notify } = useToast();
  const certified = offers.filter((s) => s.validation === 'certified');
  const [skillId, setSkillId] = useState(certified[0]?.id);
  const [wanted, setSubject] = useState('');
  const [wantedLevel, setLevel] = useState<SkillLevel>('Débutant');
  const [mode, setMode] = useState<SessionMode>('Distanciel');
  const [hours, setHours] = useState(1);
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const isOffer = kind === 'offer';
  const skill = isOffer ? certified.find((s) => s.id === skillId) : undefined;
  const subject = skill?.name ?? wanted;
  const level = skill?.level ?? wantedLevel;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (subject.trim().length < 3) return setError('Indiquez un intitulé d’au moins 3 caractères.');
    if (description.trim().length < 10) return setError('Décrivez le contenu en au moins 10 caractères.');
    const student: Student = { ...profile, id: ME, verified: false, rating: 0, reviewsCount: 0, availability: 'Disponible', learningMode: 'Les deux', offers, wants, reviews: [] };
    const added = await dispatch({
      type: 'listing/add',
      listing: {
        id: uid('of'), kind, student, subject: subject.trim(), level, mode, institution: profile.university,
        availabilityLabel: student.slots.join(', '), description: description.trim(), hours, rate: COINS_PER_HOUR, skillId: skill?.id,
      },
    });
    if (!added) return;
    notify(isOffer ? 'Votre offre est publiée dans Explorer.' : 'Votre demande d’aide est publiée dans Explorer.');
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={isOffer ? 'Publier une offre de tutorat' : "Créer une demande d'aide"}
      description={`Coût : ${coins(sessionCost(hours))} pour ${hours} h, ${isOffer ? 'gagnés' : 'dépensés'} après validation de la séance.`}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Annuler</button>
          <button type="submit" form="offer-form" className="btn btn-primary" disabled={isOffer && !skill}>Publier</button>
        </>
      }
    >
      {isOffer && !skill ? <p className="text-sm text-slate-600">Vous n’avez pas encore de compétence certifiée. Ajoutez une compétence à enseigner dans votre profil et réussissez son test pour publier une offre.</p> : <form id="offer-form" className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => void submit(e)} noValidate>
        {isOffer ? (
          <label className="sm:col-span-2">
            <span className={label}>Compétence certifiée</span>
            <select className="select w-full" value={skillId} onChange={(e) => setSkillId(e.target.value)}>{certified.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.level})</option>)}</select>
          </label>
        ) : (
          <label className="sm:col-span-2">
            <span className={label}>Intitulé</span>
            <input className="input w-full" value={wanted} onChange={(e) => setSubject(e.target.value)} placeholder="Ex. Comprendre les probabilités" />
          </label>
        )}
        {!isOffer && <label>
          <span className={label}>Niveau</span>
          <select className="select w-full" value={level} onChange={(e) => setLevel(e.target.value as SkillLevel)}>
            <option>Débutant</option>
            <option>Intermédiaire</option>
            <option>Avancé</option>
          </select>
        </label>}
        <label>
          <span className={label}>Mode</span>
          <select className="select w-full" value={mode} onChange={(e) => setMode(e.target.value as SessionMode)}>
            <option value="Distanciel">En ligne</option>
            <option value="Présentiel">Présentiel</option>
          </select>
        </label>
        <label>
          <span className={label}>Durée</span>
          <select className="select w-full" value={hours} onChange={(e) => setHours(Number(e.target.value))}>
            {[1, 1.5, 2, 3].map((h) => <option key={h} value={h}>{h} h</option>)}
          </select>
        </label>
        <label className="sm:col-span-2">
          <span className={label}>Description</span>
          <textarea className="textarea h-24 w-full" maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ex. Apprentissage des bases de Python : variables, conditions, boucles et fonctions." />
        </label>
        {error && <p className="text-sm font-medium text-error sm:col-span-2" role="alert">{error}</p>}
      </form>}
    </Modal>
  );
};
