# SkillSwap

Plateforme d'échange de compétences entre étudiants : 1 heure enseignée = 60 SkillCoins.

Site React servi par Nginx, API Node.js (Fastify), base PostgreSQL, le tout dans Docker.

## Installation

Il faut [Docker Desktop](https://www.docker.com/products/docker-desktop/). Copier `.env.example` en `.env` et y choisir les mots de passe.

## Lancement

```bash
docker compose up -d --build
```

| Adresse | Contenu |
|---|---|
| http://localhost:8080 | Le site. L'administrateur se connecte avec `ADMIN_EMAIL` et `ADMIN_PASSWORD`. |
| http://localhost:5050 | pgAdmin, mêmes identifiants. Le serveur « SkillSwap » y est déjà enregistré. |

Si `DEMO_PASSWORD` est rempli au premier démarrage, des étudiants de démonstration sont créés avec ce mot de passe, par exemple `dexter.dakleu@univ-douala.cm`.

Les tests de compétence sont rédigés par une IA : renseigner `ANTHROPIC_API_KEY` (Claude), `GEMINI_API_KEY` (Gemini) ou les deux dans `.env`, puis relancer. Claude est prioritaire, Gemini prend le relais s'il échoue. Chaque test est décompté sur la clé utilisée.

`docker compose down` arrête tout en gardant les données ; `docker compose down -v` les efface.

## Développement

```bash
npm install
npm run dev          # http://localhost:5173, utilise l'API lancée par Docker
npm run lint
npm test
docker compose --profile test up -d --wait db-test
npm run test:server  # règles et droits d'accès, sur une base jetable
```

Le code du serveur est dans `server/`, les règles métier partagées avec le site dans `src/domain/`.

Règles du projet : [CLAUDE.md](CLAUDE.md).
