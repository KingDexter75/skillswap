import { BadgeCheck, Flag } from 'lucide-react';
import type { Student } from '@/types/skillswap';
import { Avatar } from '@/components/ui/Avatar';
import { StarRating } from '@/components/ui/StarRating';
import { ValidationBadge } from '@/components/ui/ValidationBadge';
import { LevelBadge } from '@/components/ui/LevelBadge';

export const TrainerCard = ({ student, onReport }: { student: Student; onReport: () => void }) => (
  <div className="space-y-4">
    <div className="flex items-center gap-3">
      <Avatar initials={student.initials} size="lg" />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1 font-bold text-ink-900">
          {student.fullName}
          {student.verified && <BadgeCheck className="size-4 text-brand-600" aria-label="Étudiant vérifié" />}
        </p>
        <p className="text-xs text-slate-500">{student.field} · {student.level} · {student.university}</p>
        <StarRating value={student.rating} reviews={student.reviewsCount} className="mt-1" />
      </div>
      <button type="button" className="btn btn-ghost btn-xs text-slate-500" onClick={onReport}>
        <Flag className="size-3.5" aria-hidden="true" /> Signaler
      </button>
    </div>
    <p className="text-sm text-slate-600">{student.bio}</p>
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Compétences enseignées</p>
      <ul className="space-y-1.5">
        {student.offers.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-medium text-ink-900">{s.name}</span>
            <LevelBadge level={s.level} />
            <ValidationBadge validation={s.validation} />
            <span className="text-xs text-slate-500">{s.experience} · {s.rate} SkillCoins / h</span>
          </li>
        ))}
      </ul>
    </div>
  </div>
);
