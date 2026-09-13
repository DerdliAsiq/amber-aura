# Amber Aura — Satış Sitesi

React + Vite storefront + Express API + PostgreSQL (Prisma) + Stripe.

## Hızlı başlangıç (DB'siz, in-memory fallback)

```powershell
copy .env.example .env
pnpm install
pnpm dev          # API :4000 (DB yoksa in-memory + mock Stripe)
# ikinci terminal:
pnpm dev:client   # Storefront :3000 (/api -> :4000 proxyli)
```

Test: `curl.exe http://localhost:4000/api/health` → `{"ok":true,...}`

Varsayılan admin (fallback): `admin@amberaura.local / admin1234`

## PostgreSQL ile (tam mod)

```powershell
docker compose up -d
pnpm db:migrate
pnpm db:seed
pnpm dev
```

## Stripe (gerçek ödeme)

`.env` içine `STRIPE_SECRET_KEY=sk_test_...`, `STRIPE_WEBHOOK_SECRET=whsec_...`,
`VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...` yaz. Anahtar yoksa checkout mock modda çalışır.

Webhook (test): `stripe listen --forward-to localhost:4000/api/webhooks/stripe`

## Sayfalar

- `/` mağaza (ürün, arama, sepet, giriş)
- `/checkout` sipariş + ödeme
- `/admin` ürün CRUD + sipariş durumu (admin rolü gerekli)

## Komutlar

`pnpm check` · `pnpm build` · `pnpm start` (prod: API + statik site :4000)
