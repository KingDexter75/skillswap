import { useEffect, useState } from 'react';

// Pas de backend : un court délai rend visibles les états de chargement demandés par la maquette.
export const useSimulatedLoading = (key: string, delayMs = 450): boolean => {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    setLoading(true);
    const timer = window.setTimeout(() => setLoading(false), delayMs);
    return () => window.clearTimeout(timer);
  }, [key, delayMs]);
  return loading;
};
