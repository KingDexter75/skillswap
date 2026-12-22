import { Building2 } from 'lucide-react';
import type { Institution } from '@/types/admin';
import { useAppData } from '@/context/AppData';
import { useToast } from '@/components/ui/Toast';
import { cx } from '@/lib/format';

const TONE: Record<Institution['status'], string> = {
  Vérifié: 'bg-emerald-50 text-emerald-700',
  'En attente': 'bg-amber-50 text-amber-700',
  Refusé: 'bg-red-50 text-red-700',
};

export const InstitutionsPanel = () => {
  const { institutions, dispatch } = useAppData();
  const { notify } = useToast();
  const set = (i: Institution, status: Institution['status']) => {
    void dispatch({ type: 'institution/set', id: i.id, status }).then((ok) => { if (ok) notify(`${i.name} : ${status.toLowerCase()}.`); });
  };
  return (
    <section className="card-surface mt-6 overflow-hidden" aria-labelledby="institutions-title">
      <div className="border-b border-base-300 px-5 py-4">
        <h2 id="institutions-title" className="flex items-center gap-2 font-bold text-ink-900"><Building2 className="size-5 text-brand-700" aria-hidden="true" /> Établissements</h2>
        <p className="text-sm text-slate-500">Un établissement inconnu saisi à l'inscription apparaît ici en attente de vérification.</p>
      </div>
      <div className="overflow-x-auto">
        <table className="table table-cards">
          <thead><tr className="text-slate-500"><th>Établissement</th><th className="hidden sm:table-cell">Domaine email</th><th>Statut</th><th className="text-right">Actions</th></tr></thead>
          <tbody>
            {institutions.map((i) => (
              <tr key={i.id}>
                <td><p className="font-semibold text-ink-900">{i.name}</p><p className="text-xs text-slate-500">{i.city}</p></td>
                <td data-label="Domaine email" className="hidden text-sm sm:table-cell">@{i.domain}</td>
                <td data-label="Statut"><span className={cx('badge badge-sm border-0 font-semibold', TONE[i.status])}>{i.status}</span></td>
                <td className="text-right">
                  {i.status !== 'Vérifié' && <button type="button" className="btn btn-ghost btn-xs text-success" onClick={() => set(i, 'Vérifié')}>Vérifier</button>}
                  {i.status !== 'Refusé' && <button type="button" className="btn btn-ghost btn-xs text-error" onClick={() => set(i, 'Refusé')}>Refuser</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
