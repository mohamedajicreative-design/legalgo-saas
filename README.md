# LegalGo

LegalGo est une base SaaS professionnelle pour gérer des services juridiques en ligne avec :

- Backend NestJS, TypeScript, TypeORM, MySQL, JWT, Bcrypt, Stripe.
- Frontend Nuxt 3, Vue 3, Vuetify, Pinia.
- Architecture modulaire, REST sécurisée, validation stricte, guards JWT/roles, erreurs centralisées.

## Structure

```text
legalgo/
  backend/              API NestJS
  frontend/             Application Nuxt 3
  database/migrations/  Migrations SQL MySQL
  docker-compose.yml    MySQL local
```

## Démarrage local

1. Copier les fichiers d'environnement :

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

2. Lancer MySQL :

```bash
docker compose up -d mysql
```

3. Installer et lancer le backend :

```bash
cd backend
npm install
npm run start:dev
```

4. Installer et lancer le frontend :

```bash
cd frontend
npm install
npm run dev
```

## Sécurité

- Aucun secret hardcodé.
- JWT access token court + refresh token hashé en base.
- Bcrypt pour les mots de passe.
- Helmet, CORS par liste blanche, rate limiting.
- DTO `class-validator` avec whitelist stricte.
- Guards globaux JWT et roles.
- Webhook Stripe vérifié par signature.
- Upload documents limité par type MIME et taille.
- Logs d'erreurs sans fuite de stack en production.

