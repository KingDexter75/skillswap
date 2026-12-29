import { currentStudent, initialLedger, peers, sessions as current } from '../data/mockData';
import { endTime } from '@/domain/booking';
import { available, settleSession } from '@/domain/wallet';
import type { SessionItem, Student } from '@/types/skillswap';

const DAY = 86_400_000;
const EVERY_DAYS = 3;
const ROUNDS = 11;

/** Séances passées entre les étudiants de démonstration, payées par les règles réelles, pour alimenter notes, classements et statistiques. */
export const demoHistory = (now: string) => {
  const sessions: SessionItem[] = [];
  const reviews: object[] = [];
  let ledger = initialLedger;

  const teach = (tutor: Student, learner: Student, hours: number, daysAgo: number) => {
    const i = sessions.length;
    const offer = tutor.offers[i % tutor.offers.length]!;
    const date = new Date(Date.parse(now) - daysAgo * DAY).toISOString().slice(0, 10);
    const session: SessionItem = {
      id: `hist-${i}`, subject: offer.name, topic: `${offer.name}, séance ${i + 1}`, icon: offer.icon, partnerId: learner.id, partnerName: learner.shortName, partnerInitials: learner.initials,
      tutorId: tutor.id, learnerId: learner.id, requestedBy: learner.id, date, startTime: '18:00', endTime: endTime('18:00', hours), mode: i % 2 ? 'Présentiel' : 'Distanciel',
      location: i % 2 ? 'Présentiel (Bibliothèque)' : 'Lien de visio partagé dans la messagerie', hours, status: 'completed', validatedBy: { tutor: true, learner: true },
    };
    const paid = settleSession(ledger, session);
    if (!paid.ok) throw new Error(paid.error);
    ledger = paid.ledger;
    sessions.push(session);
    const note = (shift: number) => ((i + shift) % 4 === 0 ? 4 : 5);
    reviews.push({ id: `hist-rv-${i}`, sessionId: session.id, authorId: learner.id, targetId: tutor.id, subject: offer.name, comment: '', date, criteria: { teaching: note(0), punctuality: note(1), clarity: note(2), commitment: note(3), mastery: 5 } });
  };

  // À chaque tour, chacun enseigne et apprend autant : les SkillCoins circulent sans que personne soit à découvert.
  for (let i = 0; i < ROUNDS * peers.length; i += 1) {
    const round = Math.floor(i / peers.length);
    teach(peers[i % peers.length]!, peers[(i + 1 + (round % (peers.length - 1))) % peers.length]!, round % 3 ? 1 : 0.5, (ROUNDS * peers.length - i) * EVERY_DAYS);
  }
  // Les séances déjà réservées dans la démonstration doivent pouvoir être payées.
  for (const p of peers) while (available(current, ledger, p.id) < 0) teach(p, currentStudent, 1, 45 + sessions.length % 20);

  return { sessions, reviews, ledger: ledger.slice(initialLedger.length) };
};
