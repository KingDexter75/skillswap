import { useCallback, useState } from 'react';
import type { Skill } from '@/types/skillswap';
import { useAppData } from '@/context/AppData';
import { PASS_COUNT, QUESTION_COUNT, TEST_SECONDS, TESTS_PER_DAY, type OpenTest, type TestResult } from '@/domain/skillTest';
import { startTest } from '@/lib/api';
import { Modal } from '@/components/ui/Modal';
import { MAX_EXITS, TestRunner } from './TestRunner';

const RULES = [
  `${QUESTION_COUNT} questions rédigées par une IA pour votre niveau, une seule bonne réponse à chaque fois.`,
  `${TEST_SECONDS / 60} minutes en tout. À la fin du temps, vos réponses sont envoyées telles quelles.`,
  `${PASS_COUNT} bonnes réponses sur ${QUESTION_COUNT} suffisent pour être certifié et proposé comme formateur.`,
  `Copie et captures d'écran interdites : quitter la page masque les questions, et la ${MAX_EXITS}e sortie termine le test.`,
  `${TESTS_PER_DAY} tests au plus par 24 heures, avec de nouvelles questions à chaque fois.`,
];

const Result = ({ skill, result }: { skill: Skill; result: TestResult }) => (
  <div role="status" className={result.passed ? 'rounded-xl bg-emerald-50 p-4 text-emerald-800' : 'rounded-xl bg-red-50 p-4 text-red-800'}>
    <p className="font-bold">{result.passed ? 'Test réussi' : 'Test non réussi'} : {result.correct} / {result.total} bonnes réponses.</p>
    <p className="mt-1 text-sm">
      {result.passed
        ? `Vous êtes jugé compétent pour enseigner « ${skill.name} », niveau ${skill.level}. Les autres étudiants peuvent maintenant vous trouver.`
        : `Il en fallait ${PASS_COUNT}. La compétence reste sur votre profil, mais elle n'est pas proposée aux autres étudiants.`}
    </p>
  </div>
);

export const SkillTestModal = ({ skill, onClose }: { skill: Skill; onClose: () => void }) => {
  const { refresh } = useAppData();
  const [test, setTest] = useState<OpenTest | null>(null);
  const [result, setResult] = useState<TestResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const start = async () => {
    setLoading(true);
    setError('');
    await startTest(skill.id).then(setTest, (problem: Error) => setError(problem.message));
    setLoading(false);
  };
  const done = useCallback((graded: TestResult) => { setTest(null); setResult(graded); void refresh(); }, [refresh]);
  const failed = useCallback((message: string) => { setTest(null); setError(message); }, []);

  if (test) return <TestRunner skillId={skill.id} title={`Test : ${skill.name}`} test={test} onDone={done} onFail={failed} />;
  return (
    <Modal
      open
      onClose={onClose}
      title={`Test : ${skill.name}`}
      description={`Niveau ${skill.level}`}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>{result ? 'Fermer' : 'Plus tard'}</button>
          {!result && <button type="button" className="btn btn-primary" disabled={loading} onClick={() => void start()}>Commencer le test</button>}
        </>
      }
    >
      {result ? <Result skill={skill} result={result} /> : loading ? (
        <p className="flex items-center gap-3 py-6 text-sm text-slate-600" role="status"><span className="loading loading-spinner text-brand-700" aria-hidden="true" /> L'IA prépare vos {QUESTION_COUNT} questions. Cela peut prendre une minute ; le chronomètre ne démarre qu'après.</p>
      ) : (
        <ul className="list-disc space-y-2 pl-5 text-sm text-slate-600">{RULES.map((rule) => <li key={rule}>{rule}</li>)}</ul>
      )}
      {error && <p className="mt-4 text-sm font-medium text-error" role="alert">{error}</p>}
    </Modal>
  );
};
