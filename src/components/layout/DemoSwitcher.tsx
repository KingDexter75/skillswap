import { useState } from 'react';
import { LayoutGrid, X } from 'lucide-react';
import type { AppRoute } from '@/types/skillswap';
import { cx } from '@/lib/format';

const SCREENS: { route: AppRoute; label: string }[] = [
  { route: 'landing', label: '1. Accueil' },
  { route: 'register', label: '2. Inscription' },
  { route: 'login', label: '3. Connexion' },
  { route: 'dashboard', label: '4. Tableau de bord' },
  { route: 'matching', label: '5. Matchings' },
  { route: 'profile', label: '6. Mon profil' },
  { route: 'sessions', label: '7. Réservations' },
  { route: 'resources', label: '8. Ressources' },
  { route: 'admin', label: '9. Administration' },
  { route: 'wallet', label: '10. Portefeuille' },
  { route: 'messages', label: '11. Messagerie' },
  { route: 'leaderboard', label: '12. Classements' },
  { route: 'courses', label: '13. Formations vidéo' },
];

export const DemoSwitcher = ({ route, navigate }: { route: AppRoute; navigate: (r: AppRoute) => void }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="fixed bottom-4 left-4 z-50 lg:left-auto lg:right-4">
      {open && (
        <nav id="demo-switcher" aria-label="Écrans de démonstration" className="mb-2 w-56 rounded-xl border border-base-300 bg-base-100 p-2 shadow-lift">
          <p className="px-2 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Aller à l'écran</p>
          <ul>
            {SCREENS.map((s) => (
              <li key={s.route}>
                <button
                  type="button"
                  onClick={() => { navigate(s.route); setOpen(false); }}
                  aria-current={route === s.route ? 'page' : undefined}
                  className={cx('w-full rounded-lg px-2 py-1.5 text-left text-sm transition', route === s.route ? 'bg-brand-700 font-semibold text-white' : 'text-ink-900 hover:bg-base-200')}
                >
                  {s.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <button
        type="button"
        className="btn btn-circle border-0 bg-ink-900 text-white shadow-lift hover:bg-ink-950"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="demo-switcher"
        aria-label={open ? 'Fermer le sélecteur d’écrans' : 'Ouvrir le sélecteur d’écrans'}
      >
        {open ? <X className="size-5" /> : <LayoutGrid className="size-5" />}
      </button>
    </div>
  );
};
