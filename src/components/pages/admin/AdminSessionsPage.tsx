import { useAppData } from '@/context/AppData';
import { PageHeader } from '@/components/ui/PageHeader';
import { SESSION_STATUS, cx, shortDate } from '@/lib/format';

export const AdminSessionsPage = () => {
  const { sessions } = useAppData();
  return (
    <>
      <PageHeader title="Sessions" subtitle="Toutes les sessions de tutorat de la plateforme." />
      <div className="card-surface overflow-x-auto">
        <table className="table">
          <thead>
            <tr className="text-slate-500"><th>Session</th><th className="hidden md:table-cell">Participants</th><th>Date</th><th className="hidden sm:table-cell">Mode</th><th>Statut</th></tr>
          </thead>
          <tbody>
            {sessions.map((s) => {
              const st = SESSION_STATUS[s.status];
              return (
                <tr key={s.id} className="hover:bg-base-200/60">
                  <td><p className="font-semibold text-ink-900">{s.subject}</p><p className="text-xs text-slate-500">{s.topic}</p></td>
                  <td className="hidden md:table-cell">Dexter D. · {s.partnerName}</td>
                  <td className="whitespace-nowrap text-sm">{shortDate(s.date)}<br /><span className="text-xs text-slate-500">{s.startTime} – {s.endTime}</span></td>
                  <td className="hidden sm:table-cell">{s.mode}</td>
                  <td><span className={cx('badge badge-sm border-0 font-semibold', st.tone)}>{st.label}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
};
