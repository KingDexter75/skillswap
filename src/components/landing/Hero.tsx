import { ArrowRight, Award, BookOpen, Clock3, Coins, GraduationCap, PlayCircle, ShieldCheck, Star, Users, type LucideIcon } from 'lucide-react';
import type { AppRoute } from '@/types/skillswap';
import { Avatar } from '@/components/ui/Avatar';
import { StudentIllustration } from '@/components/ui/StudentIllustration';

const PILLARS: { icon: LucideIcon; title: string }[] = [
  { icon: Users, title: 'Tutorat entre pairs' },
  { icon: Clock3, title: 'Crédits-temps (1h = 1 crédit)' },
  { icon: BookOpen, title: 'Ressources pédagogiques' },
  { icon: Award, title: 'Notation & badges' },
];

interface Props {
  navigate: (route: AppRoute) => void;
}

export const Hero = ({ navigate }: Props) => (
    <section id="accueil" className="hero-gradient scroll-mt-16">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
            <GraduationCap className="size-4" aria-hidden="true" />
            Plateforme d'entraide universitaire
          </span>
          <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight text-ink-900 sm:text-5xl lg:text-[56px]">
            Échangez des <span className="text-brand-700">compétences</span> entre étudiants
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600">
            Partagez ce que vous maîtrisez, apprenez ce qui vous manque. Sur SkillSwap, le temps est la seule monnaie :
            <strong className="font-semibold text-ink-900"> 1 heure de tutorat = 1 crédit-temps</strong>.
          </p>

          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {PILLARS.map(({ icon: Icon, title }) => (
              <li key={title} className="flex items-center gap-3 rounded-xl border border-base-300 bg-base-100 p-3 shadow-card">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-100 text-brand-700">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="text-sm font-semibold text-ink-900">{title}</span>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button type="button" className="btn btn-primary btn-lg shadow-lift" onClick={() => navigate('register')}>
              Commencer maintenant
              <ArrowRight className="size-5" aria-hidden="true" />
            </button>
            <a href="#fonctionnement" className="btn btn-outline btn-lg border-base-300 bg-base-100 hover:border-brand-700 hover:bg-brand-50 hover:text-brand-700">
              <PlayCircle className="size-5" aria-hidden="true" />
              Découvrir le fonctionnement
            </a>
          </div>

          <div className="mt-8 flex items-center gap-4">
            <div className="flex -space-x-2">
              {['MT', 'YK', 'AB', 'PN'].map((i) => (
                <Avatar key={i} initials={i} size="sm" />
              ))}
            </div>
            <p className="text-sm text-slate-600">
              <strong className="text-ink-900">2 800+ étudiants</strong> de 12 universités camerounaises
            </p>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-lg">
          <StudentIllustration />
          <div className="absolute -left-2 top-10 flex items-center gap-3 rounded-xl border border-base-300 bg-base-100 p-3 shadow-lift sm:-left-8">
            <span className="grid size-10 place-items-center rounded-lg bg-emerald-100 text-emerald-700">
              <Coins className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold text-ink-900">+1 crédit-temps</p>
              <p className="text-xs text-slate-500">Session React terminée</p>
            </div>
          </div>
          <div className="absolute -right-2 bottom-12 flex items-center gap-3 rounded-xl border border-base-300 bg-base-100 p-3 shadow-lift sm:-right-6">
            <Avatar initials="MT" size="sm" />
            <div>
              <p className="text-sm font-bold text-ink-900">Marie T.</p>
              <p className="flex items-center gap-1 text-xs text-slate-500">
                <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden="true" /> 4,9 · Mathématiques
              </p>
            </div>
          </div>
          <div className="absolute right-6 top-0 flex items-center gap-2 rounded-full bg-ink-900 px-3 py-1.5 text-xs font-semibold text-white shadow-lift">
            <ShieldCheck className="size-4 text-brand-200" aria-hidden="true" /> Étudiants vérifiés
          </div>
        </div>
      </div>
    </section>
);
