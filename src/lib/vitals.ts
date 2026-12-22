import { onCLS, onINP, onLCP, type Metric } from 'web-vitals';

const route = window.location.hash.replace(/^#\/?/, '').split('/')[0] || 'landing';
const metrics = new Map<string, number>();
const keep = ({ name, value }: Metric) => { metrics.set(name, value); };

onLCP(keep);
onINP(keep);
onCLS(keep);

// Les valeurs ne sont définitives qu'au départ du visiteur ; sendBeacon survit à la fermeture de la page.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'hidden' || !metrics.size) return;
  const body = JSON.stringify({ route: route.slice(0, 40), metrics: [...metrics].map(([name, value]) => ({ name, value })) });
  navigator.sendBeacon('/api/vitals', new Blob([body], { type: 'application/json' }));
  metrics.clear();
});
