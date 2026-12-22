import { useState, type FormEvent } from 'react';
import type { Skill } from '@/types/skillswap';
import { gradeTest, testFor } from '@/domain/skillTest';
import { useAppData } from '@/context/AppData';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';

export const SkillTestModal = ({ skill, onClose }: { skill: Skill; onClose: () => void }) => {
  const { dispatch } = useAppData();
  const { notify } = useToast();
  const questions = testFor(skill.topic);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<ReturnType<typeof gradeTest> | null>(null);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const graded = gradeTest(skill.topic, answers);
    setResult(graded);
    void dispatch({ type: 'skill/evaluate', id: skill.id, answers }).then((ok) => {
      if (ok) notify(graded.passed ? `Compétence « ${skill.name} » évaluée.` : 'Test non réussi : vous pourrez le repasser.', graded.passed ? 'success' : 'info');
    });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`Test : ${skill.name}`}
      description="Un test réussi fait passer la compétence de « Non vérifiée » à « Évaluée »."
      size="lg"
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Fermer</button>
          {questions && !result && <button type="submit" form="skill-test-form" className="btn btn-primary">Valider mes réponses</button>}
        </>
      }
    >
      {!questions ? (
        <p className="text-sm text-slate-600">Aucun test automatique n'existe encore pour ce domaine. Vous pouvez demander une certification à un évaluateur une fois la compétence évaluée par un autre moyen.</p>
      ) : result ? (
        <div role="status" className={result.passed ? 'rounded-xl bg-emerald-50 p-4 text-emerald-800' : 'rounded-xl bg-red-50 p-4 text-red-800'}>
          <p className="font-bold">{result.passed ? 'Test réussi' : 'Test non réussi'} : {result.correct} / {result.total} bonnes réponses.</p>
          <p className="mt-1 text-sm">Un test automatique valide un niveau selon les critères de la plateforme, mais ne constitue pas un diplôme universitaire.</p>
        </div>
      ) : (
        <form id="skill-test-form" className="space-y-5" onSubmit={submit}>
          {questions.map((q, i) => (
            <fieldset key={q.id}>
              <legend className="mb-2 text-sm font-semibold text-ink-900">{i + 1}. {q.prompt}</legend>
              {q.choices ? (
                <div className="flex flex-wrap gap-4">
                  {q.choices.map((c) => (
                    <label key={c} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
                      <input type="radio" name={q.id} className="radio radio-primary radio-sm" checked={answers[q.id] === c} onChange={() => setAnswers({ ...answers, [q.id]: c })} />
                      <code>{c}</code>
                    </label>
                  ))}
                </div>
              ) : (
                <input className="input w-full" aria-label={`Réponse ${i + 1}`} value={answers[q.id] ?? ''} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} />
              )}
            </fieldset>
          ))}
        </form>
      )}
    </Modal>
  );
};
