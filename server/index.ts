import { buildApp } from './app';
import { connect } from './db';
import { fingerprintMissing } from './duplicates';
import { claudeQuestions, GEMINI_MODELS, geminiQuestions, relay } from './questions';
import { purge } from './routes/vitals';
import schema from './schema.sql?raw';
import { seed } from './seed';

const env = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`Variable d'environnement manquante : ${name}`);
  return value;
};

const pool = connect(env('DATABASE_URL'));
await pool.query(schema);
await seed(pool, { adminEmail: env('ADMIN_EMAIL'), adminPassword: env('ADMIN_PASSWORD'), demoPassword: process.env.DEMO_PASSWORD });
await fingerprintMissing(pool, env('FILES_DIR'));
await purge(pool);
setInterval(() => { purge(pool).catch((error: Error) => console.error('Nettoyage impossible :', error.message)); }, 86_400_000).unref();

// Sans clé, le site fonctionne ; seul le test de compétence est indisponible.
const { ANTHROPIC_API_KEY: claude, GEMINI_API_KEY: gemini } = process.env;
const askQuestions = relay([...(claude ? [claudeQuestions(claude)] : []), ...(gemini ? GEMINI_MODELS.map((model) => geminiQuestions(gemini, model)) : [])]);
const app = await buildApp({ pool, askQuestions, filesDir: env('FILES_DIR'), secureCookie: process.env.COOKIE_SECURE === 'true', logger: true });
await app.listen({ host: '0.0.0.0', port: 3000 });

for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.once(signal, () => { void app.close().then(() => pool.end()).then(() => process.exit(0)); });
}
