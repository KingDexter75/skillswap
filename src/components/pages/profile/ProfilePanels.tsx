import { Award, BookOpen, Building2, CalendarDays, Flame, GraduationCap, Lock, Mail, Shield, Star, Users, type LucideIcon } from 'lucide-react';
import type { Badge } from '@/types/skillswap';
import { currentStudent as student } from '@/data/mockData';
import { useWallet } from '@/hooks/useWallet';
import { Avatar } from '@/components/ui/Avatar';
import { StarRating } from '@/components/ui/StarRating';
import { cx, integerFr, shortDate } from '@/lib/format';

const BADGE_ICON: Record<Badge['icon'], LucideIcon> = { award: Award, flame: Flame, star: Star, shield: Shield, book: BookOpen, users: Users };

export const AboutPanel = ({ field, bio }: { field: string; bio: string }) => {
  const wallet = useWallet();
  return (
  <div className="grid gap-6 lg:grid-cols-3">
    <section className="card-surface p-6 lg:col-span-2">
      <h3 className="font-bold text-ink-900">Biographie</h3>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{bio}</p>
      <dl className="mt-6 grid gap-4 sm:grid-cols-2">
        {[
          { icon: Mail, label: 'Email universitaire', value: student.email },
          { icon: Building2, label: 'Établissement', value: student.university },
          { icon: GraduationCap, label: 'Filière', value: `${field} — ${student.level}` },
          { icon: CalendarDays, label: 'Membre depuis', value: shortDate(student.joinedAt) },
        ].map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-base-200 text-slate-500"><Icon className="size-4" aria-hidden="true" /></span>
            <div className="min-w-0">
              <dt className="text-xs text-slate-500">{label}</dt>
              <dd className="truncate text-sm font-semibold text-ink-900">{value}</dd>
            </div>
          </div>
        ))}
      </dl>
    </section>
    <section className="card-surface p-6">
      <h3 className="font-bold text-ink-900">Portefeuille</h3>
      <p className="mt-3 text-4xl font-extrabold text-brand-700">{integerFr(wallet.balance)}</p>
      <p className="text-sm text-slate-500">SkillCoins disponibles</p>
      <div className="mt-5 grid grid-cols-2 gap-3 text-center">
        <div className="rounded-xl bg-emerald-50 p-3"><p className="text-lg font-bold text-emerald-700">+{integerFr(wallet.earned)}</p><p className="text-xs text-slate-500">gagnés</p></div>
        <div className="rounded-xl bg-red-50 p-3"><p className="text-lg font-bold text-red-700">−{integerFr(wallet.spent)}</p><p className="text-xs text-slate-500">dépensés</p></div>
      </div>
    </section>
  </div>
  );
};

export const AvailabilityPanel = () => (
  <section className="card-surface p-6">
    <h3 className="font-bold text-ink-900">Disponibilités hebdomadaires</h3>
    <p className="text-sm text-slate-500">Vos partenaires voient ces créneaux lors d'une demande d'échange.</p>
    <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
      {student.schedule.map((d) => (
        <li key={d.day} className={cx('rounded-xl border p-3', d.slots.length ? 'border-brand-200 bg-brand-50/50' : 'border-base-300')}>
          <p className="text-sm font-bold text-ink-900">{d.day}</p>
          {d.slots.length === 0 ? (
            <p className="mt-2 text-xs text-slate-400">Indisponible</p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {d.slots.map((s) => <li key={s} className="rounded-md bg-brand-700 px-2 py-1 text-center text-xs font-semibold text-white">{s}</li>)}
            </ul>
          )}
        </li>
      ))}
    </ul>
  </section>
);

export const ReviewsPanel = () => (
  <div className="space-y-3">
    {student.reviews.map((r) => (
      <article key={r.id} className="card-surface p-5">
        <div className="flex items-center gap-3">
          <Avatar initials={r.authorInitials} size="sm" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-ink-900">{r.author}</p>
            <p className="text-xs text-slate-500">Session {r.subject} · {shortDate(r.date)}</p>
          </div>
          <StarRating value={r.rating} showValue={false} />
        </div>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">{r.comment}</p>
      </article>
    ))}
  </div>
);

export const BadgesPanel = () => (
  <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {student.badges.map((b) => {
      const Icon = BADGE_ICON[b.icon];
      return (
        <li key={b.id} className={cx('card-surface flex items-center gap-4 p-5', !b.earned && 'opacity-60')}>
          <span className={cx('grid size-14 shrink-0 place-items-center rounded-2xl', b.earned ? 'bg-gradient-to-br from-brand-500 to-brand-800 text-white' : 'bg-base-200 text-slate-400')}>
            {b.earned ? <Icon className="size-7" aria-hidden="true" /> : <Lock className="size-6" aria-hidden="true" />}
          </span>
          <div>
            <p className="font-bold text-ink-900">{b.label}</p>
            <p className="text-xs text-slate-500">{b.description}</p>
            <p className={cx('mt-1 text-xs font-semibold', b.earned ? 'text-success' : 'text-slate-400')}>{b.earned ? 'Obtenu' : 'À débloquer'}</p>
          </div>
        </li>
      );
    })}
  </ul>
);
