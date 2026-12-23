import { BadgeCheck, Building2, GraduationCap, KeyRound, MapPin, Pencil, Star } from 'lucide-react';
import { ME } from '@/lib/me';
import { useAppData } from '@/context/AppData';
import { isInstitutionVerified } from '@/domain/institutions';
import { useProfileStats } from '@/hooks/useProfileStats';
import { Avatar } from '@/components/ui/Avatar';
import { decimalFr, integerFr } from '@/lib/format';

export const ProfileHeader = ({ onEdit, onPassword }: { onEdit: () => void; onPassword: () => void }) => {
  const { profile, courses, institutions } = useAppData();
  const stats = useProfileStats();
  const counters = [
    { value: String(stats.exchanges), label: 'Échanges' },
    { value: `${decimalFr(stats.hoursTaught, 0)} h`, label: 'Enseignées' },
    { value: integerFr(stats.balance), label: 'SkillCoins' },
    { value: String(courses.filter((c) => c.authorId === ME).length), label: 'Formations' },
  ];
  return (
    <section className="card-surface overflow-hidden">
      <div className="bg-ink-950 h-20 sm:h-24" aria-hidden="true" />
      <div className="flex flex-col gap-5 px-5 pb-6 sm:flex-row sm:items-start sm:px-8">
        <Avatar initials={profile.initials} src={profile.photoUrl} size="xl" className="-mt-12" label={`Photo de ${profile.fullName}`} />
        <div className="min-w-0 flex-1 sm:pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-2xl font-extrabold text-ink-900">{profile.fullName}</h2>
            {isInstitutionVerified(institutions, profile.university) && (
              <span className="badge gap-1 border-0 bg-brand-100 font-semibold text-brand-700">
                <BadgeCheck className="size-3.5" aria-hidden="true" /> Étudiant vérifié
              </span>
            )}
          </div>
          <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
            <span className="inline-flex items-center gap-1"><Building2 className="size-4" aria-hidden="true" />{profile.university} · {profile.faculty}</span>
            <span className="inline-flex items-center gap-1"><GraduationCap className="size-4" aria-hidden="true" />{profile.field} · {profile.level}</span>
            <span className="inline-flex items-center gap-1"><MapPin className="size-4" aria-hidden="true" />{profile.city}</span>
          </div>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-600">{profile.bio || 'Aucune présentation pour le moment.'}</p>
          <dl className="mt-4 grid grid-cols-4 gap-2 sm:flex sm:gap-6">
            {counters.map((c) => (
              <div key={c.label}>
                <dd className="text-xl font-extrabold text-ink-900">{c.value}</dd>
                <dt className="text-xs text-slate-500">{c.label}</dt>
              </div>
            ))}
          </dl>
        </div>
        <div className="flex shrink-0 flex-col items-start gap-3 sm:items-end sm:pt-4">
          <div className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2">
            <Star className="size-5 fill-amber-400 text-amber-400" aria-hidden="true" />
            <span className="text-xl font-extrabold text-ink-900">{stats.reviewsCount ? `${decimalFr(stats.rating)}/5` : '—'}</span>
            <span className="text-xs text-slate-500">({stats.reviewsCount} avis)</span>
          </div>
          <button type="button" className="btn btn-outline btn-sm border-base-300" onClick={onEdit}>
            <Pencil className="size-4" aria-hidden="true" /> Modifier le profil
          </button>
          <button type="button" className="btn btn-outline btn-sm border-base-300" onClick={onPassword}>
            <KeyRound className="size-4" aria-hidden="true" /> Changer le mot de passe
          </button>
        </div>
      </div>
    </section>
  );
};
