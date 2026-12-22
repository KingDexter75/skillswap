import { LandingNavbar } from './LandingNavbar';
import { Hero } from './Hero';
import { LandingSections } from './LandingSections';

export const LandingPage = () => (
  <div className="min-h-screen bg-base-100">
    <a href="#accueil" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">
      Aller au contenu
    </a>
    <LandingNavbar />
    <Hero />
    <LandingSections />
  </div>
);
