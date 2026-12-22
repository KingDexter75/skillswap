import { renderToStaticMarkup } from 'react-dom/server';
import { LandingPage } from '@/components/landing/LandingPage';
import { ListSkeleton } from '@/components/ui/Skeleton';

/** Contenu visible avant l'arrivée du JavaScript : l'accueil, ou un squelette pour les autres écrans (voir public/boot.js). */
export const firstPaint = () => renderToStaticMarkup(
  <>
    <div className="static-landing"><LandingPage /></div>
    <main className="static-app mx-auto max-w-3xl p-6"><ListSkeleton /></main>
  </>,
);
