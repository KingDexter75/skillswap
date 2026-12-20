import type { ReactNode } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import type { AppRoute } from '@/types/skillswap';
import { Logo } from '@/components/ui/Logo';
import { StudentIllustration } from '@/components/ui/StudentIllustration';

interface AuthSplitLayoutProps {
  navigate: (route: AppRoute) => void;
  heading: string;
  text: string;
  bullets: string[];
  children: ReactNode;
}

export const AuthSplitLayout = ({ navigate, heading, text, bullets, children }: AuthSplitLayoutProps) => (
  <div className="grid min-h-screen bg-base-200 lg:grid-cols-[1.05fr_1fr]">
    <aside className="sidebar-gradient relative hidden overflow-hidden px-12 py-10 text-white lg:flex lg:flex-col">
      <Logo variant="light" onClick={() => navigate('landing')} />
      <div className="mt-14 max-w-md">
        <h2 className="text-3xl font-extrabold leading-tight xl:text-4xl">{heading}</h2>
        <p className="mt-4 text-slate-300">{text}</p>
        <ul className="mt-6 space-y-3">
          {bullets.map((b) => (
            <li key={b} className="flex items-center gap-3 text-sm text-slate-200">
              <CheckCircle2 className="size-5 shrink-0 text-brand-200" aria-hidden="true" />
              {b}
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-auto max-w-md pt-10">
        <StudentIllustration variant="dark" />
      </div>
      <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-brand-600/20 blur-3xl" aria-hidden="true" />
    </aside>

    <main className="flex flex-col px-4 py-8 sm:px-8">
      <div className="flex items-center justify-between">
        <span className="lg:hidden"><Logo onClick={() => navigate('landing')} /></span>
        <button type="button" className="btn btn-ghost btn-sm ml-auto" onClick={() => navigate('landing')}>
          <ArrowLeft className="size-4" aria-hidden="true" /> Retour à l'accueil
        </button>
      </div>
      <div className="flex flex-1 items-center justify-center py-8">
        <div className="card-surface w-full max-w-md p-6 sm:p-8">{children}</div>
      </div>
    </main>
  </div>
);
