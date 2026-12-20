import { BadgeCheck, X } from 'lucide-react';
import { useAppData } from '@/context/AppData';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';

export const ValidationsTab = () => {
  const { offers, peerValidations, profile, dispatch } = useAppData();
  const { notify } = useToast();
  const items = [
    ...offers.filter((s) => s.certificationRequested).map((s) => ({ id: s.id, student: profile.shortName, skill: s.name, proof: 'Test de la plateforme réussi', own: true })),
    ...peerValidations.map((v) => ({ ...v, own: false })),
  ];

  const resolve = (id: string, own: boolean, approve: boolean, skill: string) => {
    dispatch(own ? { type: 'skill/certify', id, approve } : { type: 'validation/resolve', id });
    notify(approve ? `« ${skill} » est désormais certifiée.` : `Certification de « ${skill} » refusée.`, approve ? 'success' : 'info');
  };

  if (items.length === 0) return <EmptyState icon={BadgeCheck} title="Aucune demande de certification" description="Les compétences évaluées dont la certification est demandée apparaissent ici." />;
  return (
    <ul className="space-y-3">
      {items.map((v) => (
        <li key={v.id} className="card-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="font-bold text-ink-900">{v.skill}</p>
            <p className="text-sm text-slate-500">{v.student} · Preuve : {v.proof}</p>
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn btn-ghost btn-sm text-error" onClick={() => resolve(v.id, v.own, false, v.skill)}><X className="size-4" aria-hidden="true" /> Refuser</button>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => resolve(v.id, v.own, true, v.skill)}><BadgeCheck className="size-4" aria-hidden="true" /> Certifier</button>
          </div>
        </li>
      ))}
    </ul>
  );
};
