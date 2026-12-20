import type { ConversationItem, NotificationItem } from '@/types/skillswap';

export const notifications: NotificationItem[] = [
  {
    id: 'nt-1',
    title: 'Session confirmée',
    body: 'Marie T. a confirmé la session « Hooks React avancés » du 25 Déc.',
    minutesAgo: 12,
    read: false,
    kind: 'session',
  },
  {
    id: 'nt-2',
    title: 'Nouveau message',
    body: 'Yann K. : « Est-ce qu’on peut décaler à 18h30 ? »',
    minutesAgo: 47,
    read: false,
    kind: 'message',
  },
  {
    id: 'nt-3',
    title: '+2 crédits-temps',
    body: 'Votre session « Modèle OSI et TCP/IP » a été validée.',
    minutesAgo: 180,
    read: false,
    kind: 'credit',
  },
  {
    id: 'nt-4',
    title: 'Nouvel avis 5 étoiles',
    body: 'Marie T. vous a laissé un avis sur la session React.',
    minutesAgo: 1440,
    read: true,
    kind: 'review',
  },
  {
    id: 'nt-5',
    title: 'Maintenance planifiée',
    body: 'La plateforme sera indisponible le 28 Déc. de 2h à 3h.',
    minutesAgo: 2880,
    read: true,
    kind: 'system',
  },
];

export const conversations: ConversationItem[] = [
  {
    id: 'cv-1',
    partnerId: 'stu-003',
    name: 'Yann K.',
    initials: 'YK',
    lastMessage: 'Est-ce qu’on peut décaler à 18h30 ?',
    minutesAgo: 47,
    unread: 2,
    messages: [
      { id: 'm1', fromMe: false, text: 'Salut Dexter, merci encore pour la session SQL !', time: '17:02' },
      { id: 'm2', fromMe: true, text: 'Avec plaisir ! Tu as pu refaire les exercices ?', time: '17:05' },
      { id: 'm3', fromMe: false, text: 'Oui, presque tous. Pour la prochaine fois…', time: '17:40' },
      { id: 'm4', fromMe: false, text: 'Est-ce qu’on peut décaler à 18h30 ?', time: '17:41' },
    ],
  },
  {
    id: 'cv-2',
    partnerId: 'stu-002',
    name: 'Marie T.',
    initials: 'MT',
    lastMessage: 'Parfait, à mercredi à la bibliothèque.',
    minutesAgo: 190,
    unread: 1,
    messages: [
      { id: 'm1', fromMe: true, text: 'Bonjour Marie, tu es dispo mercredi pour les équations différentielles ?', time: '14:10' },
      { id: 'm2', fromMe: false, text: 'Parfait, à mercredi à la bibliothèque.', time: '14:32' },
    ],
  },
  {
    id: 'cv-3',
    partnerId: 'stu-004',
    name: 'Aïcha B.',
    initials: 'AB',
    lastMessage: 'Je t’envoie le lien Figma.',
    minutesAgo: 1500,
    unread: 0,
    messages: [
      { id: 'm1', fromMe: false, text: 'Je t’envoie le lien Figma.', time: 'Hier' },
    ],
  },
];
