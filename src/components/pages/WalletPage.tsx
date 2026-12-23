import { ArrowDownLeft, ArrowUpRight, Coins, FileUp, Gift, Info, MonitorPlay, Users, Wallet } from 'lucide-react';
import { MAX_PUBLISH_POINTS, POINTS_PER_PAGE, WELCOME_BONUS } from '@/domain/rewards';
import { STATUS_LABEL } from '@/domain/sessionFlow';
import { COINS_PER_HOUR, engagedSessions, sessionCost, type TransactionKind } from '@/domain/wallet';
import { useAppData } from '@/context/AppData';
import { ME } from '@/lib/me';
import { useWallet } from '@/hooks/useWallet';
import { PageHeader } from '@/components/ui/PageHeader';
import { KpiCard } from '@/components/ui/KpiCard';
import { Pager, usePager } from '@/components/ui/Pager';
import { EmptyState } from '@/components/ui/EmptyState';
import { coins, cx, integerFr, shortDate } from '@/lib/format';

const EARN = [
  { icon: Gift, title: 'Inscription', text: `${WELCOME_BONUS} SkillCoins offerts à la création du compte.` },
  { icon: FileUp, title: 'Publier une ressource', text: `${POINTS_PER_PAGE} par page, ${MAX_PUBLISH_POINTS} maximum, si le document n’existe pas déjà sur la plateforme.` },
  { icon: MonitorPlay, title: 'Publier une formation', text: '1 par minute de vidéo à chaque achat, puis autant quand un étudiant regarde une vidéo en entier pour la première fois.' },
  { icon: Users, title: 'Échanger des compétences', text: `${COINS_PER_HOUR} par heure enseignée, après validation des deux participants.` },
];

const SOURCE: Record<TransactionKind, string> = { session: 'Séance', welcome: 'Bienvenue', publish: 'Publication', purchase: 'Achat', view: 'Vidéo vue', withdraw: 'Retrait' };

export const WalletPage = () => {
  const { sessions, ledger } = useAppData();
  const { available, reserved, earned, spent, history } = useWallet();
  const { shown, ...pager } = usePager([...history].sort((a, b) => b.date.localeCompare(a.date)), 10);
  return (
    <>
      <PageHeader title="Portefeuille SkillCoins" subtitle={`1 heure enseignée = ${COINS_PER_HOUR} SkillCoins gagnés, 1 heure apprise = ${COINS_PER_HOUR} SkillCoins dépensés.`} />

      <section aria-label="Solde" className="grid gap-4 sm:grid-cols-3">
        <KpiCard icon={Wallet} value={integerFr(available)} label="SkillCoins disponibles" tone="violet" hint={reserved > 0 ? `${integerFr(reserved)} réservés à vos séances` : undefined} />
        <KpiCard icon={ArrowDownLeft} value={`+${integerFr(earned)}`} label="SkillCoins gagnés" tone="emerald" />
        <KpiCard icon={ArrowUpRight} value={integerFr(spent)} label="SkillCoins dépensés" tone="amber" />
      </section>

      {reserved > 0 && (
        <section className="card-surface mt-4 p-4 text-sm" aria-labelledby="reserved-title">
          <h2 id="reserved-title" className="font-bold text-ink-900">{coins(reserved)} réservés</h2>
          <p className="text-slate-600">Ils paieront ces séances une fois validées par les deux participants. Annuler une séance pas encore commencée les libère.</p>
          <ul className="mt-2 list-disc pl-5 text-ink-900">
            {engagedSessions(sessions, ledger, ME).map((s) => <li key={s.id}>{s.subject} avec {s.partnerName}, {shortDate(s.date)} ({STATUS_LABEL[s.status].toLowerCase()}) : {coins(sessionCost(s.hours, s.rate))}</li>)}
          </ul>
        </section>
      )}

      <p className="mt-4 flex items-start gap-2 rounded-xl border border-brand-200 bg-brand-50 p-3 text-sm text-brand-800">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        Les SkillCoins ne sont pas de l'argent réel. Chaque opération (séance validée, ressource validée ou achetée, formation achetée, vidéo vue) n'est payée qu'une seule fois, et l'historique ne peut pas être modifié.
      </p>

      <section className="mt-6" aria-labelledby="earn-title">
        <h2 id="earn-title" className="mb-3 text-lg font-bold text-ink-900">Comment gagner des SkillCoins</h2>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {EARN.map(({ icon: Icon, title, text }) => (
            <li key={title} className="card-surface p-4">
              <Icon className="size-5 text-brand-700" aria-hidden="true" />
              <p className="mt-2 font-semibold text-ink-900">{title}</p>
              <p className="text-sm text-slate-500">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="card-surface mt-6 overflow-hidden" aria-labelledby="history-title">
        <h2 id="history-title" className="border-b border-base-300 px-5 py-4 text-lg font-bold text-ink-900">Historique des transactions</h2>
        {history.length === 0 ? (
          <div className="p-5"><EmptyState icon={Coins} title="Aucune transaction" description="Vos SkillCoins apparaîtront ici après votre première séance validée." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table table-cards">
              <thead>
                <tr className="text-slate-500"><th>Date</th><th>Opération</th><th className="hidden sm:table-cell">Source</th><th className="text-right">Montant</th></tr>
              </thead>
              <tbody>
                {shown.map((t) => (
                  <tr key={t.id}>
                    <td data-label="Date" className="whitespace-nowrap text-sm">{shortDate(t.date)}</td>
                    <td className="font-medium text-ink-900">{t.label}</td>
                    <td data-label="Source" className="hidden sm:table-cell"><span className="badge badge-sm border-0 bg-base-200 text-slate-600">{SOURCE[t.kind]}</span></td>
                    <td data-label="Montant" className={cx('text-right font-bold', t.amount > 0 ? 'text-success' : 'text-error')}>
                      {t.amount > 0 ? '+' : ''}{coins(t.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager {...pager} />
      </section>
    </>
  );
};
