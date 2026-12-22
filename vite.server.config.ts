import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: { ssr: 'server/index.ts', outDir: 'build', target: 'node22', copyPublicDir: false },
  test: { include: ['tests/server/*.test.ts'], fileParallelism: false },
});
