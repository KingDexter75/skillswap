import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import type { SubjectIcon as IconKey } from '@/types/skillswap';
import { peers } from '@/data/mockData';
import { useAppData } from '@/context/AppData';
import { SubjectIcon } from '@/components/ui/SubjectIcon';
import { useToast } from '@/components/ui/Toast';

const ICONS: IconKey[] = ['code', 'math', 'database', 'language', 'physics', 'design', 'network', 'finance'];

const slug = (label: string) => label.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const CatalogTab = () => {
  const { topics, offers, wants, dispatch } = useAppData();
  const { notify } = useToast();
  const [label, setLabel] = useState('');
  const [icon, setIcon] = useState<IconKey>('code');
  const all = [...peers.map((p) => ({ offers: p.offers, wants: p.wants })), { offers, wants }];
  const count = (topic: string, key: 'offers' | 'wants') => all.filter((s) => s[key].some((k) => k.topic === topic)).length;

  const add = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const id = slug(label);
    if (!id || topics.some((t) => t.id === id)) return notify('Cette compétence existe déjà ou son nom est invalide.', 'info');
    dispatch({ type: 'topic/add', topic: { id, label: label.trim(), icon } });
    notify(`Compétence « ${label.trim()} » ajoutée au catalogue.`);
    setLabel('');
  };

  return (
    <div className="space-y-4">
      <form className="card-surface flex flex-wrap items-end gap-3 p-4" onSubmit={add}>
        <label className="min-w-48 flex-1">
          <span className="mb-1.5 block text-sm font-semibold">Nouvelle compétence</span>
          <input className="input w-full" value={label} maxLength={60} onChange={(e) => setLabel(e.target.value)} placeholder="Ex. Électronique" />
        </label>
        <label>
          <span className="mb-1.5 block text-sm font-semibold">Icône</span>
          <select className="select" value={icon} onChange={(e) => setIcon(e.target.value as IconKey)}>{ICONS.map((i) => <option key={i}>{i}</option>)}</select>
        </label>
        <button type="submit" className="btn btn-primary"><Plus className="size-4" aria-hidden="true" /> Ajouter</button>
      </form>
      <div className="card-surface overflow-x-auto">
        <table className="table table-cards">
          <thead><tr className="text-slate-500"><th>Compétence</th><th>Enseignée par</th><th>Recherchée par</th></tr></thead>
          <tbody>
            {topics.map((t) => (
              <tr key={t.id}>
                <td><span className="flex items-center gap-3"><SubjectIcon icon={t.icon} size="sm" /><span className="font-semibold text-ink-900">{t.label}</span></span></td>
                <td data-label="Enseignée par">{count(t.id, 'offers')} étudiant(s)</td>
                <td data-label="Recherchée par">{count(t.id, 'wants')} étudiant(s)</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
