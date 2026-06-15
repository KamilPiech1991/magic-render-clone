# Storefront architecture and commerce runbook

This document covers the codepaths that are easy to miss because the storefront
is split between static public assets, React routes, browser localStorage, and
Supabase edge functions.

## Runtime model

The TanStack Start app owns routing and the React commerce pages. Most content
pages are static HTML loaded inside full-viewport iframes.

| Concern              | Source files                              | Notes                                                             |
| -------------------- | ----------------------------------------- | ----------------------------------------------------------------- |
| Router shell         | `src/router.tsx`, `src/routes/__root.tsx` | React root listens for iframe messages and syncs cart badges.     |
| Generated route tree | `src/routeTree.gen.ts`                    | Auto-generated; do not hand-edit.                                 |
| Static pages         | `public/sahra-*.html`                     | Homepage, shop, legal, info, and contact pages.                   |
| Product pages        | `public/produkt/*.html`                   | Slug must match the Supabase `products.slug` used by add-to-cart. |
| React cart           | `src/routes/koszyk.tsx`                   | Reads persisted Zustand state.                                    |
| React checkout       | `src/routes/checkout.tsx`                 | Calls `create-checkout` and redirects to Stripe.                  |
| React order status   | `src/routes/zamowienie.$id.tsx`           | Polls `get-order-status`; clears cart when paid.                  |

Route ownership:

| Route                                               | Rendered by | Asset or codepath                              |
| --------------------------------------------------- | ----------- | ---------------------------------------------- |
| `/`                                                 | iframe      | `/sahra-homepage.html`                         |
| `/sklep`                                            | iframe      | `/sahra-sklep.html?v=filters-order-2026-06-01` |
| `/produkt/$id`                                      | iframe      | `/produkt/{id}.html?v=story-video-2026-05-30`  |
| `/na-zamowienie`, `/kontakt`, `/o-nas`, legal pages | iframe      | Matching `public/sahra-*.html`                 |
| `/koszyk`                                           | React       | `src/routes/koszyk.tsx`                        |
| `/checkout`                                         | React       | `src/routes/checkout.tsx`                      |
| `/zamowienie/$id`                                   | React       | `src/routes/zamowienie.$id.tsx`                |

The product route can inject an extra story video section for configured slugs in
`src/routes/produkt.$id.tsx`. Currently this is configured for
`berber-colour-01`.

## Static asset conventions

The public HTML pages usually load these shared scripts:

- `sahra-cart-bridge.js` adds cart badges, handles `.add-to-cart` buttons, and
  navigates cart icons to `/koszyk`.
- `sahra-mobile-menu.js` injects a mobile menu when a page has `.header
.header-inner` and no `.mobile-menu-btn`.
- `search-overlay.js` opens product search from `[aria-label="Wyszukaj"]` or
  `Ctrl/Cmd+K`.
- `auth-overlay.js` provides the static account overlay.

Shop/search product data is fetched from Supabase REST using active products
ordered by `display_order`. Search filters client-side across product name,
collection, color, dimensions, and slug, then shows up to 12 matches.

When adding a product page:

1. Add `public/produkt/{slug}.html`.
2. Ensure the database has an active `products.slug = {slug}` row.
3. Include the shared scripts so add-to-cart, search, auth, and mobile menu
   behavior remain available.
4. Use top-level navigation for links that should escape the iframe
   (`target="_top"` in static markup or the cart bridge navigation helper).

## Cart state and iframe bridge

Cart state is persisted under localStorage key `sahra-cart` by Zustand in
`src/lib/cart-store.ts`. The static bridge writes the same persisted shape:

```json
{
  "state": {
    "items": [
      {
        "productId": "uuid",
        "slug": "berber-colour-01",
        "name": "Berber Colour 01",
        "priceCents": 123400,
        "dimensions": "200 x 300 cm",
        "imageUrl": "/path/to/image.webp",
        "quantity": 1
      }
    ]
  },
  "version": 0
}
```

Important constraints:

- Each rug is one-of-a-kind. Both React and static bridge code force quantity to
  `1` and ignore duplicate adds for the same product.
- Static product pages discover the product slug from `/produkt/{slug}` and
  fetch `id, slug, name, price_cents, dimensions, image_url` from Supabase.
- The iframe bridge uses `window.postMessage`:
  - Child to parent: `{ source: "sahra-cart", type: "navigate", path }`
  - Child to parent: `{ source: "sahra-cart", type: "cart-updated" }`
  - Parent to child: `{ source: "sahra-parent", type: "cart-state" }`
- `src/routes/__root.tsx` rehydrates Zustand after `cart-updated` and broadcasts
  `cart-state` to every iframe whenever React cart items change.

## Checkout and payment flow

1. `/checkout` builds a request from the local cart and customer form.
2. The page calls `supabase.functions.invoke("create-checkout")`.
3. `supabase/functions/create-checkout/index.ts` validates input, loads products
   with the service role key, rejects inactive/out-of-stock products, inserts
   `orders` and `order_items`, creates a Stripe Checkout session, and returns
   `{ url, order_id }`.
4. The browser redirects to Stripe.
5. Stripe redirects back to `/zamowienie/{order_id}?session_id=...`.
6. `/zamowienie/$id` calls `get-order-status` up to 10 times with a 1.5 second
   delay between attempts.
