import { useState, type FormEvent } from 'react';
import { CRITERIA, DEFAULT_WEIGHTS, validateWeights, weightsTotal, type Weights } from '@/domain/matching';
import { useAppData } from '@/context/AppData';
import { useToast } from '@/components/ui/Toast';
import { cx } from '@/lib/format';

export const WeightsForm = () => {
  const { weights, dispatch } = useAppData();
  const { notify } = useToast();
  const [draft, setDraft] = useState<Weights>(weights);
  const [error, setError] = useState('');
  const total = weightsTotal(draft);

  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const problem = validateWeights(draft);
    setError(problem ?? '');
    if (problem) return;
    void dispatch({ type: 'weights/set', weights: draft }).then((ok) => { if (ok) notify('Pondérations du matching enregistrées.'); });
  };

  return (
    <form className="card-surface max-w-2xl p-5" onSubmit={save} aria-labelledby="weights-title">
      <h2 id="weights-title" className="font-bold text-ink-900">Pondérations du matching</h2>
      <p className="text-sm text-slate-500">Le score de compatibilité est la somme pondérée de ces critères. Le total doit faire 100 %.</p>
      <div className="mt-4 space-y-3">
        {CRITERIA.map(({ id, label }) => (
          <label key={id} className="flex items-center justify-between gap-4 text-sm">
            <span className="font-medium text-ink-900">{label}</span>
            <span className="flex items-center gap-2">
              <input type="number" min={0} max={100} className="input input-sm w-20" value={draft[id]} onChange={(e) => setDraft({ ...draft, [id]: Number(e.target.value) })} aria-label={`${label} (%)`} />
              %
            </span>
          </label>
        ))}
      </div>
      <p className={cx('mt-4 text-sm font-semibold', total === 100 ? 'text-success' : 'text-error')}>Total : {total} %</p>
      {error && <p className="mt-1 text-sm text-error" role="alert">{error}</p>}
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" className="btn btn-ghost" onClick={() => setDraft(DEFAULT_WEIGHTS)}>Valeurs par défaut</button>
        <button type="submit" className="btn btn-primary">Enregistrer les pondérations</button>
      </div>
    </form>
  );
};
