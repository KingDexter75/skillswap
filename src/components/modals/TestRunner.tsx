import { useCallback, useEffect, useRef, useState } from 'react';
import { EyeOff, Timer } from 'lucide-react';
import { NO_ANSWER, type OpenTest, type TestResult } from '@/domain/skillTest';
import { useScreenGuard } from '@/hooks/useScreenGuard';
import { submitTest } from '@/lib/api';
import { cx } from '@/lib/format';

export const MAX_EXITS = 3;
const LAST_MINUTE = 60;

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

interface Props { skillId: string; title: string; test: OpenTest; onDone: (result: TestResult) => void; onFail: (message: string) => void }

export const TestRunner = ({ skillId, title, test, onDone, onFail }: Props) => {
  const { questions, seconds } = test;
  const dialog = useRef<HTMLDialogElement>(null);
  const deadline = useRef(Date.now() + seconds * 1000);
  const sent = useRef(false);
  const [left, setLeft] = useState(seconds);
  const [sending, setSending] = useState(false);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState(() => questions.map(() => NO_ANSWER));
  const { exits, hidden, resume } = useScreenGuard();
  const over = sending || left <= 0 || exits >= MAX_EXITS;
  const question = questions[index]!;
  const missing = answers.filter((a) => a === NO_ANSWER).length;

  const finish = useCallback(() => {
    if (sent.current) return;
    sent.current = true;
    setSending(true);
    submitTest(skillId, answers).then(onDone, (error: Error) => onFail(error.message));
  }, [answers, onDone, onFail, skillId]);

  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => {
    const timer = window.setInterval(() => setLeft(Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000))), 500);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => { if (over) finish(); }, [finish, over]);

  return (
    // Le navigateur finit par fermer la fenêtre si l'on insiste sur Échap : elle est rouverte, le temps continue de courir.
    <dialog ref={dialog} className="modal" aria-label={title} onCancel={(e) => e.preventDefault()} onClose={() => dialog.current?.showModal()}>
      <div className="modal-box max-w-2xl select-none rounded-xl border border-base-300 p-0 print:hidden">
        <div className="flex items-center justify-between gap-4 border-b border-base-300 px-6 py-4">
          <p className="font-bold text-ink-900">Question {index + 1} / {questions.length}</p>
          <p role="timer" aria-label="Temps restant" className={cx('flex items-center gap-2 font-bold tabular-nums', left <= LAST_MINUTE ? 'text-error' : 'text-brand-700')}><Timer className="size-5" aria-hidden="true" /> {clock(left)}</p>
        </div>
        <progress className="progress progress-primary block h-1 w-full rounded-none" value={index + 1} max={questions.length} aria-label="Avancement du test" />
        {over || hidden ? (
          <div className="grid min-h-72 place-content-center justify-items-center gap-3 p-6 text-center" role="alert">
            <EyeOff className="size-8 text-brand-700" aria-hidden="true" />
            <p className="font-bold text-ink-900">{over ? 'Test terminé, correction en cours…' : 'Questions masquées'}</p>
            {!over && <p className="max-w-md text-sm text-slate-600">Vous avez quitté le test ou tenté une capture ({exits} sur {MAX_EXITS}). À la {MAX_EXITS}e fois, il est envoyé tel quel. Le temps continue de courir.</p>}
            {!over && <button type="button" className="btn btn-primary" onClick={resume}>Reprendre le test</button>}
          </div>
        ) : (
          <fieldset className="min-h-72 p-6">
            <legend className="float-left mb-4 w-full whitespace-pre-wrap font-semibold text-ink-900">{question.prompt}</legend>
            {question.choices.map((choice, i) => (
              <label key={choice} className="clear-both mb-2 flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-base-300 p-3 text-sm hover:border-brand-200 has-checked:border-brand-600 has-checked:bg-brand-50">
                <input type="radio" name={`question-${index}`} className="radio radio-primary radio-sm" checked={answers[index] === i} onChange={() => setAnswers(answers.map((a, n) => (n === index ? i : a)))} />
                <span className="whitespace-pre-wrap">{choice}</span>
              </label>
            ))}
          </fieldset>
        )}
        <div className="flex flex-wrap items-center gap-2 border-t border-base-300 bg-base-200/60 px-6 py-4">
          <p className="mr-auto text-sm text-slate-600">{missing ? `${missing} sans réponse` : 'Toutes les réponses sont données'}</p>
          <button type="button" className="btn btn-ghost" disabled={over || hidden || index === 0} onClick={() => setIndex(index - 1)}>Précédente</button>
          {index < questions.length - 1
            ? <button type="button" className="btn btn-primary" disabled={over || hidden} onClick={() => setIndex(index + 1)}>Suivante</button>
            : <button type="button" className="btn btn-primary" disabled={over || hidden} onClick={finish}>Terminer le test</button>}
        </div>
      </div>
    </dialog>
  );
};
