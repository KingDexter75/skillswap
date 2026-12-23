import { balance, post, type Ledger, type SettleResult } from './wallet';

export const WELCOME_BONUS = 60;
export const POINTS_PER_PAGE = 2;
export const MAX_PUBLISH_POINTS = 60;
export const MAX_RESOURCE_PRICE = 30;
// Sauter à la fin d'une vidéo ne doit pas compter comme une vue : au moins 90 % doivent avoir été lus.
export const FULL_VIEW_RATIO = 0.9;

export const publishReward = (pages: number): number => Math.min(POINTS_PER_PAGE * Math.max(0, Math.floor(pages)), MAX_PUBLISH_POINTS);
export const resourcePrice = (pages: number): number => Math.min(Math.max(1, Math.floor(pages)), MAX_RESOURCE_PRICE);
const perMinute = (seconds: number): number => Math.max(1, Math.floor(seconds / 60));
export const viewReward = perMinute;
/** Prix d'une formation, selon la durée totale de ses vidéos. */
export const coursePrice = perMinute;
export const isFullView = (played: number, duration: number): boolean => duration > 0 && played >= FULL_VIEW_RATIO * duration;

const fail = (error: string): SettleResult => ({ ok: false, error });

export const grantWelcome = (ledger: Ledger, account: string, date: string): SettleResult =>
  post(ledger, `welcome:${account}`, 'welcome', date, [{ account, amount: WELCOME_BONUS, label: 'Bonus de bienvenue' }]);

export const grantPublish = (ledger: Ledger, r: { id: string; authorId: string; title: string; pages: number }, date: string): SettleResult => {
  const amount = publishReward(r.pages);
  return amount ? post(ledger, `publish:${r.id}`, 'publish', date, [{ account: r.authorId, amount, label: `Ressource publiée : ${r.title}` }]) : fail('Aucune page déclarée.');
};

/** Reprend exactement ce que la publication a rapporté. Le solde peut devenir négatif : dépenser vite ne doit pas permettre de garder ces points. */
export const revokePublish = (ledger: Ledger, r: { id: string; authorId: string; title: string }, date: string): SettleResult => {
  const paid = ledger.find((t) => t.ref === `publish:${r.id}`);
  return paid ? post(ledger, `withdraw:${r.id}`, 'withdraw', date, [{ account: r.authorId, amount: -paid.amount, label: `Ressource retirée : ${r.title}` }]) : { ok: true, ledger };
};

interface Item { id: string; authorId: string; title: string }

const purchase = (ledger: Ledger, item: Item, name: 'Ressource' | 'Formation', price: number, buyer: string, date: string): SettleResult => {
  if (buyer === item.authorId) return fail(`Vous êtes l’auteur de cette ${name.toLowerCase()}.`);
  if (balance(ledger, buyer) < price) return fail(`Solde insuffisant : ${price} SkillCoins nécessaires.`);
  return post(ledger, `purchase:${item.id}:${buyer}`, 'purchase', date, [
    { account: buyer, amount: -price, label: `${name} obtenue : ${item.title}` },
    { account: item.authorId, amount: price, label: `${name} vendue : ${item.title}` },
  ]);
};

export const buyResource = (ledger: Ledger, r: Item & { pages: number }, buyer: string, date: string): SettleResult =>
  purchase(ledger, r, 'Ressource', resourcePrice(r.pages), buyer, date);

export const buyCourse = (ledger: Ledger, c: Item & { seconds: number }, buyer: string, date: string): SettleResult =>
  purchase(ledger, c, 'Formation', coursePrice(c.seconds), buyer, date);

export const rewardView = (
  ledger: Ledger, lesson: { id: string; title: string; seconds: number }, authorId: string, viewer: string, played: number, date: string,
): SettleResult => {
  if (viewer === authorId) return fail('L’auteur ne gagne pas de points sur ses propres vues.');
  if (!isFullView(played, lesson.seconds)) return fail('La vidéo n’a pas été regardée en entier.');
  return post(ledger, `view:${lesson.id}:${viewer}`, 'view', date, [{ account: authorId, amount: viewReward(lesson.seconds), label: `Vidéo regardée : ${lesson.title}` }]);
};

export const hasBought = (ledger: Ledger, itemId: string, buyer: string): boolean => ledger.some((t) => t.ref === `purchase:${itemId}:${buyer}`);

export const ownsCourse = (ledger: Ledger, c: { id: string; authorId: string }, who: string): boolean => c.authorId === who || hasBought(ledger, c.id, who);
