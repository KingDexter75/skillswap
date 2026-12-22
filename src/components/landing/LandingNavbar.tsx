import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { AppRoute } from '@/types/skillswap';
import { Logo } from '@/components/ui/Logo';
import { useLockBodyScroll } from '@/hooks/useLockBodyScroll';

const NAV_LINKS = [
  { href: '#accueil', label: 'Accueil' },
  { href: '#fonctionnement', label: 'Fonctionnement' },
  { href: '#ressources', label: 'Ressources' },
  { href: '#a-propos', label: 'À propos' },
] as const;

interface Props {
  navigate: (route: AppRoute) => void;
}

export const LandingNavbar = ({ navigate }: Props) => {
  const [menuOpen, setMenuOpen] = useState(false);
  useLockBodyScroll(menuOpen, '(max-width: 767px)');
  return (
    <>
    <header className="sticky top-0 !z-[100] border-b border-base-300/70 bg-base-100/85 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6 lg:px-8" aria-label="Navigation du site">
        <Logo onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} />
        <ul className="ml-6 hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <a href={link.href} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-brand-50 hover:text-brand-700">
                {link.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="ml-auto hidden items-center gap-2 md:flex">
          <button type="button" className="btn btn-ghost" onClick={() => navigate('login')}>Se connecter</button>
          <button type="button" className="btn btn-primary" onClick={() => navigate('register')}>S'inscrire</button>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-square ml-auto md:hidden"
          onClick={() => setMenuOpen((v) => !v)}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
        >
          <Menu className="size-5" />
        </button>
      </nav>
    </header>
    {/* Hors du header : son backdrop-blur ferait du panneau fixed un enfant confiné à 64 px de haut. */}
      {menuOpen && (
        <div id="mobile-menu" className="fixed inset-0 !z-[9999] overflow-y-auto overscroll-contain bg-base-100 px-4 pt-6 pb-4 md:hidden">
          <button
            type="button"
            className="absolute top-4 right-4 btn btn-ghost btn-square"
            aria-label="Fermer le menu"
            onClick={() => setMenuOpen(false)}
          >
            <X className="size-5" />
          </button>
          <ul className="menu w-full">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a href={link.href} onClick={() => setMenuOpen(false)}>{link.label}</a>
              </li>
            ))}
          </ul>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button type="button" className="btn btn-outline" onClick={() => navigate('login')}>Se connecter</button>
            <button type="button" className="btn btn-primary" onClick={() => navigate('register')}>S'inscrire</button>
          </div>
        </div>
      )}
    </>
  );
};
