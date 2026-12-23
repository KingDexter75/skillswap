import { useEffect, useRef, useState } from 'react';

const block = (e: Event) => e.preventDefault();

/**
 * Masque le test dès que l'étudiant quitte la page ou prépare une capture.
 * Aucun site ne peut empêcher une capture faite par le système ou par un téléphone : on la rend inutile autant que possible.
 */
export const useScreenGuard = () => {
  const [exits, setExits] = useState(0);
  const [hidden, setHidden] = useState(false);
  const away = useRef(false);

  useEffect(() => {
    const leave = () => {
      if (away.current) return;
      away.current = true;
      setHidden(true);
      setExits((n) => n + 1);
    };
    const onVisibility = () => { if (document.hidden) leave(); };
    // La touche Windows ou Commande précède les raccourcis de capture : le masquage passe avant eux.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'PrintScreen' && e.key !== 'Meta') return;
      leave();
      if (e.key === 'PrintScreen') void navigator.clipboard?.writeText('').catch(() => undefined);
    };
    const listeners: [EventTarget, string, (e: never) => void][] = [
      [window, 'blur', leave], [window, 'beforeprint', leave], [document, 'visibilitychange', onVisibility], [window, 'keydown', onKey], [window, 'keyup', onKey],
      ...['copy', 'cut', 'contextmenu', 'dragstart'].map((name): [EventTarget, string, (e: never) => void] => [document, name, block]),
    ];
    for (const [target, name, listener] of listeners) target.addEventListener(name, listener as EventListener);
    return () => { for (const [target, name, listener] of listeners) target.removeEventListener(name, listener as EventListener); };
  }, []);

  const resume = () => { away.current = false; setHidden(false); };
  return { exits, hidden, resume };
};
