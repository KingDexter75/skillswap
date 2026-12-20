import { ArrowDownLeft, ArrowUpRight, Coins, Info, Wallet } from 'lucide-react';
import { COINS_PER_HOUR } from '@/domain/wallet';
import { useWallet } from '@/hooks/useWallet';
import { PageHeader } from '@/components/ui/PageHeader';
import { KpiCard } from '@/components/ui/KpiCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { coins, cx, integerFr, shortDate } from '@/lib/format';

export const WalletPage = () => {
  const { balance, earned, spent, history } = useWallet();
  return (
    <>
      <PageHeader title="Portefeuille SkillCoins" subtitle={`1 heure enseignée = ${COINS_PER_HOUR} SkillCoins gagnés, 1 heure apprise = ${COINS_PER_HOUR} SkillCoins dépensés.`} />

      <section aria-label="Solde" className="grid gap-4 sm:grid-cols-3">
        <KpiCard icon={Wallet} value={integerFr(balance)} label="SkillCoins disponibles" tone="violet" />
        <KpiCard icon={ArrowDownLeft} value={`+${integerFr(earned)}`} label="SkillCoins gagnés" tone="emerald" />
        <KpiCard icon={ArrowUpRight} value={`-${integerFr(spent)}`} label="SkillCoins dépensés" tone="amber" />
      </section>

      <p className="mt-4 flex items-start gap-2 rounded-xl border border-brand-200 bg-brand-50 p-3 text-sm text-brand-800">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        Les SkillCoins ne sont pas de l'argent réel. Ils ne sont transférés qu'après validation de la séance par les deux participants, une seule fois par séance, et l'historique ne peut pas être modifié.
      </p>

      <section className="card-surface mt-6 overflow-hidden" aria-labelledby="history-title">
        <h2 id="history-title" className="border-b border-base-300 px-5 py-4 text-lg font-bold text-ink-900">Historique des transactions</h2>
        {history.length === 0 ? (
          <div className="p-5"><EmptyState icon={Coins} title="Aucune transaction" description="Vos SkillCoins apparaîtront ici après votre première séance validée." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr className="text-slate-500"><th>Date</th><th>Opération</th><th className="hidden sm:table-cell">Séance</th><th className="text-right">Montant</th></tr>
              </thead>
              <tbody>
                {[...history].sort((a, b) => b.date.localeCompare(a.date)).map((t) => (
                  <tr key={t.id}>
                    <td className="whitespace-nowrap text-sm">{shortDate(t.date)}</td>
                    <td className="font-medium text-ink-900">{t.label}</td>
                    <td className="hidden text-xs text-slate-500 sm:table-cell">{t.sessionId}</td>
                    <td className={cx('text-right font-bold', t.amount > 0 ? 'text-success' : 'text-error')}>
                      {t.amount > 0 ? '+' : ''}{coins(t.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
};
