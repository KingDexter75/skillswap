import { useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipProps } from 'recharts';
import { CalendarCheck, Coins, Flag, MessageSquareQuote, Star, UserPlus, Users, FileUp, type LucideIcon } from 'lucide-react';
import type { AdminActivity, AppRoute } from '@/types/skillswap';
import { adminStats } from '@/data/mockData';
import { PageHeader } from '@/components/ui/PageHeader';
import { KpiCard } from '@/components/ui/KpiCard';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { useSimulatedLoading } from '@/hooks/useSimulatedLoading';
import { cx, decimalFr, integerFr, relativeTime } from '@/lib/format';

const ACTIVITY_STYLE: Record<AdminActivity['type'], { icon: LucideIcon; tone: string }> = {
  signup: { icon: UserPlus, tone: 'bg-brand-100 text-brand-700' },
  session: { icon: CalendarCheck, tone: 'bg-emerald-100 text-emerald-700' },
  resource: { icon: FileUp, tone: 'bg-sky-100 text-sky-700' },
  report: { icon: Flag, tone: 'bg-red-100 text-red-700' },
  review: { icon: MessageSquareQuote, tone: 'bg-amber-100 text-amber-700' },
};

type Period = '4m' | '6m';

const ChartTooltip = ({ active, payload, label }: TooltipProps<number, string>) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-base-300 bg-base-100 px-3 py-2 text-xs shadow-lift">
      <p className="font-bold text-ink-900">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey as string} className="mt-0.5 flex items-center gap-1.5 text-slate-600">
          <span className="size-2 rounded-full" style={{ background: p.color }} aria-hidden="true" />
          {p.dataKey === 'sessions' ? 'Séances' : 'Heures de tutorat'} : <strong className="text-ink-900">{integerFr(Number(p.value))}</strong>
        </p>
      ))}
    </div>
  );
};

export const AdminDashboardPage = ({ navigate }: { navigate: (route: AppRoute) => void }) => {
  const [period, setPeriod] = useState<Period>('6m');
  const loading = useSimulatedLoading('admin-dashboard', 500);
  const data = period === '4m' ? adminStats.monthly.slice(0, 4) : adminStats.monthly;
  const total = data.reduce((s, m) => s + m.sessions, 0);

  return (
    <>
      <PageHeader title="Tableau de bord administrateur" subtitle="Vue d'ensemble de l'activité de la plateforme SkillSwap." />

      <section aria-label="Indicateurs clés" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <KpiCard icon={Users} value={integerFr(adminStats.studentsCount)} label="Étudiants inscrits" trend={`+${decimalFr(adminStats.studentsTrend)} %`} hint=" vs mois dernier" />
        <KpiCard icon={CalendarCheck} value={integerFr(adminStats.sessionsDone)} label="Sessions réalisées" tone="sky" trend={`+${decimalFr(adminStats.sessionsTrend)} %`} hint=" vs mois dernier" />
        <KpiCard icon={Coins} value={integerFr(adminStats.coinsExchanged)} label="SkillCoins échangés" tone="emerald" trend={`+${decimalFr(adminStats.coinsTrend)} %`} hint=" vs mois dernier" />
        <KpiCard icon={Star} value={`${decimalFr(adminStats.globalRating)} / 5`} label="Note globale" tone="amber" trend={`+${decimalFr(adminStats.ratingTrend)}`} hint=" vs mois dernier" />
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <section className="card-surface p-5 xl:col-span-2" aria-labelledby="chart-title">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="chart-title" className="text-lg font-bold text-ink-900">Évolution des sessions</h2>
              <p className="text-sm text-slate-500">{integerFr(total)} sessions sur la période ({data[0]?.month} à {data[data.length - 1]?.month})</p>
            </div>
            <div className="join" role="group" aria-label="Période">
              <button type="button" className={cx('btn join-item btn-sm', period === '4m' ? 'btn-primary' : 'btn-ghost border-base-300')} onClick={() => setPeriod('4m')} aria-pressed={period === '4m'}>Juil. – Oct.</button>
              <button type="button" className={cx('btn join-item btn-sm', period === '6m' ? 'btn-primary' : 'btn-ghost border-base-300')} onClick={() => setPeriod('6m')} aria-pressed={period === '6m'}>Juil. – Déc.</button>
            </div>
          </div>
          <div className="mt-4 flex gap-4 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-brand-700" aria-hidden="true" />Sessions</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-amber-500" aria-hidden="true" />Heures de tutorat</span>
          </div>
          <div className="mt-2 h-72" role="img" aria-label={`Graphique : ${data.map((m) => `${m.month} ${m.sessions} sessions`).join(', ')}`}>
            {loading ? (
              <div className="skeleton h-full w-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gSessions" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#5B21B6" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="#5B21B6" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gCredits" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#F59E0B" stopOpacity={0.18} />
                      <stop offset="100%" stopColor="#F59E0B" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#e2e8f0" strokeDasharray="4 4" vertical={false} />
                  <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                  <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#c4b5fd', strokeDasharray: '4 4' }} />
                  <Area type="monotone" dataKey="hours" stroke="#F59E0B" strokeWidth={2} fill="url(#gCredits)" />
                  <Area type="monotone" dataKey="sessions" stroke="#5B21B6" strokeWidth={2.5} fill="url(#gSessions)" activeDot={{ r: 5 }} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="card-surface flex flex-col p-5" aria-labelledby="activity-title">
          <div className="flex items-center justify-between">
            <h2 id="activity-title" className="text-lg font-bold text-ink-900">Activités récentes</h2>
            <span className="badge badge-sm gap-1 border-0 bg-emerald-50 font-semibold text-emerald-700">
              <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" aria-hidden="true" /> En direct
            </span>
          </div>
          {loading ? (
            <div className="mt-4 space-y-3"><CardSkeleton lines={1} /><CardSkeleton lines={1} /></div>
          ) : (
            <ol className="mt-4 flex-1 space-y-4">
              {adminStats.activities.map((a) => {
                const style = ACTIVITY_STYLE[a.type];
                const Icon = style.icon;
                return (
                  <li key={a.id} className="flex gap-3">
                    <span className={cx('grid size-9 shrink-0 place-items-center rounded-lg', style.tone)}>
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink-900">{a.message}</p>
                      <p className="truncate text-xs text-slate-500">{a.actor}</p>
                    </div>
                    <time className="shrink-0 text-xs text-slate-500">{relativeTime(a.minutesAgo)}</time>
                  </li>
                );
              })}
            </ol>
          )}
          <button type="button" className="btn btn-ghost btn-sm mt-4 text-brand-700" onClick={() => navigate('admin-reports')}>
            Voir les signalements
          </button>
        </section>
      </div>
    </>
  );
};
