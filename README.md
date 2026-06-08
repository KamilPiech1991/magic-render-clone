# SAHRA storefront

SAHRA is a Polish e-commerce storefront for one-of-a-kind handmade rugs. The
application combines a TanStack Start/React shell with static HTML marketing
and product pages, Supabase data, and Stripe Checkout payments.

## Architecture

| Layer | Paths | Responsibility |
| --- | --- | --- |
| TanStack Start shell | `src/router.tsx`, `src/routes/*` | Route ownership, document head metadata, React commerce pages, iframe wrappers for static pages |
| Static storefront | `public/sahra-*.html`, `public/produkt/*.html`, `public/sahra-shared.css` | Primary marketing, shop, and product-page UI |
| Static bridges | `public/sahra-cart-bridge.js`, `public/search-overlay.js`, `public/auth-overlay.js`, `public/sahra-mobile-menu.js` | Cart synchronization, search overlay, auth overlay, and mobile navigation inside static pages |
| Commerce state | `src/lib/cart-store.ts` | Zustand cart persisted to `localStorage` key `sahra-cart` |
| Backend | `supabase/migrations/*`, `supabase/functions/*` | Product/order schema, RLS, checkout creation, order status polling, Stripe webhook handling |
| Deployment | `vite.config.ts`, `wrangler.jsonc`, `public/_headers` | Lovable TanStack/Vite config, Cloudflare Worker entry, cache revalidation headers |

The route shell usually renders static pages in full-window iframes. React owns
only the cart, checkout, and order-status pages plus small iframe DOM patches
such as the shop filter ordering and the optional product story-video section.

## Local setup

Install dependencies and run Vite:

```bash
npm install
npm run dev
```

Useful scripts:

```bash
npm run build      # production build
npm run build:dev  # development-mode build
npm run preview    # preview the built app
npm run lint       # eslint .
npm run format     # prettier --write .
```

Client-side Supabase configuration is read by `src/integrations/supabase/client.ts`.
Set either the Vite-prefixed or non-prefixed values:

```bash
SUPABASE_URL=
SUPABASE_PUBLISHABLE_KEY=
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
VITE_SUPABASE_PROJECT_ID=
```

`src/routes/checkout.tsx` invokes Supabase Edge Functions through the generated
client, so local checkout testing also needs the function backend and Stripe
test configuration to be available. `.env.development` may include
`VITE_PAYMENTS_CLIENT_TOKEN` for payment UI integration.

Supabase Edge Function secrets are not stored in this repository. Configure
them in Supabase for the deployed functions:

```bash
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
STRIPE_API_KEY=
STRIPE_SANDBOX_API_KEY=
PAYMENTS_WEBHOOK_SECRET=
PAYMENTS_SANDBOX_WEBHOOK_SECRET=
```

## Route map

| Route | Implementation |
| --- | --- |
| `/` | iframe to `public/sahra-homepage.html` |
| `/sklep` | iframe to `public/sahra-sklep.html`; route load handler can reorder filter blocks |
| `/produkt/$id` | iframe to `public/produkt/$id.html`; optional story video patch in React |
| `/o-nas`, `/kontakt`, `/na-zamowienie`, `/regulamin`, `/zwroty`, `/reklamacje`, `/polityka-prywatnosci` | iframe to matching `public/sahra-*.html` page |
| `/koszyk` | React cart page backed by `src/lib/cart-store.ts` |
| `/checkout` | React shipping form and checkout handoff |
| `/zamowienie/$id` | React order status page that polls payment status |

When adding or changing a page, first decide which layer owns it:

- Edit `public/*.html` or `public/produkt/*.html` for static storefront content
  and product copy.
- Edit `src/routes/*` for TanStack route metadata, iframe source/version query
  strings, React-only pages, or DOM patches applied after iframe load.
- Edit static bridge scripts only when behavior must run inside the iframe
  document itself.

## Product catalog workflow

The shop grid and search overlay load active products from Supabase REST:

- `public/sahra-sklep.html` selects
  `slug,name,dimensions,price_cents,badge,collection,color,image_url`
  ordered by `display_order`.
- `public/search-overlay.js` selects searchable product fields and limits the
  rendered results to 12 items.
- `public/sahra-cart-bridge.js` fetches a product by slug before writing a cart
  item.

A product page also needs a static file at `public/produkt/{slug}.html`.
Adding or renaming a product normally requires keeping these pieces aligned:

1. Supabase `products` row (`slug`, `name`, `collection`, `price_cents`,
   `image_url`, `stock`, `active`, `display_order`, and related fields).
2. Static product page under `public/produkt/`.
3. Any route-level patch in `src/routes/produkt.$id.tsx` for product-specific
   story video content.
