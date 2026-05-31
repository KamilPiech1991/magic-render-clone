# AGENTS.md

Guidance for AI agents working in this repository.

## Project overview

**SAHRA** is a Polish e-commerce storefront for handmade Berber rugs. It is a single app (not a monorepo):

- **TanStack Start + React** (`src/`) — routing, cart (`/koszyk`), checkout (`/checkout`), order status
- **Static HTML** (`public/sahra-*.html`) — marketing and shop UIs, often embedded in React routes via iframes
- **Hosted Supabase** — products, orders, auth (project `njfvdiggggawmwvvrqce`)
- **Supabase Edge Functions** (`supabase/functions/`) — Stripe checkout and webhooks (deployed separately; not started by `npm run dev`)
- **Cloudflare Workers** (`wrangler.jsonc`) — production SSR deploy target

## Standard commands

From repo root:

| Task | Command |
|------|---------|
| Install | `npm install` |
| Dev server | `npm run dev` |
| Lint | `npm run lint` |
| Format | `npm run format` |
| Build | `npm run build` |
| Typecheck | `npx tsc --noEmit` |

There is **no test script** or test runner configured in `package.json`.

## Cursor Cloud specific instructions

### Dev server

- Run **`npm run dev`** (Vite). In this Cloud Agent / Lovable sandbox, the dev server binds to **port 8080** with a fixed host/port via `@lovable.dev/vite-tanstack-config` — do not override port in `vite.config.ts` (the config file warns that duplicate plugins will break the app).
- Use a **tmux** session for long-running dev (e.g. `vite-dev`): `tmux -f /exec-daemon/tmux.portal.conf new-session -d -s vite-dev -c /workspace -- npm run dev`
- Verify: `curl -s -o /dev/null -w "%{http_code}" http://localhost:8080/` should return `200`.

### External services (not started locally)

| Service | Role |
|---------|------|
| **Hosted Supabase** | Required for shop catalog, search, auth, cart product lookups |
| **Supabase Edge Functions** (cloud) | Required for full checkout (`create-checkout`, `get-order-status`, `payments-webhook`) |
| **Stripe** | Required for payment redirect in checkout E2E |

Credentials live in `.env` and `.env.development` (`VITE_SUPABASE_*`). Static `public/*.js` also embeds the Supabase anon key for iframe pages.

**Optional:** `supabase start` / `supabase functions serve` for a fully local backend — the repo is configured for the hosted project by default.

### Lint caveats

`npm run lint` runs `eslint .` over the whole tree. Most findings are in **`public/`** (legacy HTML/JS) and **`supabase/functions/`** (Deno). TypeScript in `src/` typechecks cleanly with `npx tsc --noEmit`. Do not assume lint must be zero before shipping unless you are fixing those areas.

### Build

`npm run build` produces client assets and `dist/server/` for Cloudflare Workers. Dev workflow does not require Wrangler.

### Hello-world / smoke test

1. Open `http://localhost:8080/` (homepage iframe).
2. Open `http://localhost:8080/sklep` — products should load from Supabase.
3. Open a product (e.g. `/produkt/berber-multicolour-01`).
4. Open `http://localhost:8080/koszyk` (React cart; may be empty).

Full purchase flow needs deployed edge functions and Stripe secrets on Supabase.
