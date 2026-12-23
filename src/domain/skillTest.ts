export const QUESTION_COUNT = 15;
export const CHOICE_COUNT = 4;
export const PASS_COUNT = 12;
export const TEST_SECONDS = 600;
export const TESTS_PER_DAY = 5;
export const NO_ANSWER = -1;

/** Ce que voit l'étudiant : jamais les bonnes réponses. */
export interface Question { prompt: string; choices: string[] }

export interface OpenTest { questions: Question[]; seconds: number }

export interface TestResult { correct: number; total: number; passed: boolean }

export const gradeTest = (questions: { answer: number }[], answers: number[]): TestResult => {
  const correct = questions.filter((q, i) => q.answer === answers[i]).length;
  return { correct, total: questions.length, passed: correct >= PASS_COUNT };
};
