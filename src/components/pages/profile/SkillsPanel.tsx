import { useState } from 'react';
import { ClipboardCheck, Pencil, Plus, Send, Trash2 } from 'lucide-react';
import type { Skill } from '@/types/skillswap';
import { useAppData } from '@/context/AppData';
import type { SkillList } from '@/context/reducer';
import { LevelBadge } from '@/components/ui/LevelBadge';
import { SubjectIcon } from '@/components/ui/SubjectIcon';
import { ValidationBadge } from '@/components/ui/ValidationBadge';
import { useToast } from '@/components/ui/Toast';
import { DeleteSkillModal } from '@/components/modals/DeleteSkillModal';
import { SkillModal } from '@/components/modals/SkillModal';
import { SkillTestModal } from '@/components/modals/SkillTestModal';

const COLUMNS: { list: SkillList; title: string; subtitle: string }[] = [
  { list: 'offers', title: 'Compétences que je peux enseigner', subtitle: 'Ce que vous proposez aux autres étudiants' },
  { list: 'wants', title: 'Compétences que je souhaite apprendre', subtitle: 'Vos objectifs d’apprentissage' },
];

interface RowProps {
  skill: Skill;
  list: SkillList;
  onEdit: () => void;
  onTest: () => void;
  onDelete: () => void;
}

const SkillRow = ({ skill, list, onEdit, onTest, onDelete }: RowProps) => {
  const { dispatch } = useAppData();
  const { notify } = useToast();
  const teach = list === 'offers';
  return (
    <li className="rounded-xl border border-base-300 p-3 transition hover:border-brand-200">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <SubjectIcon icon={skill.icon} size="sm" />
        <span className="min-w-32 flex-1 text-sm font-semibold text-ink-900">{skill.name}</span>
        <LevelBadge level={skill.level} />
        {teach && <ValidationBadge validation={skill.validation} />}
      </div>
      <p className="mt-2 text-xs text-slate-500">
        {skill.experience} d'expérience · {skill.availability} · {skill.mode} · {skill.rate} SkillCoins / h
      </p>
      <div className="mt-2 flex flex-wrap gap-1">
        <button type="button" className="btn btn-ghost btn-xs" onClick={onEdit} aria-label={`Modifier ${skill.name}`}><Pencil className="size-3.5" aria-hidden="true" /> Modifier</button>
        <button type="button" className="btn btn-ghost btn-xs text-error" onClick={onDelete} aria-label={`Supprimer ${skill.name}`}>
          <Trash2 className="size-3.5" aria-hidden="true" /> Supprimer
        </button>
        {teach && skill.validation === 'declared' && (
          <button type="button" className="btn btn-ghost btn-xs text-brand-700" onClick={onTest}><ClipboardCheck className="size-3.5" aria-hidden="true" /> Passer le test</button>
        )}
        {teach && skill.validation === 'evaluated' && (
          <button
            type="button"
            className="btn btn-ghost btn-xs text-brand-700"
            disabled={skill.certificationRequested}
            onClick={() => {
              void dispatch({ type: 'skill/request-certification', id: skill.id }).then((ok) => { if (ok) notify('Demande de certification envoyée à un évaluateur.'); });
            }}
          >
            <Send className="size-3.5" aria-hidden="true" /> {skill.certificationRequested ? 'Certification demandée' : 'Demander la certification'}
          </button>
        )}
      </div>
    </li>
  );
};

export const SkillsPanel = () => {
  const data = useAppData();
  const [editing, setEditing] = useState<{ list: SkillList; skill?: Skill } | null>(null);
  const [deleting, setDeleting] = useState<{ list: SkillList; skill: Skill } | null>(null);
  const [testing, setTesting] = useState<Skill | null>(null);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {COLUMNS.map(({ list, title, subtitle }) => (
        <section key={list} className="card-surface p-5" aria-label={title}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-bold text-ink-900">{title}</h3>
              <p className="text-xs text-slate-500">{subtitle}</p>
            </div>
            <button type="button" className="btn btn-primary btn-sm btn-square" onClick={() => setEditing({ list })} aria-label={`Ajouter : ${title}`}>
              <Plus className="size-4" />
            </button>
          </div>
          {data[list].length === 0 ? (
            <p className="mt-6 rounded-xl border border-dashed border-base-300 p-6 text-center text-sm text-slate-500">Aucune compétence pour le moment. Cliquez sur + pour en ajouter.</p>
          ) : (
            <ul className="mt-4 space-y-2">
              {data[list].map((s) => <SkillRow key={s.id} skill={s} list={list} onEdit={() => setEditing({ list, skill: s })} onTest={() => setTesting(s)} onDelete={() => setDeleting({ list, skill: s })} />)}
            </ul>
          )}
        </section>
      ))}
      {editing && <SkillModal list={editing.list} skill={editing.skill} onClose={() => setEditing(null)} />}
      {deleting && <DeleteSkillModal {...deleting} onClose={() => setDeleting(null)} />}
      {testing && <SkillTestModal skill={testing} onClose={() => setTesting(null)} />}
    </div>
  );
};
