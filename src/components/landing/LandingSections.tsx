import { ArrowRight, CalendarCheck, CheckCircle2, Coins, Search, Star, UserPlus, type LucideIcon } from 'lucide-react';
import type { AppRoute } from '@/types/skillswap';
import { Logo } from '@/components/ui/Logo';
import { resources } from '@/data/mockData';
import { decimalFr, integerFr } from '@/lib/format';

const STEPS: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: UserPlus, title: 'Créez votre profil', text: 'Inscrivez-vous avec votre email universitaire et listez ce que vous savez faire et ce que vous voulez apprendre.' },
  { icon: Search, title: 'Trouvez un partenaire', text: 'Notre moteur de matching vous propose les étudiants les plus compatibles selon la matière, le niveau et vos disponibilités.' },
  { icon: CalendarCheck, title: 'Planifiez une session', text: 'En présentiel à la bibliothèque ou en distanciel : choisissez le créneau qui vous convient.' },
  { icon: Coins, title: 'Échangez vos SkillCoins', text: 'Chaque heure enseignée vous rapporte 60 SkillCoins, que vous dépensez pour apprendre à votre tour. Ce n’est pas de l’argent réel.' },
];

interface Props {
  navigate: (route: AppRoute) => void;
}

export const LandingSections = ({ navigate }: Props) => (
  <>
    <section className="border-y border-base-300 bg-base-200/60" aria-label="Chiffres clés">
      <dl className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-10 sm:px-6 md:grid-cols-4 lg:px-8">
        {[
          ['2 847', 'Étudiants inscrits'],
          ['1 563', 'Sessions réalisées'],
          ['2 925', 'Heures de tutorat'],
          ['4,7 / 5', 'Satisfaction moyenne'],
        ].map(([value, label]) => (
          <div key={label} className="text-center">
            <dt className="text-sm text-slate-500">{label}</dt>
            <dd className="mt-1 text-3xl font-extrabold text-ink-900">{value}</dd>
          </div>
        ))}
      </dl>
    </section>

    <section id="fonctionnement" className="scroll-mt-16 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-bold uppercase tracking-wider text-brand-700">Fonctionnement</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-ink-900 sm:text-4xl">Quatre étapes pour apprendre autrement</h2>
          <p className="mt-3 text-slate-600">Aucun argent n'est échangé : seulement du temps, des connaissances et de la bienveillance.</p>
        </div>
        <ol className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ icon: Icon, title, text }, index) => (
            <li key={title} className="card-surface relative p-6 transition hover:-translate-y-1 hover:shadow-lift">
              <span className="absolute right-5 top-5 text-4xl font-extrabold text-brand-100" aria-hidden="true">0{index + 1}</span>
              <span className="grid size-12 place-items-center rounded-xl bg-brand-700 text-white">
                <Icon className="size-6" aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-lg font-bold text-ink-900">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>

    <section id="ressources" className="scroll-mt-16 bg-base-200/60 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-bold uppercase tracking-wider text-brand-700">Ressources</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-ink-900">Les supports les mieux notés</h2>
          </div>
          <button type="button" className="btn btn-outline border-base-300 bg-base-100" onClick={() => navigate('register')}>
            Accéder à la bibliothèque <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {resources.slice(0, 3).map((r) => (
            <article key={r.id} className="card-surface p-5">
              <span className="badge border-0 bg-brand-100 font-semibold text-brand-700">{r.fileType}</span>
              <h3 className="mt-3 font-bold text-ink-900">{r.title}</h3>
              <p className="mt-1 text-sm text-slate-500">{r.description}</p>
              <div className="mt-4 flex items-center gap-4 text-xs text-slate-500">
                <span className="flex items-center gap-1"><Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />{decimalFr(r.rating)}</span>
                <span>{r.pages} pages</span>
                <span>{integerFr(r.downloads)} téléchargements</span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>

    <section id="a-propos" className="scroll-mt-16 py-20">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div>
          <p className="text-sm font-bold uppercase tracking-wider text-brand-700">À propos</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-ink-900">Né sur les bancs de l'Université de Douala</h2>
          <p className="mt-4 leading-relaxed text-slate-600">
            SkillSwap est né d'un constat simple : chaque étudiant possède une compétence qui peut aider un autre.
            Nous avons conçu une plateforme où l'entraide est valorisée, traçable et équitable grâce aux SkillCoins.
          </p>
          <ul className="mt-6 space-y-3">
            {['Profils vérifiés par email universitaire', 'Modération active des contenus et des signalements', 'Gratuit pour tous les étudiants'].map((item) => (
              <li key={item} className="flex items-center gap-3 text-sm font-medium text-ink-900">
                <CheckCircle2 className="size-5 text-success" aria-hidden="true" /> {item}
              </li>
            ))}
          </ul>
        </div>
        <div className="sidebar-gradient rounded-3xl p-8 text-white sm:p-10">
          <h3 className="text-2xl font-extrabold">Prêt à rejoindre la communauté ?</h3>
          <p className="mt-2 text-slate-300">60 SkillCoins offerts à l’inscription : enseignez, partagez vos ressources et vos formations, et apprenez ce qui vous manque.</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button type="button" className="btn btn-primary" onClick={() => navigate('register')}>Créer mon compte</button>
            <button type="button" className="btn border-white/20 bg-white/10 text-white hover:bg-white/20" onClick={() => navigate('login')}>J'ai déjà un compte</button>
          </div>
        </div>
      </div>
    </section>

    <footer className="border-t border-base-300 bg-base-100">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:px-6 lg:px-8">
        <Logo />
        <p>© 2026 SkillSwap. Fait avec passion par des étudiants, pour des étudiants.</p>
      </div>
    </footer>
  </>
);