4. Any redirect or compatibility HTML if an old slug must keep working.

Product rows are public-readable only when `active = true`. Orders and order
items are intentionally not exposed to client RLS policies.

## Cart bridge

Static product pages run inside iframes, but cart state lives in the parent
React app. The bridge protocol is:

- Cart storage key: `sahra-cart`.
- Parent listener: `src/routes/__root.tsx`.
- Iframe script: `public/sahra-cart-bridge.js`.
- Iframe to parent messages use `source: "sahra-cart"`.
  - `{ type: "navigate", path: "/koszyk" }` asks the parent router to navigate.
  - `{ type: "cart-updated" }` asks the parent Zustand store to rehydrate from
    localStorage.
- Parent to iframe messages use `source: "sahra-parent"`.
  - `{ type: "cart-state" }` tells iframe pages to refresh cart badges from
    localStorage.

Each rug is treated as one-of-a-kind. Both `src/lib/cart-store.ts` and
`public/sahra-cart-bridge.js` keep quantity at `1` per product.

## Checkout and payments

Checkout flow:

1. `/checkout` posts customer, shipping, notes, and `{ product_id, quantity }`
   items to the `create-checkout` Supabase Edge Function.
2. `supabase/functions/create-checkout/index.ts` validates the request, loads
   products by ID, checks `active` and `stock`, calculates totals from database
   prices, inserts `orders` and `order_items`, and creates a Stripe Checkout
   session.
3. Stripe redirects to `/zamowienie/{order_id}?session_id=...`.
4. `/zamowienie/$id` invokes `get-order-status` up to 10 times, 1.5 seconds
   apart, until the order is `paid` or still pending.
5. `payments-webhook` verifies Stripe signatures, marks paid orders, stores the
   payment intent, and decrements stock. Failed or expired sessions mark pending
   orders as `failed`.

Server-side checkout constants:

| Rule | Source |
| --- | --- |
| Shipping methods | `dpd_pickup`, `dpd_courier` |
| Shipping prices | DPD Pickup: 1400 cents, DPD Courier: 2200 cents |
| Free shipping threshold | subtotal at least 50000 cents |
| Stripe methods | `card`, `blik`, `p24` |
| Checkout origins | `https://magic-render-clone.lovable.app`, `https://sahraart.pl`, `https://www.sahraart.pl` |

The cart page shows an estimated shipping value, but `/checkout` and
`create-checkout` are authoritative for final shipping and order totals. Never
trust client-provided prices.

## Supabase functions

`supabase/config.toml` disables JWT verification for the public function entry
points:

| Function | Method | Purpose |
| --- | --- | --- |
| `create-checkout` | `POST` plus `OPTIONS` CORS | Validate checkout payload and create a Stripe session |
| `get-order-status` | `POST` plus `OPTIONS` CORS | Validate order UUID, read status, and optionally check Stripe when webhook delivery lags |
| `payments-webhook` | `POST` | Verify Stripe webhook signature and update order state |

`payments-webhook` chooses credentials from the `env` query parameter:

- `?env=live` uses `STRIPE_API_KEY` and `PAYMENTS_WEBHOOK_SECRET`.
- Any other value uses `STRIPE_SANDBOX_API_KEY` when present and
  `PAYMENTS_SANDBOX_WEBHOOK_SECRET`.

## Deployment and cache behavior

The Vite config is intentionally minimal. `@lovable.dev/vite-tanstack-config`
already installs TanStack Start, React, Tailwind, Cloudflare, path aliases,
Vite env injection, and related plugins. Do not add those plugins manually in
`vite.config.ts`; duplicate plugins can break the app.

`wrangler.jsonc` points Cloudflare Workers at
`@tanstack/react-start/server-entry`. `public/_headers` sets
`Cache-Control: public, no-cache, must-revalidate, max-age=0` for HTML, JS,
CSS, image, video, root, and product paths so published changes revalidate on
each request.

Several iframe routes include explicit `?v=` query strings. Update these when
you need a route-level cache-bust for changed static content.

## Common pitfalls

- The static scripts contain hard-coded Supabase URL and anon key values in
  addition to the environment-based React client. Rotate them together.
- Keep DPD shipping names, enum values, checkout options, and footer/header copy
  consistent when changing delivery providers.
- Product availability is controlled by Supabase `products.active` and `stock`;
  static HTML alone does not make a rug buyable.
- Search and shop filters operate on fields returned by Supabase. If a new
  filter depends on a field, include that field in the REST `select` list.
- There is currently no test runner or `*.test.*` suite. Use `npm run lint` and
  `npm run build` as baseline checks, then manually verify affected storefront
  or checkout flows.
