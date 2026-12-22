import { useEffect } from 'react';

export const useLockBodyScroll = (locked: boolean, mediaQuery: string) => {
  useEffect(() => {
    if (!locked) return;

    const media = window.matchMedia?.(mediaQuery);
    const documentElement = document.documentElement;
    const previousOverflow = {
      body: document.body.style.overflow,
      document: documentElement.style.overflow,
    };
    const syncOverflow = () => {
      const shouldLock = media?.matches ?? true;
      document.body.style.overflow = shouldLock ? 'hidden' : previousOverflow.body;
      documentElement.style.overflow = shouldLock ? 'hidden' : previousOverflow.document;
    };

    syncOverflow();
    media?.addEventListener('change', syncOverflow);
    return () => {
      media?.removeEventListener('change', syncOverflow);
      document.body.style.overflow = previousOverflow.body;
      documentElement.style.overflow = previousOverflow.document;
    };
  }, [locked, mediaQuery]);
};
