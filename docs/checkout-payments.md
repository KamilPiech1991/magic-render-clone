# Checkout and payments runbook

This document describes the current SAHRA cart, checkout, and payment confirmation
flow. It is source-backed by the React routes in `src/routes`, the cart store in
`src/lib/cart-store.ts`, the static cart bridge in `public/sahra-cart-bridge.js`,
and the Supabase Edge Functions in `supabase/functions`.

## Architecture at a glance

1. Product pages add one-of-a-kind rugs to a persisted browser cart.
2. `/koszyk` shows the local cart and links to `/checkout`.
3. `/checkout` submits customer, shipping, notes, and cart item IDs to the
   `create-checkout` Edge Function.
4. `create-checkout` re-reads product prices and stock from Supabase, creates
   `orders` and `order_items` rows, then creates a Stripe Checkout Session.
5. Stripe redirects to `/zamowienie/$id?session_id=...`.
6. `/zamowienie/$id` calls `get-order-status` until the order becomes `paid`,
   then clears the local cart.
7. Stripe webhooks call `payments-webhook`, which marks orders as `paid` or
   `failed` and decrements product stock after successful payment.

The database is intentionally private for order data. `orders` and `order_items`
have RLS enabled with restrictive deny-all policies for anon/authenticated roles;
server-side Edge Functions use `SUPABASE_SERVICE_ROLE_KEY` for trusted writes.
`products` are publicly selectable only when `active = true`.

## Client surfaces

### Cart persistence

- Store: `src/lib/cart-store.ts`
- Storage key: `sahra-cart`
- Shape: persisted Zustand state containing `items: CartItem[]`
- Constraint: each product can appear only once. `addItem` and `updateQuantity`
  force quantity to `1` because rugs are one-of-a-kind.

Static product pages use `public/sahra-cart-bridge.js` to write the same
`sahra-cart` format. The bridge:

- detects product slugs from `/produkt/<slug>` paths,
- fetches product details by slug from Supabase `products`,
- injects cart badges into static headers,
- redirects cart icons to `/koszyk`,
- posts iframe messages when embedded in the React app.

Keep the bridge and `CartItem` type in sync whenever cart fields change. A
storage shape change can make existing static product pages and the React cart
disagree.

### `/koszyk`

- File: `src/routes/koszyk.tsx`
- Reads the persisted cart after hydration to avoid SSR/localStorage mismatch.
- Allows removing items.
- Shows a delivery estimate and links to `/checkout`.

The cart summary is informational only. The authoritative totals are calculated
inside `create-checkout`, not from browser-provided prices.

### `/checkout`

- File: `src/routes/checkout.tsx`
- Redirects back to `/koszyk` when the hydrated cart is empty.
- Invokes `create-checkout` with this body:

```json
{
  "customer": {
    "email": "customer@example.com",
    "first_name": "Ada",
    "last_name": "Nowak",
    "phone": "+48 600 000 000"
  },
  "shipping": {
    "method": "dpd_pickup",
    "locker_code": "PL12345",
    "street": null,
    "city": null,
    "postal_code": null
  },
  "notes": "Optional note, max 500 chars",
  "items": [{ "product_id": "uuid", "quantity": 1 }]
}
```

Supported shipping methods in the checkout function are:

| Method        | Required fields                 | Current function price           |
| ------------- | ------------------------------- | -------------------------------- |
| `dpd_pickup`  | `locker_code`                   | 14 zl, free from 500 zl subtotal |
| `dpd_courier` | `street`, `city`, `postal_code` | 22 zl, free from 500 zl subtotal |

The function accepts at most 50 line items and item quantities from `1` to `20`,
but the current UI and cart store only create quantity `1`.

### `/zamowienie/$id`

- File: `src/routes/zamowienie.$id.tsx`
- Accepts `session_id` as a search parameter.
- Calls `get-order-status` with `{ order_id, session_id }`.
- Polls up to 10 times with a 1.5 second delay between attempts.
- Clears the local cart only after receiving `paid`.
- Shows `pending` if confirmation does not arrive before polling ends.

## Edge Function contracts

All three Edge Functions have `verify_jwt = false` in `supabase/config.toml`.
They are public HTTP endpoints, so they perform their own validation and use
server secrets only inside Supabase.

### `create-checkout`

- File: `supabase/functions/create-checkout/index.ts`
- Method: `POST` (`OPTIONS` returns CORS preflight)
- Success response:

```json
{
  "url": "https://checkout.stripe.com/...",
  "order_id": "uuid"
}
```

Important behavior:

- Validates customer email, names, phone, shipping method, required shipping
  fields, item count, and item quantities.
- Fetches `products` by submitted IDs and uses database `price_cents`, `stock`,
  `active`, `slug`, `name`, `image_url`, and `dimensions`.
- Rejects inactive products, missing products, and insufficient stock.
- Creates `orders` with `status = "pending"` and associated `order_items`.
- Adds Stripe line items for products and, when needed, delivery.
- Chooses redirect origin from an allowlist:
  - `https://magic-render-clone.lovable.app`
  - `https://sahraart.pl`
  - `https://www.sahraart.pl`
- Falls back to the Lovable origin for unknown request origins.
- Stores `stripe_session_id` on the order after creating the Stripe session.

Never trust client-provided product names, prices, totals, or stock. Add new
checkout fields to server validation and database writes before relying on them
in the UI.

### `get-order-status`

- File: `supabase/functions/get-order-status/index.ts`
- Method: `POST` (`OPTIONS` returns CORS preflight)
- Request body:

```json
{
  "order_id": "uuid",
  "session_id": "cs_test_or_live_session_id"
}
```

Success response:

```json
{ "status": "pending" }
```

Possible statuses returned to the client are the stored order status or
`not_found`.

