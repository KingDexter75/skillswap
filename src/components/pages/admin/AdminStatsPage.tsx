import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CheckCircle2, ShieldCheck, Users } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { KpiCard } from '@/components/ui/KpiCard';
import { decimalFr, integerFr } from '@/lib/format';

const SUBJECT_DISTRIBUTION = [
  { subject: 'Informatique', sessions: 512 },
  { subject: 'Maths', sessions: 398 },
  { subject: 'Langues', sessions: 276 },
  { subject: 'Physique', sessions: 162 },
  { subject: 'Finance', sessions: 131 },
  { subject: 'Design', sessions: 84 },
];

export const AdminStatsPage = () => (
  <>
    <PageHeader title="Statistiques" subtitle="Indicateurs détaillés d'engagement." />
    <div className="grid gap-4 sm:grid-cols-3">
      <KpiCard icon={Users} value="68 %" label="Taux d'activité mensuel" tone="violet" />
      <KpiCard icon={CheckCircle2} value="94 %" label="Sessions honorées" tone="emerald" />
      <KpiCard icon={ShieldCheck} value={`${decimalFr(1.2)} h`} label="Durée moyenne d'une session" tone="sky" />
    </div>
    <section className="card-surface mt-6 p-5" aria-labelledby="dist-title">
      <h2 id="dist-title" className="text-lg font-bold text-ink-900">Sessions par matière</h2>
      <div className="mt-4 h-72" role="img" aria-label={SUBJECT_DISTRIBUTION.map((d) => `${d.subject} ${d.sessions}`).join(', ')}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={SUBJECT_DISTRIBUTION} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid stroke="#e2e8f0" strokeDasharray="4 4" vertical={false} />
            <XAxis dataKey="subject" tickLine={false} axisLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
            <YAxis tickLine={false} axisLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
            <Tooltip cursor={{ fill: '#f5f3ff' }} formatter={(v: number) => [integerFr(v), 'Sessions']} />
            <Bar dataKey="sessions" fill="#6D28D9" radius={[6, 6, 0, 0]} maxBarSize={48} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  </>
);
