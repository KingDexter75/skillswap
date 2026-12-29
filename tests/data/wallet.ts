import { settleSession, type Ledger, type SettleResult } from '@/domain/wallet';
import { buyResource, grantPublish, grantWelcome, rewardView } from '@/domain/rewards';
import { lessonsOf } from '@/domain/courses';
import { sessions } from './sessions';
import { resources } from './resources';
import { courses } from './courses';
import { ME } from './student';
import { peers } from './peers';

type Step = (ledger: Ledger) => SettleResult;

const reactCourse = courses.find((c) => c.id === 'react-ts')!;
const reactLessons = lessonsOf(reactCourse);
const resource = (id: string) => resources.find((r) => r.id === id)!;

// Historique de démonstration rejoué avec les règles réelles : il ne peut pas contenir d'opération interdite.
const steps: Step[] = [
  (l) => grantWelcome(l, ME, '2025-09-14'),
  ...peers.map((p): Step => (l) => grantWelcome(l, p.id, p.joinedAt)),
  ...resources.filter((r) => r.status === 'approved').map((r): Step => (l) => grantPublish(l, r, r.uploadedAt)),
  ...sessions.filter((s) => s.status === 'completed').map((s): Step => (l) => settleSession(l, s)),
  (l) => buyResource(l, resource('rs-1'), 'stu-002', '2026-12-03'),
  (l) => buyResource(l, resource('rs-1'), 'stu-004', '2026-12-11'),
  (l) => buyResource(l, resource('rs-4'), 'stu-003', '2026-11-08'),
  ...['stu-002', 'stu-004', 'stu-005'].flatMap((viewer, i) =>
    reactLessons.slice(0, 4 - i).map((lesson): Step => (l) => rewardView(l, lesson, ME, viewer, lesson.seconds, '2026-12-18')),
  ),
];

export const initialLedger: Ledger = steps.reduce<Ledger>((ledger, step) => {
  const result = step(ledger);
  return result.ok ? result.ledger : ledger;
}, Object.freeze([]));
