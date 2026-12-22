import type { Course, CourseSection, Lesson } from '@/types/courses';
import type { SkillLevel } from '@/types/skillswap';

const lesson = (id: string, title: string, seconds: number, preview = false): Lesson => ({ id, title, seconds, src: `/videos/${id}.mp4`, preview });
const section = (id: string, title: string, lessons: Lesson[]): CourseSection => ({ id, title, lessons });

type Author = { id: string; name: string; initials: string };
const PAUL: Author = { id: 'stu-005', name: 'Paul N.', initials: 'PN' };
const MARIE: Author = { id: 'stu-002', name: 'Marie T.', initials: 'MT' };
const DEXTER: Author = { id: 'stu-001', name: 'Dexter D.', initials: 'DD' };
const YANN: Author = { id: 'stu-003', name: 'Yann K.', initials: 'YK' };
const AICHA: Author = { id: 'stu-004', name: 'Aïcha B.', initials: 'AB' };
const GRACE: Author = { id: 'stu-006', name: 'Grâce E.', initials: 'GE' };

const course = (
  id: string, a: Author, topic: string, level: SkillLevel, title: string, subtitle: string, description: string,
  objectives: string[], rating: number, learners: number, createdAt: string, sections: CourseSection[],
): Course => ({ id, title, subtitle, description, objectives, topic, level, authorId: a.id, authorName: a.name, authorInitials: a.initials, rating, learners, createdAt, sections });

export const courses: Course[] = [
  course('py-101', PAUL, 'python', 'Débutant', 'Python pour débutants', 'Vos premiers programmes en Python, pas à pas',
    'Une formation courte pour écrire vos premiers scripts Python : variables, conditions, boucles et fonctions, avec un exercice corrigé à la fin.',
    ['Installer Python et lancer un script', 'Manipuler variables et types', 'Écrire des conditions et des boucles', 'Découper son code en fonctions'], 4.8, 312, '2026-11-12', [
      section('py-s1', 'Bien démarrer', [lesson('py-101-1', 'Installer Python', 75, true), lesson('py-101-2', 'Votre premier programme', 90)]),
      section('py-s2', 'Les bases', [lesson('py-101-3', 'Variables et types', 110), lesson('py-101-4', 'Les conditions', 95), lesson('py-101-5', 'Les boucles', 120)]),
      section('py-s3', 'Les fonctions', [lesson('py-101-6', 'Définir une fonction', 100), lesson('py-101-7', 'Exercice corrigé', 85)]),
    ]),
  course('maths-edo', MARIE, 'maths', 'Intermédiaire', 'Équations différentielles pas à pas', 'Comprendre et résoudre les équations du premier ordre',
    'Des capsules claires pour comprendre ce qu’est une équation différentielle, résoudre celles du premier ordre et les appliquer à des phénomènes réels.',
    ['Reconnaître une équation différentielle', 'Résoudre une équation à variables séparables', 'Utiliser le facteur intégrant', 'Modéliser une croissance'], 4.9, 268, '2026-10-28', [
      section('me-s1', 'Notions', [lesson('maths-edo-1', 'Qu’est-ce qu’une équation différentielle ?', 80, true), lesson('maths-edo-2', 'Ordre et solutions', 95)]),
      section('me-s2', 'Premier ordre', [lesson('maths-edo-3', 'Variables séparables', 115), lesson('maths-edo-4', 'Le facteur intégrant', 105)]),
      section('me-s3', 'Applications', [lesson('maths-edo-5', 'Croissance et décroissance', 90)]),
    ]),
  course('react-ts', DEXTER, 'web', 'Intermédiaire', 'React et TypeScript : les fondamentaux', 'Des composants typés, de l’état et un mini-projet',
    'Construisez des interfaces React robustes avec TypeScript : composants et props typées, état, effets, reducer, puis une liste de tâches complète.',
    ['Créer un projet avec Vite', 'Typer ses composants et ses props', 'Gérer l’état avec useState et useReducer', 'Synchroniser avec useEffect'], 4.7, 189, '2026-12-02', [
      section('rt-s1', 'Démarrer', [lesson('react-ts-1', 'Créer un projet Vite', 70, true), lesson('react-ts-2', 'Composants et props typées', 110)]),
      section('rt-s2', 'État et effets', [lesson('react-ts-3', 'useState', 100), lesson('react-ts-4', 'useEffect', 105), lesson('react-ts-5', 'useReducer', 115)]),
      section('rt-s3', 'Projet', [lesson('react-ts-6', 'Une liste de tâches', 120)]),
    ]),
  course('en-tech', YANN, 'anglais', 'Débutant', 'Anglais technique pour l’informatique', 'Lire, écrire et échanger en anglais dans un projet',
    'Le vocabulaire et les tournures indispensables pour lire une documentation, écrire un e-mail professionnel et décrire un bug en anglais.',
    ['Maîtriser le vocabulaire du développeur', 'Lire une documentation technique', 'Rédiger un e-mail clair', 'Décrire un bug précisément'], 4.6, 154, '2026-11-20', [
      section('en-s1', 'Vocabulaire', [lesson('en-tech-1', 'Le vocabulaire du développeur', 85, true), lesson('en-tech-2', 'Lire une documentation', 95)]),
      section('en-s2', 'Écrire', [lesson('en-tech-3', 'Rédiger un e-mail professionnel', 100), lesson('en-tech-4', 'Décrire un bug', 80)]),
    ]),
  course('figma', AICHA, 'design', 'Débutant', 'Figma : du wireframe au prototype', 'Concevoir une interface et la rendre cliquable',
    'Prenez en main Figma pour passer d’un wireframe à un prototype interactif : cadres, grilles, composants, auto-layout et transitions.',
    ['Se repérer dans l’interface de Figma', 'Structurer avec cadres et grilles', 'Créer des composants réutilisables', 'Prototyper des parcours'], 4.5, 97, '2026-12-09', [
      section('fg-s1', 'Prise en main', [lesson('figma-1', 'L’interface de Figma', 75, true), lesson('figma-2', 'Cadres et grilles', 90)]),
      section('fg-s2', 'Concevoir', [lesson('figma-3', 'Les composants', 110), lesson('figma-4', 'L’auto-layout', 100)]),
      section('fg-s3', 'Prototyper', [lesson('figma-5', 'Liens et transitions', 95)]),
    ]),
  course('compta-bilan', GRACE, 'compta', 'Débutant', 'Comptabilité générale : le bilan', 'Comprendre et construire un bilan',
    'Les bases de la comptabilité générale pour lire et construire un bilan : actif, passif, partie double et un exercice corrigé.',
    ['Distinguer actif et passif', 'Appliquer la partie double', 'Construire un bilan simple', 'Vérifier l’équilibre du bilan'], 4.8, 141, '2026-11-05', [
      section('cb-s1', 'Les bases', [lesson('compta-bilan-1', 'Actif et passif', 90, true), lesson('compta-bilan-2', 'Le principe de la partie double', 100)]),
      section('cb-s2', 'Le bilan', [lesson('compta-bilan-3', 'Construire un bilan', 115), lesson('compta-bilan-4', 'Exercice corrigé', 105)]),
    ]),
];
