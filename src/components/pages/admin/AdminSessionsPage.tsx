import { useState } from 'react';
import { Gavel } from 'lucide-react';
import { useAppData } from '@/context/AppData';
import { isPaid, sessionCost } from '@/domain/wallet';
import { PageHeader } from '@/components/ui/PageHeader';
import { useToast } from '@/components/ui/Toast';
import { coins, cx, shortDate, statusBadge } from '@/lib/format';

export const AdminSessionsPage = () => {
  const { sessions, ledger, profile, dispatch } = useAppData();
  const { notify } = useToast();
  const [onlyDisputes, setOnlyDisputes] = useState(false);
  const list = onlyDisputes ? sessions.filter((s) => s.status === 'disputed') : sessions;
  const disputes = sessions.filter((s) => s.status === 'disputed').length;

  const resolve = (id: string, outcome: 'pay' | 'cancel') => {
    dispatch({ type: 'session/resolve', id, outcome });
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
            Litiges uniquement ({disputes})
          </label>
        }
      />
      <div className="card-surface overflow-x-auto">
        <table className="table table-cards">
          <thead>
            <tr className="text-slate-500"><th>Séance</th><th className="hidden md:table-cell">Participants</th><th>Date</th><th className="hidden sm:table-cell">SkillCoins</th><th>Statut</th></tr>
          </thead>
          <tbody>
            {list.map((s) => {
              const st = statusBadge(s.status);
              return (
                <tr key={s.id} className="hover:bg-base-200/60">
                  <td><p className="font-semibold text-ink-900">{s.subject}</p><p className="text-xs text-slate-500">{s.topic}</p></td>
                  <td data-label="Participants" className="hidden md:table-cell">{profile.shortName} · {s.partnerName}</td>
                  <td data-label="Date" className="whitespace-nowrap text-sm"><span>{shortDate(s.date)}<span className="block text-xs text-slate-500">{s.startTime} – {s.endTime}</span></span></td>
                  <td data-label="SkillCoins" className="hidden text-sm sm:table-cell"><span>{coins(sessionCost(s.hours, s.rate))}{isPaid(ledger, s.id) && <span className="block text-xs text-success">payée</span>}</span></td>
                  <td data-label="Statut">
                    <span className={cx('badge badge-sm border-0 font-semibold', st.tone)}>{st.label}</span>
                    {s.status === 'disputed' && (
                      <span className="mt-2 flex gap-1">
                        <button type="button" className="btn btn-primary btn-xs" onClick={() => resolve(s.id, 'pay')}><Gavel className="size-3" aria-hidden="true" /> Payer</button>
                        <button type="button" className="btn btn-ghost btn-xs text-error" onClick={() => resolve(s.id, 'cancel')}>Annuler</button>
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
};
