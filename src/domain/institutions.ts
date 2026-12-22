import type { Institution } from '@/types/admin';

const key = (name: string) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

// L'établissement est saisi librement à l'inscription : un nom inconnu attend la vérification de l'administrateur.
export const withInstitution = (list: Institution[], p: { university: string; email: string; city: string }): Institution[] =>
  list.some((i) => key(i.name) === key(p.university))
    ? list
    : [...list, { id: `in-${key(p.university).replace(/ /g, '-')}`, name: p.university, domain: p.email.split('@')[1] ?? '', city: p.city, status: 'En attente' }];

export const isInstitutionVerified = (list: Institution[], university: string): boolean =>
  list.some((i) => key(i.name) === key(university) && i.status === 'Vérifié');
