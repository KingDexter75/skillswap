import { useState } from 'react';
import { Eye, Trash2 } from 'lucide-react';
import { useAppData } from '@/context/AppData';
import { PageHeader } from '@/components/ui/PageHeader';
import { ShowMore, useShown } from '@/components/ui/ShowMore';
import { useToast } from '@/components/ui/Toast';
import { integerFr } from '@/lib/format';
import { ModerationQueue } from './ModerationQueue';

export const AdminContentPage = () => {
  const { resources } = useAppData();
  const { notify } = useToast();
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const visible = resources.filter((r) => r.status === 'approved' && !hidden.has(r.id));
  const { shown, ...remaining } = useShown(visible);
  return (
    <>
      <PageHeader title="Contenus & Ressources" subtitle={`${visible.length} ressources publiées.`} />
      <ModerationQueue />
      <div className="card-surface overflow-x-auto">
        <table className="table table-cards">
          <thead>
            <tr className="text-slate-500"><th>Ressource</th><th className="hidden md:table-cell">Auteur</th><th>Type</th><th className="hidden sm:table-cell">Téléch.</th><th className="text-right">Modération</th></tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id} className="hover:bg-base-200/60">
                <td><p className="font-semibold text-ink-900">{r.title}</p><p className="text-xs text-slate-500">{r.subject}</p></td>
                <td data-label="Auteur" className="hidden md:table-cell">{r.author}</td>
                <td data-label="Type"><span className="badge badge-sm border-0 bg-brand-100 font-semibold text-brand-700">{r.fileType}</span></td>
                <td data-label="Téléchargements" className="hidden sm:table-cell">{integerFr(r.downloads)}</td>
                <td className="text-right">
                  <button type="button" className="btn btn-ghost btn-xs" onClick={() => notify(`Aperçu de « ${r.title} »`, 'info')} aria-label={`Prévisualiser ${r.title}`}><Eye className="size-3.5" /></button>
                  <button type="button" className="btn btn-ghost btn-xs text-error" onClick={() => { setHidden((s) => new Set(s).add(r.id)); notify('Ressource retirée de la plateforme.'); }} aria-label={`Retirer ${r.title}`}><Trash2 className="size-3.5" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <ShowMore {...remaining} />
      </div>
    </>
  );
};
