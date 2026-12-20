import { useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { Skill, SkillLevel, SubjectIcon as SubjectIconKey } from '@/types/skillswap';
import { useAppData } from '@/context/AppData';
import { LevelBadge } from '@/components/ui/LevelBadge';
import { SubjectIcon } from '@/components/ui/SubjectIcon';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';

type SkillList = 'offers' | 'wants';

const DOMAINS: Record<SubjectIconKey, string> = {
  code: 'Informatique', math: 'Mathématiques', database: 'Bases de données', language: 'Langues',
  design: 'Design', network: 'Réseaux', physics: 'Physique', finance: 'Finance',
};

const COLUMNS: { list: SkillList; title: string; subtitle: string }[] = [
  { list: 'offers', title: 'Compétences que je propose', subtitle: 'Ce que vous pouvez enseigner' },
  { list: 'wants', title: 'Compétences que je recherche', subtitle: 'Ce que vous souhaitez apprendre' },
];

const SkillRow = ({ skill, onRemove }: { skill: Skill; onRemove: () => void }) => (
  <li className="flex items-center gap-3 rounded-xl border border-base-300 p-3 transition hover:border-brand-200">
    <SubjectIcon icon={skill.icon} size="sm" />
    <span className="min-w-0 flex-1 text-sm font-semibold text-ink-900">{skill.name}</span>
    <LevelBadge level={skill.level} />
    <button type="button" className="btn btn-ghost btn-xs btn-square text-slate-400 hover:text-error" onClick={onRemove} aria-label={`Retirer ${skill.name}`}>
      <Trash2 className="size-3.5" />
    </button>
  </li>
);

export const SkillsPanel = () => {
  const data = useAppData();
  const { notify } = useToast();
  const [target, setTarget] = useState<SkillList | null>(null);
  const [name, setName] = useState('');
  const [level, setLevel] = useState<SkillLevel>('Intermédiaire');
  const [icon, setIcon] = useState<SubjectIconKey>('code');

  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!target || !name.trim()) return;
    data.addSkill(target, { name: name.trim(), level, icon });
    notify(`Compétence « ${name.trim()} » ajoutée.`);
    setName('');
    setTarget(null);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {COLUMNS.map(({ list, title, subtitle }) => (
        <section key={list} className="card-surface p-5" aria-label={title}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-bold text-ink-900">{title}</h3>
              <p className="text-xs text-slate-500">{subtitle}</p>
            </div>
            <button type="button" className="btn btn-primary btn-sm btn-square" onClick={() => setTarget(list)} aria-label={`Ajouter une compétence : ${title}`}>
              <Plus className="size-4" />
            </button>
          </div>
          {data[list].length === 0 ? (
            <p className="mt-6 rounded-xl border border-dashed border-base-300 p-6 text-center text-sm text-slate-500">Aucune compétence pour le moment. Cliquez sur + pour en ajouter.</p>
          ) : (
            <ul className="mt-4 space-y-2">
              {data[list].map((s) => <SkillRow key={s.id} skill={s} onRemove={() => data.removeSkill(list, s.id)} />)}
            </ul>
          )}
        </section>
      ))}

      <Modal
        open={target !== null}
        onClose={() => setTarget(null)}
        title={target === 'offers' ? 'Ajouter une compétence proposée' : 'Ajouter une compétence recherchée'}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setTarget(null)}>Annuler</button>
            <button type="submit" form="add-skill-form" className="btn btn-primary">Ajouter</button>
          </>
        }
      >
        <form id="add-skill-form" className="space-y-4" onSubmit={save}>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Compétence</span>
            <input className="input w-full" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. Python pour la data science" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">Domaine</span>
              <select className="select w-full" value={icon} onChange={(e) => setIcon(e.target.value as SubjectIconKey)}>
                {Object.entries(DOMAINS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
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
          </div>
        </form>
      </Modal>
    </div>
  );
};
