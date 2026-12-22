import { CalendarCheck, CheckCircle2, Clock3, Smile, Users } from 'lucide-react';
import { topTopics } from '@/domain/stats';
import { useAppData } from '@/context/AppData';
import { PageHeader } from '@/components/ui/PageHeader';
import { KpiCard } from '@/components/ui/KpiCard';
import { decimalFr, integerFr } from '@/lib/format';
import type { WebVital } from '@/types/admin';

// Seuils « bon » et « à améliorer » publiés par Google (web.dev/vitals).
const VITALS: Record<WebVital['name'], { label: string; good: number; poor: number; show: (v: number) => string }> = {
  LCP: { label: 'Affichage du contenu principal', good: 2500, poor: 4000, show: (v) => `${decimalFr(v / 1000)} s` },
  INP: { label: 'Réaction aux clics', good: 200, poor: 500, show: (v) => `${integerFr(Math.round(v))} ms` },
  CLS: { label: 'Stabilité de la page', good: 0.1, poor: 0.25, show: (v) => v.toLocaleString('fr-FR', { maximumFractionDigits: 3 }) },
};

const SpeedPanel = ({ vitals }: { vitals: WebVital[] }) => (
  <section className="card-surface mt-6 p-5" aria-labelledby="speed-title">
    <h2 id="speed-title" className="font-bold text-ink-900">Vitesse ressentie par les visiteurs</h2>
    <p className="text-sm text-slate-500">Mesures anonymes des 30 derniers jours : trois visites sur quatre font au moins aussi bien.</p>
    {vitals.length === 0 && <p className="mt-4 text-sm text-slate-500">Aucune mesure pour l'instant.</p>}
    <dl className="mt-4 grid gap-4 sm:grid-cols-3">
      {vitals.map(({ name, p75, visits }) => {
        const { label, good, poor, show } = VITALS[name];
        const [verdict, tone] = p75 <= good ? ['Bon', 'text-success'] : p75 <= poor ? ['À améliorer', 'text-warning'] : ['Mauvais', 'text-error'];
        return (
          <div key={name}>
            <dt className="text-sm text-slate-500">{label} ({name})</dt>
            <dd className="text-xl font-extrabold text-ink-900">{show(p75)} <span className={`text-sm ${tone}`}>{verdict}</span></dd>
            <dd className="text-xs text-slate-500">{integerFr(visits)} visite(s)</dd>
          </div>
        );
      })}
    </dl>
  </section>
);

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
  const { peers, stats, topics } = useAppData();
  if (!stats) return null;
  const label = (id: string) => topics.find((t) => t.id === id)?.label ?? id;
  const hours = stats.monthly.reduce((h, m) => h + m.hours, 0);
  const demanded = topTopics(peers.map((p) => p.wants));
  const taught = topTopics(peers.map((p) => p.offers));

  return (
    <>
      <PageHeader title="Statistiques" subtitle="Indicateurs d'activité et de qualité de la plateforme." />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5">
        <KpiCard icon={Users} value={integerFr(stats.studentsCount)} label="Étudiants inscrits" tone="violet" />
        <KpiCard icon={CalendarCheck} value={integerFr(stats.sessionsDone)} label="Séances réalisées" tone="sky" />
        <KpiCard icon={Clock3} value={`${integerFr(hours)} h`} label="Heures de tutorat" tone="emerald" />
        <KpiCard icon={CheckCircle2} value={`${stats.successRate} %`} label="Taux de réussite des échanges" tone="amber" />
        <KpiCard icon={Smile} value={`${decimalFr(stats.globalRating)} / 5`} label="Satisfaction des utilisateurs" tone="violet" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <TopList title="Compétences les plus recherchées" rows={demanded} label={label} />
        <TopList title="Compétences les plus enseignées" rows={taught} label={label} />
      </div>
      <SpeedPanel vitals={stats.vitals} />
    </>
  );
};
