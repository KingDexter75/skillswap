import type { Profile } from '@/types/skillswap';
import { todayIso } from '@/lib/format';

export interface AccountForm { fullName: string; email: string; password: string; confirm: string }
export interface ProfileForm { university: string; faculty: string; field: string; level: string; city: string; bio: string; terms: boolean }
export type Errors<T> = Partial<Record<keyof T | 'photo', string>>;

const UNIV_EMAIL_RE = /^[^\s@]+@[a-z0-9-]*univ[a-z0-9.-]*\.[a-z]{2,}$/i;
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
export const LEVELS = ['Licence 1', 'Licence 2', 'Licence 3', 'Master 1', 'Master 2', 'Doctorat'] as const;

export const validatePassword = (password: string, confirm: string): Errors<Pick<AccountForm, 'password' | 'confirm'>> => ({
  ...(password.length < 8 && { password: 'Au moins 8 caractères requis.' }),
  ...((confirm !== password || !confirm) && { confirm: 'Les mots de passe ne correspondent pas.' }),
});

export const validateAccount = (f: AccountForm): Errors<AccountForm> => {
  const e: Errors<AccountForm> = {};
  if (f.fullName.trim().split(/\s+/).length < 2) e.fullName = 'Indiquez votre prénom et votre nom.';
  if (!UNIV_EMAIL_RE.test(f.email.trim())) e.email = 'Utilisez votre email universitaire (ex. nom@univ-xxx.cm).';
  return { ...e, ...validatePassword(f.password, f.confirm) };
};

export const validateProfile = (f: ProfileForm, photo?: { type: string; size: number }): Errors<ProfileForm> => {
  const e: Errors<ProfileForm> = {};
  if (f.university.trim().length < 3) e.university = 'Indiquez votre établissement (3 caractères au minimum).';
  else if (f.university.trim().length > 100) e.university = '100 caractères au maximum.';
  if (!f.faculty.trim()) e.faculty = 'Indiquez votre faculté ou école.';
  if (!f.field.trim()) e.field = 'Indiquez votre filière.';
  if (!(LEVELS as readonly string[]).includes(f.level)) e.level = "Choisissez votre niveau d'étude.";
  if (!f.city.trim()) e.city = 'Indiquez votre ville.';
  if (f.bio.length > 300) e.bio = '300 caractères au maximum.';
  if (photo && !photo.type.startsWith('image/')) e.photo = 'La photo doit être une image (JPG, PNG, WebP).';
  else if (photo && photo.size > MAX_PHOTO_BYTES) e.photo = 'La photo ne doit pas dépasser 2 Mo.';
  if (!f.terms) e.terms = 'Vous devez accepter les conditions pour continuer.';
  return e;
};

export const toProfile = (a: AccountForm, p: ProfileForm): Profile => {
  const parts = a.fullName.trim().split(/\s+/);
  const first = parts[0] ?? '';
  const last = parts[parts.length - 1] ?? '';
  return {
    fullName: parts.join(' '),
    shortName: `${first} ${last.charAt(0).toUpperCase()}.`,
    initials: `${first.charAt(0)}${last.charAt(0)}`.toUpperCase(),
    email: a.email.trim().toLowerCase(),
    university: p.university.trim(),
    faculty: p.faculty.trim(),
    field: p.field.trim(),
    level: p.level,
    city: p.city.trim(),
    bio: p.bio.trim(),
    slots: [],
    joinedAt: todayIso(),
  };
};
