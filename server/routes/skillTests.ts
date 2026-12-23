import { CHOICE_COUNT, gradeTest, NO_ANSWER, QUESTION_COUNT, TEST_SECONDS, TESTS_PER_DAY, type OpenTest } from '@/domain/skillTest';
import { one, transaction, type Db } from '../db';
import { account, body, fail, integer, param, type Context } from '../http';
import { notifyUser } from '../ledger';
import type { GradedQuestion, Subject } from '../questions';

interface Test extends Subject { id: number; questions: GradedQuestion[]; seconds: number }

// Le temps d'acheminer les réponses envoyées à la dernière seconde sur un réseau lent.
const GRACE_SECONDS = 15;

const openTest = (db: Db, skillId: string, me: string, grace: number) =>
  one<Test>(db, `
    SELECT id, name, topic, level, questions, $3 - extract(epoch FROM now() - started_at)::int AS seconds FROM skill_tests
    WHERE skill_id = $1 AND user_id = $2 AND score IS NULL AND started_at > now() - make_interval(secs => $3 + $4) ORDER BY id DESC LIMIT 1 FOR UPDATE`, [skillId, me, TEST_SECONDS, grace]);

const visible = ({ questions, seconds }: Pick<Test, 'questions' | 'seconds'>): OpenTest => ({ questions: questions.map(({ prompt, choices }) => ({ prompt, choices })), seconds });

/** Réserve un essai avant d'appeler l'IA : chaque appel est payant, même si l'étudiant ferme la page. */
const reserve = async (db: Db, skillId: string, me: string, s: Subject): Promise<number> => {
  await db.query(`DELETE FROM skill_tests WHERE skill_id = $1 AND started_at IS NULL AND created_at < now() - interval '3 minutes'`, [skillId]);
  const row = await one<{ id: number }>(db, `
    INSERT INTO skill_tests (skill_id, user_id, name, topic, level) SELECT $1, $2, $3, $4, $5
    WHERE (SELECT count(*) FROM skill_tests WHERE user_id = $2 AND created_at > now() - interval '1 day') < $6 RETURNING id`, [skillId, me, s.name, s.topic, s.level, TESTS_PER_DAY]);
  if (!row) throw fail(429, `Vous avez déjà passé ${TESTS_PER_DAY} tests en 24 heures. Réessayez demain.`);
  return row.id;
};

export const skillTestRoutes = ({ app, pool, askQuestions }: Context) => {
  app.post('/api/skills/:id/test', async (request): Promise<OpenTest> => {
    const [me, skillId] = [account(request).id, param(request)];
    const skill = await one<Subject & { label: string }>(pool, `
      SELECT s.name, s.topic, s.level, t.label FROM skills s JOIN topics t ON t.id = s.topic
      WHERE s.id = $1 AND s.user_id = $2 AND s.list = 'offers' AND s.validation = 'declared'`, [skillId, me]);
    if (!skill) throw fail(404, 'Aucun test à passer pour cette compétence.');
    // Recharger la page rend le même test, avec le temps qui reste.
    const current = await openTest(pool, skillId, me, 0);
    if (current && current.name === skill.name && current.topic === skill.topic && current.level === skill.level) return visible(current);
    if (!askQuestions) throw fail(503, 'Le test n’est pas encore disponible : la clé de l’IA manque sur le serveur.');
    const id = await reserve(pool, skillId, me, skill);
    try {
      const questions = await askQuestions({ name: skill.name, topic: skill.label, level: skill.level });
      await pool.query('UPDATE skill_tests SET questions = $2, started_at = now() WHERE id = $1', [id, JSON.stringify(questions)]);
      return visible({ questions, seconds: TEST_SECONDS });
    } catch (error) {
      request.log.error(error);
      await pool.query('DELETE FROM skill_tests WHERE id = $1', [id]);
      throw fail(503, 'Le test n’a pas pu être préparé. Réessayez dans un instant.');
    }
  });

  const answers = { type: 'array', minItems: QUESTION_COUNT, maxItems: QUESTION_COUNT, items: integer(NO_ANSWER, CHOICE_COUNT - 1) };
  app.post<{ Body: { answers: number[] } }>('/api/skills/:id/test/answers', body({ answers }), async (request) => transaction(pool, async (db) => {
    const [me, skillId] = [account(request).id, param(request)];
    const test = await openTest(db, skillId, me, GRACE_SECONDS);
    if (!test) throw fail(409, 'Ce test est terminé ou son temps est écoulé.');
    const result = gradeTest(test.questions, request.body.answers);
    await db.query('UPDATE skill_tests SET score = $2 WHERE id = $1', [test.id, result.correct]);
    // La compétence doit être restée celle du test : sinon, un test facile validerait un niveau plus élevé.
    if (result.passed) {
      await db.query(`UPDATE skills SET validation = 'certified' WHERE id = $1 AND name = $2 AND topic = $3 AND level = $4`, [skillId, test.name, test.topic, test.level]);
      await notifyUser(db, me, 'system', 'Compétence certifiée', `« ${test.name} », niveau ${test.level} : ${result.correct} / ${result.total}.`);
    }
    return result;
  }));
};
