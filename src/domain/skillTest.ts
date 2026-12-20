export interface Question {
  id: string;
  prompt: string;
  choices?: string[];
  answer: string;
}

// Seuil retenu par la plateforme : 3 bonnes réponses sur 4.
export const PASS_RATIO = 0.75;

const BANKS: Record<string, Question[]> = {
  web: [
    { id: 'html', prompt: 'HTML : quelle balise crée un lien hypertexte ?', choices: ['<link>', '<a>', '<href>'], answer: '<a>' },
    { id: 'css', prompt: 'CSS : quelle propriété change la couleur du texte ?', choices: ['color', 'font-color', 'text-color'], answer: 'color' },
    { id: 'js', prompt: 'JavaScript : que renvoie typeof [] ?', choices: ['array', 'object', 'list'], answer: 'object' },
    { id: 'exo', prompt: 'Exercice : quelle est la valeur de [1, 2, 3].map((x) => x * 2).join(",") ?', answer: '2,4,6' },
  ],
  python: [
    { id: 'type', prompt: 'Que renvoie type(3.0) ?', choices: ["<class 'int'>", "<class 'float'>", "<class 'str'>"], answer: "<class 'float'>" },
    { id: 'list', prompt: 'Quelle méthode ajoute un élément à la fin d’une liste ?', choices: ['add', 'append', 'push'], answer: 'append' },
    { id: 'loop', prompt: 'Combien de tours fait for i in range(2, 5) ?', choices: ['2', '3', '5'], answer: '3' },
    { id: 'exo', prompt: 'Exercice : que vaut sum([x * x for x in range(4)]) ?', answer: '14' },
  ],
  maths: [
    { id: 'deriv', prompt: 'Dérivée de x² ?', choices: ['x', '2x', 'x²/2'], answer: '2x' },
    { id: 'proba', prompt: 'Probabilité d’obtenir pile deux fois de suite ?', choices: ['1/2', '1/4', '1/3'], answer: '1/4' },
    { id: 'log', prompt: 'ln(1) vaut :', choices: ['0', '1', 'e'], answer: '0' },
    { id: 'exo', prompt: 'Exercice : résoudre 3x + 5 = 20. x = ?', answer: '5' },
  ],
  sql: [
    { id: 'select', prompt: 'Quel mot-clé filtre les lignes ?', choices: ['WHERE', 'ORDER BY', 'GROUP'], answer: 'WHERE' },
    { id: 'join', prompt: 'Quelle jointure garde toutes les lignes de la table de gauche ?', choices: ['INNER JOIN', 'LEFT JOIN', 'CROSS JOIN'], answer: 'LEFT JOIN' },
    { id: 'count', prompt: 'Quelle fonction compte les lignes ?', choices: ['SUM', 'COUNT', 'TOTAL'], answer: 'COUNT' },
    { id: 'exo', prompt: 'Exercice : mot-clé qui supprime les doublons dans un SELECT ?', answer: 'DISTINCT' },
  ],
};

export const testFor = (topic: string): Question[] | undefined => BANKS[topic];

const normalize = (v: string) => v.trim().toLowerCase().replace(/\s+/g, '');

export const gradeTest = (topic: string, answers: Record<string, string>) => {
  const questions = BANKS[topic] ?? [];
  const correct = questions.filter((q) => normalize(answers[q.id] ?? '') === normalize(q.answer)).length;
  return { correct, total: questions.length, passed: questions.length > 0 && correct / questions.length >= PASS_RATIO };
};
