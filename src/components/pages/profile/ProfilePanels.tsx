import { Award, BookOpen, Building2, CalendarDays, Flame, GraduationCap, Lock, Mail, Shield, Star, Users, type LucideIcon } from 'lucide-react';
import type { Badge } from '@/types/skillswap';
import { useGamification } from '@/hooks/useGamification';
import { SLOTS } from '@/data/catalog';
import { SLOT_START } from '@/domain/booking';
import { useWallet } from '@/hooks/useWallet';
import { useAppData } from '@/context/AppData';
import { cx, integerFr, shortDate } from '@/lib/format';

const BADGE_ICON: Record<Badge['icon'], LucideIcon> = { award: Award, flame: Flame, star: Star, shield: Shield, book: BookOpen, users: Users };

export const AboutPanel = () => {
  const wallet = useWallet();
  const { profile } = useAppData();
  return (
  <div className="grid gap-6 lg:grid-cols-3">
    <section className="card-surface p-6 lg:col-span-2">
      <h3 className="font-bold text-ink-900">Biographie</h3>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{profile.bio || 'Aucune présentation pour le moment.'}</p>
      <dl className="mt-6 grid gap-4 sm:grid-cols-2">
        {[
          { icon: Mail, label: 'Email universitaire', value: profile.email },
          { icon: Building2, label: 'Établissement', value: `${profile.university} · ${profile.faculty}` },
          { icon: GraduationCap, label: 'Filière', value: `${profile.field} — ${profile.level}` },
          { icon: CalendarDays, label: 'Membre depuis', value: shortDate(profile.joinedAt) },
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
      <p className="mt-3 text-4xl font-extrabold text-brand-700">{integerFr(wallet.available)}</p>
      <p className="text-sm text-slate-500">SkillCoins disponibles</p>
      <div className="mt-5 grid grid-cols-2 gap-3 text-center">
        <div className="rounded-xl bg-emerald-50 p-3"><p className="text-lg font-bold text-emerald-700">{integerFr(wallet.earned)}</p><p className="text-xs text-slate-600">gagnés</p></div>
        <div className="rounded-xl bg-red-50 p-3"><p className="text-lg font-bold text-red-700">{integerFr(wallet.spent)}</p><p className="text-xs text-slate-600">dépensés</p></div>
      </div>
    </section>
  </div>
  );
};

export const AvailabilityPanel = () => {
  const { profile, dispatch } = useAppData();
  const toggle = (slot: string) => {
    const slots = SLOTS.filter((s) => (s === slot ? !profile.slots.includes(s) : profile.slots.includes(s)));
    if (slots.length) void dispatch({ type: 'profile/update', profile: { slots } });
  };
  return (
    <section className="card-surface p-6">
      <h3 className="font-bold text-ink-900">Mes disponibilités</h3>
      <p className="text-sm text-slate-500">Vos partenaires choisissent parmi ces créneaux. Gardez-en au moins un.</p>
      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {SLOTS.map((s) => {
          const on = profile.slots.includes(s);
          return (
            <button key={s} type="button" aria-pressed={on} onClick={() => toggle(s)} className={cx('min-h-11 rounded-xl border p-3 text-left', on ? 'border-brand-600 bg-brand-50' : 'border-base-300')}>
              <span className="block font-bold text-ink-900">{s}</span>
              <span className="text-xs text-slate-600">{on ? `Disponible dès ${SLOT_START[s]}` : 'Indisponible'}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
};

export const BadgesPanel = () => {
  const { badges } = useGamification();
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {badges.map((b) => {
        const Icon = BADGE_ICON[b.icon];
        return (
          <li key={b.id} className="card-surface flex items-center gap-4 p-5">
            <span className={cx('grid size-14 shrink-0 place-items-center rounded-xl', b.earned ? 'bg-brand-700 text-white' : 'bg-base-200 text-slate-500')}>
              {b.earned ? <Icon className="size-7" aria-hidden="true" /> : <Lock className="size-6" aria-hidden="true" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-ink-900">{b.label}</p>
              <p className="text-xs text-slate-500">{b.description}</p>
              <progress className="progress progress-primary mt-2 h-1.5 w-full" value={b.current} max={b.target} aria-label={`Progression ${b.label}`} />
              <p className={cx('text-xs font-semibold', b.earned ? 'text-success' : 'text-slate-500')}>{b.earned ? 'Obtenu' : `${b.current} / ${b.target}`}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
};