If an order is still `pending` and the supplied `session_id` matches the stored
`stripe_session_id`, the function retrieves the Stripe Checkout Session directly.
When Stripe reports `payment_status = "paid"`, it marks the order as `paid` and
sets `stripe_payment_intent_id` and `paid_at`. This fallback covers the short
window where the customer returns before the webhook is processed.

### `payments-webhook`

- File: `supabase/functions/payments-webhook/index.ts`
- Method: `POST`
- Query parameter: `env=live` selects live Stripe credentials and webhook
  secret. Any other value, or no value, uses sandbox settings.
- Required header: `stripe-signature`
- Success response:

```json
{ "received": true }
```

Handled event types:

| Event type                   | Behavior                                                                   |
| ---------------------------- | -------------------------------------------------------------------------- |
| `checkout.session.completed` | Marks order `paid`, records payment intent and `paid_at`, decrements stock |
| `transaction.completed`      | Same successful-payment behavior                                           |
| `checkout.session.expired`   | Marks pending order `failed`                                               |
| `transaction.payment_failed` | Marks pending order `failed`                                               |

Stock decrement happens after an order transitions to `paid`, and only if it was
not already `paid`. This protects against duplicate successful webhooks for the
same order.

## Environment variables

Client and SSR Supabase access:

- `VITE_SUPABASE_URL` or `SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY` or `SUPABASE_PUBLISHABLE_KEY`

Trusted server and Edge Function access:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

Stripe checkout and status fallback:

- `STRIPE_SANDBOX_API_KEY`
- `STRIPE_API_KEY`

Stripe webhook verification:

- `PAYMENTS_SANDBOX_WEBHOOK_SECRET`
- `PAYMENTS_WEBHOOK_SECRET`

Sandbox checkout uses `STRIPE_SANDBOX_API_KEY` when present and falls back to
`STRIPE_API_KEY`. The webhook function uses `PAYMENTS_WEBHOOK_SECRET` only when
called with `?env=live`; sandbox requests require
`PAYMENTS_SANDBOX_WEBHOOK_SECRET`.

Do not expose service-role keys or webhook secrets to client code, static HTML,
or Vite `VITE_*` variables.

## Database schema touchpoints

The checkout flow depends on these tables and enums:

- `products`
  - public read policy only for active rows,
  - `slug` is unique,
  - `price_cents` and `stock` are non-negative,
  - `stock` defaults to `1`.
- `orders`
  - status enum: `pending`, `paid`, `failed`, `shipped`, `cancelled`,
  - stores customer details, shipping details, Stripe session/payment intent,
    totals, and timestamps.
- `order_items`
  - snapshots `product_slug`, `product_name`, `unit_price_cents`, and
    `quantity` at checkout time.
- `shipping_method`
  - legacy values: `inpost_locker`, `inpost_courier`,
  - current checkout values: `dpd_courier`, `dpd_pickup`.

When adding a new shipping method, update all of these places together:

1. database enum migration,
2. generated Supabase types,
3. checkout form type and UI,
4. `create-checkout` allowed methods and price/label maps,
5. any customer-facing copy in cart or checkout summaries.

## Deployment and verification checklist

Before deploying checkout or payment changes:

1. Run local code checks:

   ```bash
   npm run lint
   npm run build
   ```

2. Deploy/update Supabase Edge Functions:

   ```bash
   supabase functions deploy create-checkout
   supabase functions deploy get-order-status
   supabase functions deploy payments-webhook
   ```

3. Confirm required Supabase secrets are set for the target project.
4. Confirm Stripe webhook endpoints point to `payments-webhook` and include the
   correct `env` query parameter for sandbox or live.
5. Complete a sandbox checkout from `/checkout`.
6. Verify the resulting order row transitions from `pending` to `paid`.
7. Verify product stock is decremented once after payment.
8. Verify browser cart contents are cleared on the order confirmation page.

## Troubleshooting

### Checkout returns `Niektóre produkty nie istnieją`

The submitted product ID is not present in `products`, or the cart contains stale
localStorage data. Clear the `sahra-cart` key and re-add the product from its
current product page.

### Checkout returns `Produkt ... jest niedostępny`

The product row exists but `active` is false. React and static listing pages may
hide inactive products, but stale carts can still submit old IDs.

### Checkout returns `Brak dostępnych sztuk`

The product row has less stock than the requested quantity. The UI requests
quantity `1`, so this usually means the rug has already sold or stock was
manually set to `0`.

### The customer sees a pending confirmation page after paying

The confirmation route polls for roughly 15 seconds. If the webhook is delayed,
`get-order-status` can still mark the order paid by retrieving the Stripe session
when the `session_id` matches the order. Check:

- the order has a `stripe_session_id`,
- the confirmation URL includes `session_id`,
- the relevant Stripe key is available to `get-order-status`,
- the Stripe session has `payment_status = "paid"`.

### Webhook returns `Bad signature`

The `stripe-signature` header did not verify against the selected webhook
secret. Check whether the endpoint was called with `?env=live`, then compare it
with the configured `PAYMENTS_WEBHOOK_SECRET` or
`PAYMENTS_SANDBOX_WEBHOOK_SECRET`.

### Orders are paid but stock does not change

Stock changes happen in `payments-webhook`, not in `get-order-status`. If the
status fallback marked an order as `paid` before the webhook arrived, stock will
only decrement when Stripe successfully calls the webhook. Check webhook
delivery logs and the function logs for `Webhook handler error`.

### Cart and checkout delivery prices differ

`/koszyk` displays an estimate, while `create-checkout` calculates the
authoritative delivery amount and Stripe line items. If delivery pricing changes,
update `/koszyk`, `/checkout`, and `create-checkout` together to avoid confusing
customers.
