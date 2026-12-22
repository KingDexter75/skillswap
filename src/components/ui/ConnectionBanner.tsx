import { WifiOff } from 'lucide-react';

export const ConnectionBanner = () => (
  <p role="alert" className="pointer-events-none fixed left-1/2 top-3 z-[1000] flex w-max max-w-[92vw] -translate-x-1/2 items-center gap-2 rounded-full bg-ink-900 px-4 py-2 text-sm font-medium text-white shadow-lift">
    <WifiOff className="size-4" aria-hidden="true" /> Connexion perdue. Nouvel essai automatique…
  </p>
);
