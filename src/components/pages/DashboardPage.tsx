import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Coins,
  FileUp,
  Hand,
  HelpCircle,
  Megaphone,
  MonitorPlay,
  Search,
  Sparkles,
  Star,
  type LucideIcon,
} from 'lucide-react';
import type { AppRoute } from '@/types/skillswap';
import { inGroup } from '@/domain/sessionFlow';
import { useMatching } from '@/hooks/useMatching';
import { useWallet } from '@/hooks/useWallet';
import { useProfileStats } from '@/hooks/useProfileStats';
import { useAppData } from '@/context/AppData';
import { KpiCard } from '@/components/ui/KpiCard';
import { SessionCard } from '@/components/ui/SessionCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { Avatar } from '@/components/ui/Avatar';
import { SessionDetailsModal } from '@/components/modals/SessionDetailsModal';
import { OfferModal } from '@/components/modals/OfferModal';
import { AddResourceModal } from '@/components/modals/AddResourceModal';
import { useSimulatedLoading } from '@/hooks/useSimulatedLoading';
import { decimalFr, integerFr, shortDate } from '@/lib/format';

interface QuickAction {
  label: string;
  description: string;
  icon: LucideIcon;
  tone: string;
  onClick: () => void;
}

export const DashboardPage = ({ navigate }: { navigate: (route: AppRoute) => void }) => {
  const { sessions, offers, wants, profile, notifications } = useAppData();
  const stats = useProfileStats();
  const wallet = useWallet();
  const { matches } = useMatching();
  const loading = useSimulatedLoading('dashboard');
  const [selected, setSelected] = useState<string | null>(null);
  const [quickKind, setQuickKind] = useState<'offer' | 'request' | null>(null);
  const [resourceOpen, setResourceOpen] = useState(false);

  const upcoming = useMemo(
    () => sessions.filter((s) => inGroup(s.status, 'upcoming')).sort((a, b) => a.date.localeCompare(b.date)),
    [sessions],
  );
  const recommendations = matches.slice(0, 3);

  const actions: QuickAction[] = [
    { label: 'Publier une offre de tutorat', description: 'Partagez une compétence', icon: Megaphone, tone: 'bg-brand-100 text-brand-700', onClick: () => setQuickKind('offer') },
    { label: "Créer une demande d'aide", description: 'Trouvez un tuteur', icon: HelpCircle, tone: 'bg-sky-100 text-sky-700', onClick: () => setQuickKind('request') },
    { label: 'Rechercher un étudiant', description: 'Par matière ou niveau', icon: Search, tone: 'bg-emerald-100 text-emerald-700', onClick: () => navigate('matching') },
    { label: 'Publier une formation', description: 'Vidéos de 10 min max', icon: MonitorPlay, tone: 'bg-rose-100 text-rose-700', onClick: () => navigate('course-new') },
    { label: 'Déposer une ressource', description: 'PDF, DOCX, PPTX', icon: FileUp, tone: 'bg-amber-100 text-amber-700', onClick: () => setResourceOpen(true) },
  ];

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-ink-900 sm:text-[28px]">
            Bonjour, {profile.fullName.split(' ')[0]} !
            <Hand className="size-7 -rotate-12 text-amber-500" aria-hidden="true" />
          </h1>
          <p className="mt-1 text-sm text-slate-500">Voici un aperçu de votre activité sur SkillSwap.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => navigate('matching')}>
          <Sparkles className="size-4" aria-hidden="true" /> Trouver un partenaire
        </button>
      </div>

      <section aria-label="Indicateurs clés" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={Coins} value={integerFr(wallet.balance)} label="SkillCoins" tone="violet" hint={`+${integerFr(wallet.earned)} gagnés · -${integerFr(wallet.spent)} dépensés`} />
        <KpiCard icon={CalendarDays} value={String(upcoming.length)} label="Séances à venir" tone="sky" hint={upcoming[0] ? `Prochaine : ${shortDate(upcoming[0].date)}` : 'Aucune prévue'} />
        <KpiCard icon={BookOpen} value={String(offers.length + wants.length)} label="Compétences" tone="emerald" hint={`${offers.length} proposées · ${wants.length} recherchées`} />
        <KpiCard icon={Star} value={stats.reviewsCount ? decimalFr(stats.rating) : '—'} label="Note moyenne" tone="amber" hint={`${stats.reviewsCount} avis`} />
      </section>

      <section aria-labelledby="quick-actions-title" className="mt-8">
        <h2 id="quick-actions-title" className="mb-4 text-lg font-bold text-ink-900">Actions rapides</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
          {actions.map(({ label, description, icon: Icon, tone, onClick }) => (
            <button key={label} type="button" onClick={onClick} className="card-surface group flex items-center gap-4 p-4 text-left transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift">
              <span className={`grid size-12 shrink-0 place-items-center rounded-xl ${tone}`}>
                <Icon className="size-6" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-ink-900">{label}</span>
                <span className="block text-xs text-slate-500">{description}</span>
              </span>
              <ArrowRight className="size-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-700" aria-hidden="true" />
            </button>
          ))}
        </div>
      </section>

      <div className="mt-8 grid gap-6 xl:grid-cols-3">
        <section aria-labelledby="upcoming-title" className="xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="upcoming-title" className="text-lg font-bold text-ink-900">Sessions à venir</h2>
            <button type="button" className="btn btn-ghost btn-sm text-brand-700" onClick={() => navigate('sessions')}>
              Voir tout <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          </div>
          {loading ? (
            <ListSkeleton count={3} lines={1} />
          ) : upcoming.length === 0 ? (
            <EmptyState icon={CalendarDays} title="Aucune session prévue" description="Planifiez votre première session pour commencer à échanger." action={<button type="button" className="btn btn-primary btn-sm" onClick={() => navigate('matching')}>Trouver un partenaire</button>} />
          ) : (
            <div className="space-y-3">
              {upcoming.slice(0, 3).map((s) => <SessionCard key={s.id} session={s} onDetails={(s) => setSelected(s.id)} />)}
            </div>
          )}
        </section>

        <section aria-labelledby="reco-title">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="reco-title" className="text-lg font-bold text-ink-900">Recommandés pour vous</h2>
          </div>
          <div className="card-surface divide-y divide-base-300">
            {recommendations.map(({ student, score }) => (
              <div key={student.id} className="flex items-center gap-3 p-4">
                <Avatar initials={student.initials} size="sm" online={student.availability === 'Disponible'} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink-900">{student.shortName}</p>
                  <p className="truncate text-xs text-slate-500">{student.offers.map((s) => s.name).join(', ')}</p>
                </div>
                <span className="badge badge-sm border-0 bg-emerald-50 font-semibold text-emerald-700">{score} %</span>
              </div>
            ))}
            <div className="p-3">
              <button type="button" className="btn btn-ghost btn-sm w-full text-brand-700" onClick={() => navigate('matching')}>
                Voir tous les matchings
              </button>
            </div>
          </div>
          <h2 className="mb-4 mt-6 text-lg font-bold text-ink-900">Notifications</h2>
          <ul className="card-surface divide-y divide-base-300">
            {notifications.slice(0, 3).map((n) => (
              <li key={n.id} className="p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-ink-900">{n.title}{!n.read && <span className="size-2 rounded-full bg-brand-600" aria-label="non lue" />}</p>
                <p className="text-xs text-slate-500">{n.body}</p>
              </li>
            ))}
            {notifications.length === 0 && <li className="p-4 text-sm text-slate-500">Aucune notification.</li>}
          </ul>
        </section>
      </div>

      <SessionDetailsModal sessionId={selected} onClose={() => setSelected(null)} />
      {quickKind && <OfferModal kind={quickKind} onClose={() => setQuickKind(null)} />}
      <AddResourceModal open={resourceOpen} onClose={() => setResourceOpen(false)} />
    </>
  );
};
