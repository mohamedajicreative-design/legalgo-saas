# Endpoints REST

Préfixe global : `/api/v1`

## Auth

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- `GET /auth/me`

## Client

- `GET /legal-services`
- `GET /legal-services/:slug`
- `GET /users/me`
- `PATCH /users/me`
- `PATCH /users/me/profile`
- `POST /requests`
- `GET /requests`
- `GET /requests/:id`
- `PATCH /requests/:id/answers`
- `POST /requests/:id/submit`
- `POST /payments/requests/:requestId/checkout`
- `GET /payments`
- `GET /subscriptions`
- `POST /requests/:requestId/documents`
- `GET /requests/:requestId/documents`

## Admin

- `GET /users`
- `GET /admin/stats`
- `GET /admin/legal-services`
- `POST /admin/service-categories`
- `POST /admin/legal-services`
- `PATCH /admin/legal-services/:id`
- `POST /admin/legal-services/:id/steps`
- `POST /admin/legal-services/:id/packs`
- `GET /admin/requests`
- `PATCH /admin/requests/:id/status`
- `GET /admin/payments`
- `GET /admin/subscriptions`
- `POST /admin/subscriptions`
- `PATCH /admin/subscriptions/:id/status`

## Stripe

- `POST /payments/stripe/webhook`

Le webhook est public côté JWT mais protégé par la signature Stripe.
