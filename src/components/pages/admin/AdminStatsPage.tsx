import { CalendarCheck, CheckCircle2, Clock3, Smile, Users } from 'lucide-react';
import { adminStats, peers } from '@/data/mockData';
import { successRate, topTopics } from '@/domain/stats';
import { useAppData } from '@/context/AppData';
import { PageHeader } from '@/components/ui/PageHeader';
import { KpiCard } from '@/components/ui/KpiCard';
import { decimalFr, integerFr } from '@/lib/format';

const TopList = ({ title, rows, label }: { title: string; rows: { topic: string; count: number }[]; label: (id: string) => string }) => (
  <section className="card-surface p-5" aria-label={title}>
    <h2 className="font-bold text-ink-900">{title}</h2>
    <ul className="mt-4 space-y-3">
      {rows.map((r) => (
        <li key={r.topic}>
          <span className="flex justify-between text-sm"><span className="text-slate-600">{label(r.topic)}</span><span className="font-semibold text-ink-900">{r.count} étudiant(s)</span></span>
          <progress className="progress progress-primary h-2 w-full" value={r.count} max={rows[0]?.count ?? 1} aria-label={label(r.topic)} />
        </li>
      ))}
    </ul>
  </section>
);

export const AdminStatsPage = () => {
  const { sessions, offers, wants, listings, topics } = useAppData();
  const label = (id: string) => topics.find((t) => t.id === id)?.label ?? id;
  const hours = adminStats.monthly.reduce((h, m) => h + m.hours, 0);
  const demanded = topTopics([...peers.map((p) => p.wants), wants, ...listings.filter((l) => l.kind === 'request').map((l) => l.student.wants)]);
  const taught = topTopics([...peers.map((p) => p.offers), offers]);

  return (
    <>
      <PageHeader title="Statistiques" subtitle="Indicateurs d'activité et de qualité de la plateforme." />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5">
        <KpiCard icon={Users} value={integerFr(adminStats.studentsCount)} label="Étudiants inscrits" tone="violet" />
        <KpiCard icon={CalendarCheck} value={integerFr(adminStats.sessionsDone)} label="Séances réalisées" tone="sky" />
        <KpiCard icon={Clock3} value={`${integerFr(hours)} h`} label="Heures de tutorat" tone="emerald" />
        <KpiCard icon={CheckCircle2} value={`${successRate(sessions)} %`} label="Taux de réussite des échanges" tone="amber" />
        <KpiCard icon={Smile} value={`${decimalFr(adminStats.globalRating)} / 5`} label="Satisfaction des utilisateurs" tone="violet" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <TopList title="Compétences les plus recherchées" rows={demanded} label={label} />
        <TopList title="Compétences les plus enseignées" rows={taught} label={label} />
      </div>
    </>
  );
};
