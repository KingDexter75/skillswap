import { Check, Eye, ShieldCheck, X } from 'lucide-react';
import type { ResourceItem } from '@/types/skillswap';
import { publishReward } from '@/domain/rewards';
import { useAppData } from '@/context/AppData';
import { useToast } from '@/components/ui/Toast';

export const ModerationQueue = ({ onPreview }: { onPreview: (resource: ResourceItem) => void }) => {
  const { resources, dispatch } = useAppData();
  const { notify } = useToast();
  const pending = resources.filter((r) => r.status === 'pending');

  const review = (id: string, title: string, approve: boolean, reward: number) => {
    void dispatch({ type: 'resource/review', id, approve }).then((ok) => {
      if (ok) notify(approve ? `« ${title} » validée : ${reward} SkillCoins versés à l'auteur.` : `« ${title} » refusée : aucun point versé.`, approve ? 'success' : 'info');
    });
  };

  return (
    <section className="card-surface mb-6 p-5" aria-labelledby="moderation-title">
      <h2 id="moderation-title" className="flex items-center gap-2 font-bold text-ink-900"><ShieldCheck className="size-5 text-brand-700" aria-hidden="true" /> À valider ({pending.length})</h2>
      <p className="text-sm text-slate-500">Les documents nouveaux sont publiés automatiquement. Seuls les cas douteux arrivent ici, sans points versés avant votre accord.</p>
      {pending.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">Aucune ressource en attente.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {pending.map((r) => {
            const reward = publishReward(r.pages);
            return (
              <li key={r.id} className="flex flex-col gap-3 rounded-xl border border-base-300 p-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink-900">{r.title}</p>
                  <p className="text-xs text-slate-500">{r.author} · {r.fileType} · {r.pages} page(s) · gain si validée : {reward} SkillCoins</p>
                  {r.note && <p className="mt-1 text-xs font-medium text-amber-700">{r.note}</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => onPreview(r)} aria-label={`Aperçu de ${r.title}`}><Eye className="size-4" aria-hidden="true" /> Aperçu</button>
                  <button type="button" className="btn btn-ghost btn-sm text-error" onClick={() => review(r.id, r.title, false, reward)}><X className="size-4" aria-hidden="true" /> Refuser</button>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => review(r.id, r.title, true, reward)}><Check className="size-4" aria-hidden="true" /> Valider</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
