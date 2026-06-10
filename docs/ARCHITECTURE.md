# Architecture LegalGo

## Backend

Le backend suit une architecture modulaire et en couches :

- `controllers` : exposition REST et contrôle d'accès.
- `dto` : validation stricte avec `class-validator`.
- `services` : règles métier.
- `repositories` : accès TypeORM encapsulé lorsque les requêtes sont partagées.
- `entities` : mapping MySQL.
- `guards` : JWT global et contrôle par rôles.
- `filters/interceptors/middleware` : erreurs, enveloppe de réponse et request id.

Modules principaux :

- `auth` : inscription, connexion, refresh token hashé, logout.
- `users` : comptes, profils individuels/société, membres.
- `legal-services` : catégories, services, étapes dynamiques, champs, packs.
- `requests` : demandes client, réponses dynamiques, statut et historique.
- `payments` : Stripe Checkout et webhook signé.
- `subscriptions` : abonnements de domiciliation.
- `documents` : upload sécurisé de documents.
- `stats` : statistiques admin.
- `mail` : emails transactionnels.

## Frontend

Le frontend Nuxt est organisé autour de :

- `pages` : routes client/admin.
- `layouts` : layout public et dashboard.
- `stores` : état Pinia auth, services, demandes, admin.
- `composables/useApi.ts` : client API centralisé avec JWT.
- `components/forms/DynamicStepForm.vue` : formulaire multi-étapes généré depuis les champs backend.

## Sécurité

- Secrets exclusivement via `.env`.
- `ValidationPipe` global avec `whitelist` et `forbidNonWhitelisted`.
- `JwtAuthGuard` global, routes publiques explicites avec `@Public`.
- `RolesGuard` global avec `@Roles`.
- Refresh token stocké en cookie httpOnly et hashé en base.
- Webhook Stripe vérifié par `STRIPE_WEBHOOK_SECRET`.
- Upload limité par type MIME et taille.

