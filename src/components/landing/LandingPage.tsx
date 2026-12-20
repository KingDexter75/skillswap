import type { AppRoute } from '@/types/skillswap';
import { LandingNavbar } from './LandingNavbar';
import { Hero } from './Hero';
import { LandingSections } from './LandingSections';

export const LandingPage = ({ navigate }: { navigate: (route: AppRoute) => void }) => (
  <div className="min-h-screen bg-base-100">
    <a href="#accueil" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">
      Aller au contenu
    </a>
    <LandingNavbar navigate={navigate} />
    <Hero navigate={navigate} />
    <LandingSections navigate={navigate} />
  </div>
);
