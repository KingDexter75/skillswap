import { useState, type FormEvent } from 'react';
import { Target } from 'lucide-react';
import type { Goals } from '@/types/admin';
import { useAppData } from '@/context/AppData';
import { useToast } from '@/components/ui/Toast';

const ITEMS: { key: keyof Goals; label: string }[] = [
  { key: 'teachHours', label: 'Heures à enseigner ce mois-ci' },
  { key: 'learnHours', label: 'Heures à apprendre ce mois-ci' },
];

export const GoalsCard = ({ goals, progress }: { goals: Goals; progress: Goals }) => {
  const { dispatch } = useAppData();
  const { notify } = useToast();
  const [draft, setDraft] = useState<Goals | null>(null);

  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!draft) return;
    setDraft(null);
    void dispatch({ type: 'goals/set', goals: draft }).then((ok) => { if (ok) notify('Objectifs mis à jour.'); else setDraft(draft); });
  };

  return (
    <section className="card-surface p-5" aria-labelledby="goals-title">
      <div className="flex items-center justify-between">
        <h2 id="goals-title" className="flex items-center gap-2 font-bold text-ink-900"><Target className="size-5 text-brand-700" aria-hidden="true" /> Objectifs personnels</h2>
        {!draft && <button type="button" className="btn btn-ghost btn-xs text-brand-700" onClick={() => setDraft(goals)}>Modifier</button>}
      </div>
      {draft ? (
        <form className="mt-4 space-y-3" onSubmit={save}>
          {ITEMS.map(({ key, label }) => (
            <label key={key} className="flex items-center justify-between gap-3 text-sm">
              {label}
              <input type="number" min={0} max={200} step={1} className="input input-sm w-20" value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: Number(e.target.value) })} />
            </label>
          ))}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDraft(null)}>Annuler</button>
            <button type="submit" className="btn btn-primary btn-sm">Enregistrer</button>
          </div>
        </form>
      ) : (
        <ul className="mt-4 space-y-4">
          {ITEMS.map(({ key, label }) => (
            <li key={key}>
              <span className="flex justify-between text-sm"><span className="text-slate-600">{label}</span><span className="font-semibold text-ink-900">{progress[key]} / {goals[key]} h</span></span>
              <progress className="progress progress-primary h-2 w-full" value={Math.min(progress[key], goals[key])} max={goals[key] || 1} aria-label={label} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
