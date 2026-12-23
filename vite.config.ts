import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';
import { createServer, type Plugin } from 'vite';

const alias = { '@': fileURLToPath(new URL('./src', import.meta.url)) };

/** Écrit l'accueil dans index.html : il s'affiche sans attendre le JavaScript. */
const firstPaint = (): Plugin => ({
  name: 'first-paint',
  apply: 'build',
  async transformIndexHtml(html) {
    // Cache à part : partagé, ce build effacerait celui d'un `npm run dev` ouvert, dont des écrans ne s'afficheraient plus.
    const vite = await createServer({ configFile: false, cacheDir: 'node_modules/.vite-first-paint', resolve: { alias }, server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error' });
    const page = (await vite.ssrLoadModule('/src/prerender.tsx')) as { firstPaint: () => string };
    await vite.close();
    return html.replace('<div id="root"></div>', () => `<div id="root">${page.firstPaint()}</div>`);
  },
});

export default defineConfig({
  plugins: [react(), tailwindcss(), firstPaint()],
  resolve: { alias },
  server: { proxy: { '/api': 'http://localhost:8080' } },
  build: {
    // Une police incluse dans la feuille de style alourdit chaque visite, et la CSP de Nginx la refuse.
    assetsInlineLimit: 0,
    // Recharts pèse environ 400 Ko à lui seul ; il n'est chargé qu'avec le tableau de bord administrateur.
    chunkSizeWarningLimit: 600,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/*.test.{ts,tsx}'],
  },
});
