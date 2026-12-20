import { useState } from 'react';
import { CheckCircle2, Flag, ShieldCheck } from 'lucide-react';
import type { ReportItem } from '@/types/skillswap';
import { adminReports } from '@/data/mockData';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { cx, relativeTime } from '@/lib/format';

const SEVERITY_TONE: Record<ReportItem['severity'], string> = {
  Faible: 'bg-slate-100 text-slate-600',
  Moyenne: 'bg-amber-50 text-amber-700',
  Élevée: 'bg-red-50 text-red-700',
};

export const AdminReportsPage = () => {
  const { notify } = useToast();
  const [reports, setReports] = useState<ReportItem[]>(adminReports);
  const resolve = (id: string, action: string) => {
    setReports((l) => l.filter((r) => r.id !== id));
    notify(action);
  };
  return (
    <>
      <PageHeader title="Signalements" subtitle={`${reports.length} signalement${reports.length > 1 ? 's' : ''} en attente de traitement.`} />
      {reports.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="Aucun signalement en attente" description="Tous les signalements ont été traités. Bon travail !" />
      ) : (
        <ul className="space-y-3">
          {reports.map((r) => (
            <li key={r.id} className="card-surface flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-red-50 text-red-600"><Flag className="size-5" aria-hidden="true" /></span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-ink-900">{r.reason}</p>
                  <span className={cx('badge badge-sm border-0 font-semibold', SEVERITY_TONE[r.severity])}>{r.severity}</span>
                </div>
                <p className="text-sm text-slate-500">Cible : {r.target} · Signalé par {r.reporter} · {relativeTime(r.minutesAgo)}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" className="btn btn-outline btn-sm border-base-300" onClick={() => resolve(r.id, 'Signalement classé sans suite.')}>Ignorer</button>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => resolve(r.id, 'Mesure appliquée, signalement résolu.')}>
                  <CheckCircle2 className="size-4" aria-hidden="true" /> Traiter
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
};
