import { useState } from 'react';
import { CalendarX2, Gavel } from 'lucide-react';
import type { AdminSessionRow } from '@/types/skillswap';
import { usePage } from '@/hooks/usePage';
import { useAppData } from '@/context/AppData';
import { sessionCost } from '@/domain/wallet';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { PagedList } from '@/components/ui/PagedList';
import { useToast } from '@/components/ui/Toast';
import { coins, cx, shortDate, statusBadge } from '@/lib/format';

export const AdminSessionsPage = () => {
  const { stats, dispatch } = useAppData();
  const { notify } = useToast();
  const [onlyDisputes, setOnlyDisputes] = useState(false);
  const list = usePage<AdminSessionRow>('/admin/sessions', { disputed: String(onlyDisputes) });

  const resolve = async (id: string, outcome: 'pay' | 'cancel') => {
    if (!(await dispatch({ type: 'session/resolve', id, outcome }))) return;
    list.reload();
    notify(outcome === 'pay' ? 'Litige tranché : la séance est payée.' : 'Litige tranché : la séance est annulée, aucun transfert.');
  };

  return (
    <>
      <PageHeader
        title="Supervision des échanges"
        subtitle="Toutes les séances de la plateforme, paiements et litiges."
        actions={
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" className="toggle toggle-primary toggle-sm" checked={onlyDisputes} onChange={(e) => setOnlyDisputes(e.target.checked)} />
            Litiges uniquement ({stats?.disputes ?? 0})
          </label>
        }
      />
      <div className="card-surface overflow-hidden">
        <PagedList list={list} empty={<EmptyState icon={CalendarX2} title="Aucune séance" description="Aucune séance ne correspond à ce filtre." />}>
        {(sessions) => (
        <table className="table table-cards">
          <thead>
            <tr className="text-slate-500"><th>Séance</th><th className="hidden md:table-cell">Participants</th><th>Date</th><th className="hidden sm:table-cell">SkillCoins</th><th>Statut</th></tr>
          </thead>
          <tbody>
            {sessions.map((s) => {
              const st = statusBadge(s.status);
              return (
                <tr key={s.id} className="hover:bg-base-200/60">
                  <td><p className="font-semibold text-ink-900">{s.subject}</p><p className="text-xs text-slate-500">{s.topic}</p></td>
                  <td data-label="Participants" className="hidden md:table-cell">{s.participants}</td>
                  <td data-label="Date" className="whitespace-nowrap text-sm"><span>{shortDate(s.date)}<span className="block text-xs text-slate-500">{s.startTime} – {s.endTime}</span></span></td>
                  <td data-label="SkillCoins" className="hidden text-sm sm:table-cell"><span>{coins(sessionCost(s.hours))}{s.paid && <span className="block text-xs text-success">payée</span>}</span></td>
                  <td data-label="Statut">
                    <span className={cx('badge badge-sm border-0 font-semibold', st.tone)}>{st.label}</span>
                    {s.status === 'disputed' && (
                      <span className="mt-2 flex gap-1">
                        <button type="button" className="btn btn-primary btn-xs" onClick={() => void resolve(s.id, 'pay')}><Gavel className="size-3" aria-hidden="true" /> Payer</button>
                        <button type="button" className="btn btn-ghost btn-xs text-error" onClick={() => void resolve(s.id, 'cancel')}>Annuler</button>
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        )}
        </PagedList>
      </div>
    </>
  );
};
