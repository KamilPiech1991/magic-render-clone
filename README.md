# SAHRA storefront engineering guide

SAHRA is a hybrid e-commerce storefront for one-of-a-kind rugs. The user-facing
marketing and product pages are mostly static HTML under `public/`, while cart,
checkout, and order confirmation are React/TanStack Start routes backed by
Supabase edge functions and Stripe Checkout.

## Stack

- React 19, TanStack Start/Router, Vite, TypeScript
- Tailwind/shadcn UI components for React-owned pages
- Supabase database, generated types, and edge functions
- Stripe Checkout for payment collection
- Cloudflare Workers runtime via `wrangler.jsonc`

`vite.config.ts` uses `@lovable.dev/vite-tanstack-config`. That package already
installs the TanStack, React, Tailwind, Cloudflare, path alias, and Lovable
plugins; do not add those plugins manually.

## Local setup

```bash
npm install
npm run dev
```

Useful scripts:

| Command             | Purpose                             |
| ------------------- | ----------------------------------- |
| `npm run dev`       | Start the Vite dev server.          |
| `npm run build`     | Build the TanStack Start app.       |
| `npm run build:dev` | Build with Vite development mode.   |
| `npm run preview`   | Preview a production build locally. |
| `npm run lint`      | Run ESLint.                         |
| `npm run format`    | Format files with Prettier.         |

There is no test script in `package.json` today; use build and lint as the
baseline verification for documentation-only or frontend changes.

## Required configuration

The React app reads Supabase configuration through the generated client in
`src/integrations/supabase/client.ts`:

| Variable                                                      | Used by                               |
| ------------------------------------------------------------- | ------------------------------------- |
| `VITE_SUPABASE_URL` or `SUPABASE_URL`                         | Browser/SSR Supabase client           |
| `VITE_SUPABASE_PUBLISHABLE_KEY` or `SUPABASE_PUBLISHABLE_KEY` | Browser/SSR Supabase client           |
| `SUPABASE_SERVICE_ROLE_KEY`                                   | Supabase edge functions               |
| `STRIPE_SANDBOX_API_KEY` or `STRIPE_API_KEY`                  | Checkout creation and status fallback |
| `PAYMENTS_SANDBOX_WEBHOOK_SECRET`                             | Sandbox Stripe webhook verification   |
| `PAYMENTS_WEBHOOK_SECRET`                                     | Live Stripe webhook verification      |

Several static scripts in `public/` also contain the Supabase project URL and
anon key directly. If the Supabase project or anon key changes, update those
static files as well as environment variables.

## Architecture at a glance

Most route files in `src/routes/` render a full-screen iframe that points to a
static HTML page:

- `/` -> `public/sahra-homepage.html`
- `/sklep` -> `public/sahra-sklep.html`
- `/produkt/$id` -> `public/produkt/{id}.html`
- Info/legal pages -> matching `public/sahra-*.html`

Commerce routes are native React pages:

- `/koszyk` renders the cart from `src/lib/cart-store.ts`
- `/checkout` validates customer/shipping inputs and calls `create-checkout`
- `/zamowienie/$id` polls `get-order-status` after Stripe redirects back

Static pages and React pages share cart state through localStorage key
`sahra-cart`. Static pages use `public/sahra-cart-bridge.js`; the React root in
`src/routes/__root.tsx` listens for `postMessage` navigation/cart events and
broadcasts refresh messages back to iframes.

For implementation details and operational runbooks, see
[`docs/storefront-architecture.md`](docs/storefront-architecture.md).

## Common workflows

### Change static content or product pages

Edit the matching file under `public/`. Product pages must keep their file slug
aligned with the `products.slug` row used by Supabase, because add-to-cart looks
up the product by the current `/produkt/{slug}` path.

Static pages commonly include:

- `public/sahra-cart-bridge.js` for cart add/badge/navigation behavior
- `public/sahra-mobile-menu.js` for injected mobile navigation
- `public/search-overlay.js` for Supabase-backed product search
- `public/auth-overlay.js` for the static account overlay

### Change cart or checkout behavior

Update both the client UI and the server-side edge function when pricing or
shipping rules change. The checkout function intentionally re-reads products and
prices from Supabase and does not trust client cart totals.

### Deploy or cache-bust static changes

`public/_headers` forces `no-cache, must-revalidate` for HTML, JS, CSS, images,
and video assets. Some iframe URLs also include manual `?v=` version strings in
route files; bump those when a specific iframe asset needs a fresh URL.

### Update Supabase schema or functions

- Schema lives in `supabase/migrations/`.
- Function JWT verification settings live in `supabase/config.toml`.
- Edge functions live under `supabase/functions/`.

The app currently relies on service-role access inside edge functions for
orders, order items, product price validation, and stock updates.