7. `payments-webhook` marks completed orders as `paid` and decrements stock.
   `get-order-status` can also query Stripe directly as a fallback when a
   matching pending order has the supplied session id.

Commerce rules verified in code:

| Rule                                                                          | Source                            |
| ----------------------------------------------------------------------------- | --------------------------------- |
| Free shipping threshold is 50000 cents (500 PLN).                             | `checkout.tsx`, `create-checkout` |
| DPD Pickup costs 1400 cents unless free shipping applies.                     | `checkout.tsx`, `create-checkout` |
| DPD Courier costs 2200 cents unless free shipping applies.                    | `checkout.tsx`, `create-checkout` |
| Cart page estimates delivery as 1500 cents below the free shipping threshold. | `koszyk.tsx`                      |
| Stripe payment methods are `card`, `blik`, and `p24`; locale is `pl`.         | `create-checkout`                 |
| Redirect origins are allow-listed for Lovable preview and `sahraart.pl`.      | `create-checkout`                 |

Do not rely on client prices. Any pricing, stock, or shipping change must be
implemented server-side in `create-checkout` first, then mirrored in React UI and
static copy as needed.

## Supabase model and edge functions

Key paths:

- `supabase/migrations/*.sql` defines `products`, `orders`, and `order_items`.
- `src/integrations/supabase/types.ts` contains generated database types.
- `supabase/functions/create-checkout/index.ts` creates pending orders and
  Stripe Checkout sessions.
- `supabase/functions/payments-webhook/index.ts` verifies Stripe signatures,
  marks orders paid/failed, and decrements stock.
- `supabase/functions/get-order-status/index.ts` returns `paid`, `pending`,
  `failed`, or `not_found`.
- `supabase/functions/_shared/cors.ts` allows `POST`, `GET`, and `OPTIONS` from
  any origin for callable functions.
- `supabase/config.toml` sets `verify_jwt = false` for all three functions.

RLS constraints from migrations:

- Public users can read active products.
- `orders` and `order_items` have restrictive deny policies for `anon` and
  `authenticated` users.
- Edge functions use `SUPABASE_SERVICE_ROLE_KEY` to manage orders and stock.

Webhook environment selection:

- `payments-webhook?env=live` uses `STRIPE_API_KEY` and
  `PAYMENTS_WEBHOOK_SECRET`.
- Any other `env` value uses sandbox behavior:
  `STRIPE_SANDBOX_API_KEY` if present, otherwise `STRIPE_API_KEY`, plus
  `PAYMENTS_SANDBOX_WEBHOOK_SECRET`.

## Deployment and cache behavior

`wrangler.jsonc` configures the Cloudflare Workers entry as
`@tanstack/react-start/server-entry` with `nodejs_compat`.

`public/_headers` sets `Cache-Control: public, no-cache, must-revalidate,
max-age=0` for HTML, product paths, JS, CSS, images, SVGs, and MP4 files. This
forces revalidation after publish. Some iframe routes also carry manual `?v=`
parameters; bump them when a changed static asset is still being served through
an old iframe URL.

There is no repository CI workflow in `.github/workflows` and no package script
that deploys Supabase functions. Keep deployment notes in the hosting/Supabase
dashboard in sync with this document when those workflows are added.

## Troubleshooting checklist

### Add-to-cart does nothing on a product page

- Confirm the static page path is `/produkt/{slug}.html`.
- Confirm the page loads `sahra-cart-bridge.js`.
- Confirm the add button has class `.add-to-cart`.
- Confirm Supabase has an active `products.slug` row for the slug.
- Check browser console for `[sahra-cart]` warnings.

### Cart badge is stale inside an iframe

- Confirm the static page runs `sahra-cart-bridge.js`.
- Confirm `src/routes/__root.tsx` is mounted around the iframe route.
- Check that localStorage key `sahra-cart` has `state.items`.
- A `cart-updated` child message should trigger React rehydration; React item
  changes should trigger `cart-state` messages back to iframes.

### Checkout fails before redirecting to Stripe

- Check the Supabase function response from `create-checkout`.
- Verify customer fields meet the function constraints:
  valid email, first/last name, phone, and shipping details.
- Verify item count is between 1 and 50 and each quantity is an integer between
  1 and 20. The UI currently sends quantity `1`.
- Verify products are active and have sufficient stock.
- Verify `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and Stripe API key secrets
  are configured for the edge function.

### Order page stays pending

- Check whether the Stripe webhook is configured to call `payments-webhook` with
  the expected `env` query parameter.
- Confirm the webhook secret matches that environment.
- Confirm the order row has the same `stripe_session_id` passed to
  `/zamowienie/{id}?session_id=...`; otherwise the direct Stripe fallback will
  not update the order.

## Known implementation pitfalls

- `/koszyk` displays a 1500-cent delivery estimate below the free-shipping
  threshold, while `/checkout` and `create-checkout` use DPD-specific 1400/2200
  cent values.
- Static Supabase URL/anon key values are duplicated in multiple public scripts.
  Key rotation is a code change, not only an environment change.
- `src/integrations/supabase/client.server.ts`,
  `src/integrations/supabase/auth-middleware.ts`, and
  `src/integrations/supabase/auth-attacher.ts` are generated helper files but
  are not wired into current routes.
- React-owned pages use `SahraHeader`; static overlays are only available on
  pages that load their corresponding public scripts.
