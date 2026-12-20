import { BadgeCheck, Building2, GraduationCap, MapPin, Pencil, Star } from 'lucide-react';
import { currentStudent as student } from '@/data/mockData';
import { Avatar } from '@/components/ui/Avatar';
import { decimalFr } from '@/lib/format';

export const ProfileHeader = ({ field, bio, onEdit }: { field: string; bio: string; onEdit: () => void }) => (
  <section className="card-surface overflow-hidden">
    <div className="sidebar-gradient h-28 sm:h-32" aria-hidden="true" />
    <div className="flex flex-col gap-5 px-5 pb-6 sm:flex-row sm:items-end sm:px-8">
      <Avatar initials={student.initials} size="xl" className="-mt-12 ring-4 ring-white" label={`Photo de ${student.fullName}`} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-2xl font-extrabold text-ink-900">{student.fullName}</h2>
          {student.verified && (
            <span className="badge gap-1 border-0 bg-brand-100 font-semibold text-brand-700">
              <BadgeCheck className="size-3.5" aria-hidden="true" /> Étudiant vérifié
            </span>
          )}
        </div>
        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
          <span className="inline-flex items-center gap-1"><Building2 className="size-4" aria-hidden="true" />{student.university}</span>
          <span className="inline-flex items-center gap-1"><GraduationCap className="size-4" aria-hidden="true" />{field} · {student.level}</span>
          <span className="inline-flex items-center gap-1"><MapPin className="size-4" aria-hidden="true" />{student.city}</span>
        </div>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-600">{bio}</p>
      </div>
      <div className="flex shrink-0 flex-col items-start gap-3 sm:items-end">
        <div className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2">
          <Star className="size-5 fill-amber-400 text-amber-400" aria-hidden="true" />
          <span className="text-xl font-extrabold text-ink-900">{decimalFr(student.rating)}</span>
          <span className="text-xs text-slate-500">({student.reviewsCount} avis)</span>
        </div>
        <button type="button" className="btn btn-outline btn-sm border-base-300" onClick={onEdit}>
          <Pencil className="size-4" aria-hidden="true" /> Modifier le profil
        </button>
      </div>
    </div>
  </section>
);
