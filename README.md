# SAHRA storefront

TanStack Start storefront for SAHRA, backed by Supabase product/order data and
Stripe Checkout payments. The app mixes React routes with static HTML storefront
pages in `public/` that are embedded through route-level iframes.

## Architecture at a glance

- `src/routes/` contains TanStack Router pages for React-owned flows such as the
  cart (`/koszyk`), checkout (`/checkout`), order status (`/zamowienie/$id`), and
  iframe wrappers around static pages.
- `public/` contains the static SAHRA pages. The shop page lives at
  `public/sahra-sklep.html`; static product detail pages live under
  `public/produkt/`.
- `public/sahra-cart-bridge.js` connects static product pages to the React cart
  by writing the Zustand persisted cart shape into `localStorage`.
- `public/search-overlay.js` and `public/auth-overlay.js` inject shared overlay
  behavior into static pages.
- `supabase/functions/` contains Edge Functions for checkout creation, Stripe
  webhook handling, and order-status polling.
- `supabase/migrations/` defines the `products`, `orders`, and `order_items`
  tables and their RLS posture.

## Local development

Install dependencies and run the Vite dev server:

```bash
npm install
npm run dev
```

Useful scripts:

```bash
npm run build      # production build
npm run build:dev  # development-mode build
npm run lint       # ESLint
npm run format     # Prettier write
```

The Vite config is intentionally minimal. `@lovable.dev/vite-tanstack-config`
already wires TanStack Start, React, Tailwind, Cloudflare build support, Vite
environment injection, and path aliases. Do not add those plugins manually in
`vite.config.ts`.

## Environment variables

Client-side Supabase access uses:

- `VITE_SUPABASE_URL` or `SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY` or `SUPABASE_PUBLISHABLE_KEY`

Server-side Supabase access and Edge Functions use:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `STRIPE_SANDBOX_API_KEY` or `STRIPE_API_KEY`
- `PAYMENTS_SANDBOX_WEBHOOK_SECRET`
- `PAYMENTS_WEBHOOK_SECRET` for live webhooks

The public static scripts currently embed the Supabase project URL and anon key
because they run outside the React/Vite bundle. Treat service-role and Stripe
keys as server-only secrets.

## Product catalog and cart flow

For the shop iframe, filter behavior, product query contract, and static page
bridges, see [`docs/shop-catalog.md`](docs/shop-catalog.md).

The cart is persisted under `localStorage["sahra-cart"]` by Zustand. Each rug is
treated as one-of-a-kind in the UI: adding an existing product keeps quantity at
`1`, and product pages use the bridge script to enforce the same shape.

## Checkout flow

1. `/checkout` validates contact and shipping fields in the React form.
2. The page invokes the `create-checkout` Supabase function with customer,
   shipping, notes, and `{ product_id, quantity }` items.
3. `create-checkout` loads products by id with the service role, recalculates
   prices server-side, inserts `orders` and `order_items`, then creates a Stripe
   Checkout Session.
4. Stripe redirects to `/zamowienie/$id?session_id=...` on success.
5. `payments-webhook` marks paid orders and decrements stock. `get-order-status`
   can confirm payment by retrieving the Stripe session when the webhook has not
   arrived yet.

## Common troubleshooting

- **Missing Supabase variables:** importing `src/integrations/supabase/client.ts`
  lazily creates a client and throws if URL or publishable key variables are
  absent.
- **Static page cart does not update:** confirm the product page slug exists in
  `products.slug`, `public/sahra-cart-bridge.js` is loaded, and the page has a
  `.add-to-cart` button.
- **Shop filters look stale:** `/sklep` loads `sahra-sklep.html` through an
  iframe. Update the iframe `src` cache-busting query string in
  `src/routes/sklep.tsx` when deploying static HTML changes that browsers may
  cache aggressively.
- **Checkout rejects a product:** `create-checkout` trusts database prices and
  stock, not client cart data. Verify the product row is `active` and has enough
  `stock`.
