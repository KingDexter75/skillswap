import { History } from 'lucide-react';
import { ME } from '@/lib/me';
import { sessionCost } from '@/domain/wallet';
import { useProfileStats } from '@/hooks/useProfileStats';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pager, usePager } from '@/components/ui/Pager';
import { SubjectIcon } from '@/components/ui/SubjectIcon';
import { coins, cx, decimalFr, shortDate } from '@/lib/format';

export const HistoryPanel = () => {
  const { history, hoursTaught, hoursLearned } = useProfileStats();
  const { shown, ...pager } = usePager(history, 10);
  if (history.length === 0) return <EmptyState icon={History} title="Aucun échange terminé" description="Vos séances terminées apparaîtront ici." />;
  return (
    <section className="card-surface overflow-hidden" aria-labelledby="history-title">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-base-300 px-5 py-4">
        <h3 id="history-title" className="font-bold text-ink-900">Historique des échanges</h3>
        <p className="text-sm text-slate-500">{decimalFr(hoursTaught, 1)} h enseignées · {decimalFr(hoursLearned, 1)} h apprises</p>
      </div>
      <ul className="divide-y divide-base-300">
        {shown.map((s) => {
          const taught = s.tutorId === ME;
          return (
            <li key={s.id} className="flex items-center gap-3 px-5 py-3">
              <SubjectIcon icon={s.icon} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink-900">{s.subject} · {s.topic}</p>
                <p className="text-xs text-slate-500">{taught ? 'Enseigné à' : 'Appris avec'} {s.partnerName} · {shortDate(s.date)} · {s.hours} h</p>
              </div>
              <span className={cx('text-sm font-bold', taught ? 'text-success' : 'text-error')}>{taught ? '+' : '-'}{coins(sessionCost(s.hours, s.rate))}</span>
            </li>
          );
        })}
      </ul>
      <Pager {...pager} />
    </section>
  );
};
