import { useState, type FormEvent } from 'react';
import type { LearningMode, Skill, SkillLevel } from '@/types/skillswap';
import { skill as makeSkill, SLOTS } from '@/data/catalog';
import { uid, useAppData } from '@/context/AppData';
import type { SkillList } from '@/context/reducer';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';

interface SkillModalProps {
  list: SkillList;
  skill?: Skill;
  onClose: () => void;
}

const field = 'mb-1.5 block text-sm font-semibold';

export const SkillModal = ({ list, skill, onClose }: SkillModalProps) => {
  const { dispatch, topics } = useAppData();
  const { notify } = useToast();
  const [draft, setDraft] = useState<Skill>(skill ?? makeSkill(uid('sk'), '', topics[0]!.id, 'Intermédiaire'));
  const [error, setError] = useState('');
  const set = <K extends keyof Skill>(key: K, value: Skill[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!draft.name.trim()) return setError('Indiquez le nom de la compétence.');
    if (!Number.isInteger(draft.rate) || draft.rate < 1 || draft.rate > 600) return setError('Le tarif doit être compris entre 1 et 600 SkillCoins par heure.');
    const icon = topics.find((t) => t.id === draft.topic)?.icon ?? 'code';
    const next = { ...draft, name: draft.name.trim(), icon };
    void dispatch(skill ? { type: 'skill/update', list, skill: next } : { type: 'skill/add', list, skill: next })
      .then((ok) => { if (ok) notify(skill ? 'Compétence modifiée.' : `Compétence « ${next.name} » ajoutée.`); });
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`${skill ? 'Modifier' : 'Ajouter'} une compétence ${list === 'offers' ? 'à enseigner' : 'à apprendre'}`}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Annuler</button>
          <button type="submit" form="skill-form" className="btn btn-primary">{skill ? 'Enregistrer' : 'Ajouter'}</button>
        </>
      }
    >
      <form id="skill-form" className="grid gap-4 sm:grid-cols-2" onSubmit={save} noValidate>
        <label className="sm:col-span-2">
          <span className={field}>Compétence</span>
          <input className="input w-full" value={draft.name} onChange={(e) => set('name', e.target.value)} placeholder="Ex. Python" />
        </label>
        <label>
          <span className={field}>Domaine</span>
          <select className="select w-full" value={draft.topic} onChange={(e) => set('topic', e.target.value)}>
            {topics.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </label>
        <label>
          <span className={field}>Niveau déclaré</span>
          <select className="select w-full" value={draft.level} onChange={(e) => set('level', e.target.value as SkillLevel)}>
            <option>Débutant</option>
            <option>Intermédiaire</option>
            <option>Avancé</option>
          </select>
        </label>
        <label>
          <span className={field}>Expérience</span>
          <input className="input w-full" value={draft.experience} onChange={(e) => set('experience', e.target.value)} placeholder="Ex. 2 ans" />
        </label>
        <label>
          <span className={field}>Disponibilité</span>
          <select className="select w-full" value={draft.availability} onChange={(e) => set('availability', e.target.value)}>
            {SLOTS.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label>
          <span className={field}>Mode</span>
          <select className="select w-full" value={draft.mode} onChange={(e) => set('mode', e.target.value as LearningMode)}>
            <option>En ligne</option>
            <option>Présentiel</option>
            <option>Les deux</option>
          </select>
        </label>
        <label>
          <span className={field}>Tarif (SkillCoins par heure)</span>
          <input type="number" min={1} max={600} className="input w-full" value={draft.rate} onChange={(e) => set('rate', Number(e.target.value))} />
        </label>
        {error && <p className="text-sm font-medium text-error sm:col-span-2" role="alert">{error}</p>}
      </form>
    </Modal>
  );
};
