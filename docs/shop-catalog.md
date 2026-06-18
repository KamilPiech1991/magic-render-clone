# Shop catalog and static page bridges

This document covers the `/sklep` catalog iframe, the filters inside
`public/sahra-sklep.html`, and the shared scripts that let static pages
participate in React-owned cart, search, and navigation flows.

## Route and iframe boundary

`src/routes/sklep.tsx` owns the public `/sklep` route but renders the catalog as
a full-viewport iframe:

```tsx
<iframe src="/sahra-sklep.html?v=filters-order-2026-06-01" title="SAHRA" />
```

The query string is a cache buster for the static HTML file. Change it when
static catalog markup or inline scripts need to bypass browser/CDN cache.

The route also has an `onLoad` guard that checks the iframe document and moves
the "Twój kolor" filter block above "Kolekcja" if the static file is served in
the wrong order. The source of truth should still be the HTML order in
`public/sahra-sklep.html`; the route guard exists for cached or older iframe
payloads.

Because the shop runs inside an iframe:

- Header/footer links in `sahra-sklep.html` use `target="_top"` so navigation
  escapes the iframe.
- `sahra-cart-bridge.js` posts messages to the parent window for cart updates
  and `/koszyk` navigation.
- Any DOM query in `src/routes/sklep.tsx` must tolerate `contentDocument` being
  unavailable.

## Product data contract

The catalog fetches public products directly from Supabase REST:

```text
GET /rest/v1/products
  ?active=eq.true
  &order=display_order.asc
  &select=slug,name,dimensions,price_cents,badge,collection,color,image_url
```

Required fields for catalog rendering:

| Field         | Used by                                                   |
| ------------- | --------------------------------------------------------- |
| `slug`        | Product link target `/produkt/{slug}`                     |
| `name`        | Card title and color-type inference                       |
| `dimensions`  | Card subtitle and dimension filter parsing                |
| `price_cents` | PLN display and price sorting                             |
| `badge`       | Optional card badge                                       |
| `collection`  | `data-cat` for collection filter                          |
| `color`       | Stored on `data-color`; not currently used by type filter |
| `image_url`   | Product image                                             |

The `products` table is public-readable only when `active = true`; checkout and
stock changes happen through service-role Edge Functions.

## Filter behavior

Filter UI lives in `public/sahra-sklep.html`.

Current sidebar order:

1. Sort
2. Wymiary (radio)
3. Twój kolor (checkbox)
4. Kolekcja (checkbox)

The filter script builds an in-memory `data` array from rendered cards, then
applies filters, active chips, sorting, pagination, and visible-card animation.

### Dimension filters

Dimensions are parsed from product card text with:

```js
dimText.match(/(\d+)\s*[×x]\s*(\d+)/);
```

The first parsed number is treated as width. Keep dimensions in a form such as
`230 x 147 cm` or `230 × 147 cm`; otherwise the product width becomes `0`, which
can make dimension filters inaccurate.

### "Twój kolor" filters

The type filter infers the bucket from the lowercase product name:

- `cream`: name contains `cream`
- `multicolor`: name contains `multicolour` or `multicolor`
- `color`: name contains `colour` or ` color`, excluding multicolor matches

Do not add a type checkbox unless the inference code is updated. The `color`
database field is available on the card but is not the source for this filter.

### Collection filters

Collection checkboxes compare exact values against `data-cat`, which comes from
`products.collection`. Add or rename collection options only after verifying the
database value matches exactly.

### Sorting and pagination

- `newest` uses the Supabase `display_order.asc` order preserved during initial
  render.
- `price-asc` and `price-desc` parse digits from the formatted PLN price.
- `name-asc` uses Polish locale comparison.
- Pagination displays six matching products per page and scrolls `.shop-main`
  into view after page changes.

## Static product pages and cart bridge

Static product detail pages under `public/produkt/*.html` include
`/sahra-cart-bridge.js`. The bridge:

1. Extracts the slug from `/produkt/{slug}.html` or `/produkt/{slug}`.
2. Fetches `id, slug, name, price_cents, dimensions, image_url` from
   `products`.
3. Writes a Zustand-compatible `sahra-cart` object into `localStorage`.
4. Forces quantity to `1` for existing or new items because rugs are unique.
5. Updates `.cart-count` badges and posts a `cart-updated` message from source
   `sahra-cart` to the parent iframe window.

Buttons with `.add-to-cart` have inline handlers removed and replaced by the
bridge. Cart icons matching `[data-cart-icon]`, `.cart-icon`, or `.header-cart`
navigate to `/koszyk`; inside an iframe this is sent to the parent via
`postMessage`.

The React cart in `src/lib/cart-store.ts` uses the same persistence key and item
shape:

```ts
{
  productId: string;
  slug: string;
  name: string;
  priceCents: number;
  dimensions: string | null;
  imageUrl: string | null;
  quantity: number; // always 1 in current UI
}
```

## Search overlay

`public/search-overlay.js` injects a global product search overlay into static
pages. It fetches active products with:

```text
select=slug,name,collection,color,dimensions,price_cents,image_url
```

Search matches against name, collection, color, and slug, returns the first 12
matches, supports arrow-key selection, and opens with `Ctrl+K`/`Cmd+K` or a
button whose `aria-label` is `Wyszukaj`.

## Change checklist

When changing the catalog, verify:

- [ ] `public/sahra-sklep.html` filter markup and script agree on element IDs.
- [ ] New filter labels have matching chip labels and reset behavior.
- [ ] Product rows contain the fields required by catalog, search, and cart
      bridge queries.
- [ ] Static product pages load `sahra-cart-bridge.js`, `search-overlay.js`, and
      shared CSS if they need cart/search/header behavior.
- [ ] `/sklep` iframe cache-busting query string is updated for static HTML
      changes that may otherwise be cached.
- [ ] Checkout still receives database product IDs from cart items; do not rely
      on client prices for payment amounts.

## Debugging quick checks

- **No products render:** inspect the Supabase REST request in the iframe and
  verify anon access can select active products.
- **Collection filter has no effect:** compare the checkbox value with
  `products.collection`; matching is exact.
- **Type filter misses a rug:** check the product name contains the expected
  `cream`, `colour`/` color`, or `multicolor` token.
- **Cart button shows an error:** verify the static URL slug matches
  `products.slug` and the product is active.
- **Cart badge differs between iframe and React pages:** inspect
  `localStorage["sahra-cart"]`; both sides expect the Zustand persist wrapper
  shape `{ state: { items: [...] }, version: ... }`.
