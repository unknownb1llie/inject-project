# Inject Store Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Account store (Valorant/Steam/Fortnite) that resells LZT Market listings with margin, charges PIX via Ascent and auto-delivers credentials to the buyer's dashboard.

**Architecture:** Next.js 16 App Router monolith (standalone Node server on Railway). Postgres via Drizzle. All money/state logic lives in `src/server/**` as plain functions with injected clients (LZT, Ascent) so it is unit-tested against a real test database with fake clients. UI is Server Components; client islands only for Three.js hero, GSAP, checkout polling, credential reveal.

**Tech Stack:** next 16.5, react 19.3, typescript strict, tailwindcss 4.3, drizzle-orm 0.45 + drizzle-kit 0.31 + pg 8, better-auth 1.7, zod 4, three 0.187, gsap 3.15 + @gsap/react, vitest 5, @playwright/test 1.66, tsx.

**Spec:** `docs/superpowers/specs/2026-12-17-inject-store-design.md`

## Global Constraints
- Money is integer cents everywhere (`*_cents: integer`). No floats past the LZT boundary.
- `ALLOWED_ORIGINS = ["personal","autoreg","self_registration","resale"]` — sent as `origin[]` to LZT and re-checked on every mapped item.
- `MAX_PRICE_CENTS` default 100000; margins `MARGIN_VALORANT|STEAM|FORTNITE` default 0.30; price rounds up to end in 90 cents.
- Ascent: `Idempotency-Key` = order id on charge, `refund-<orderId>` on refund; `expires_in: 900`; signature `HMAC_SHA256(secret, t + "." + rawBody)`, tolerance 300 s.
- Webhook dedupe on `event_id` primary key; duplicates answer 200.
- Only the process that wins `UPDATE orders SET status='purchasing' WHERE id=$1 AND status='paid'` may call LZT fast-buy.
- Credentials stored AES-256-GCM with `CREDENTIALS_KEY` (32 bytes base64); never sent to the client except decrypted in the owner's dashboard request.
- Every query that reads orders takes `userId` from the session and filters by it.
- No `any`, no `as` casts on external data (parse with zod), no `@ts-ignore`. Code/commit messages in English, UI copy pt-BR.
- Visual: bg `#131313`, surface `#1a1a1a`, line `#262626`, pink `#FF0A8C`, text `#EDEDED`; 45° chamfer via clip-path; fonts Saira Stencil One / Chakra Petch / JetBrains Mono via `next/font`; `prefers-reduced-motion` disables WebGL and long GSAP timelines.
- Ascent key in `.env.local` is LIVE: tests and e2e never call the real Ascent; `simulate` refuses when key starts with `asc_live_`.

## Review Focus
1. `charge.paid` arrives after the local order already moved to `expired` (customer paid late) → still fulfill, never drop the money. Test in Task 8.
2. LZT item whose `price_currency` ≠ `brl` → skipped by sync, never priced with the wrong currency. Test in Task 4.
3. A logged-in user requests `/checkout/<someone else's order>` or its status/credentials → 404. Test in Task 8 (`getOrderForUser`).
4. Two buyers hit "comprar" on the same listing at once → exactly one order; the other gets `listing_reserved`. Test in Task 8.
5. Fast-buy returns `retry_request` forever / network error → order ends `needs_attention` (not stuck in `purchasing`, not refunded blindly while LZT may have charged). Test in Task 8.

---

### Task 1: Scaffold, env and tooling
**Files:** Create `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts`, `src/lib/env.ts`, `src/lib/env.test.ts`, `scripts/db.mjs`
**Produces:** `serverEnv()` → typed object (zod-parsed, lazy, cached); `npm run db:start|db:stop`, `test`, `typecheck`, `lint`, `build`.
- [ ] Scaffold with create-next-app (TS, App Router, Tailwind, ESLint, `src/`), `git init`, set `output: "standalone"`.
- [ ] Test: `serverEnv` throws listing missing keys; parses margins as numbers; defaults `MAX_PRICE_CENTS=100000`.
- [ ] Implement `src/lib/env.ts`; `scripts/db.mjs` wraps `pg_ctl` for `.pgdata` on port 5433.
- [ ] `npm test` green, commit.

### Task 2: Database schema
**Files:** `src/server/db/schema.ts`, `src/server/db/client.ts`, `drizzle.config.ts`, `drizzle/*`, `tests/db.ts`
**Produces:** tables `listings`, `orders`, `order_credentials`, `webhook_events` + Better Auth tables; `db` (drizzle node-postgres); `orderStatus` enum `pending_payment|paid|purchasing|delivered|expired|canceled|refunding|refunded|needs_attention`; partial unique index `orders_active_listing` on `listing_id` where status in (`pending_payment`,`paid`,`purchasing`,`delivered`); `tests/db.ts` `resetTestDb()` truncates all.
- [ ] Write schema, generate migration, apply to dev and test DB, commit.

### Task 3: Pricing
**Files:** `src/server/pricing.ts`, `.test.ts`
**Produces:** `toCents(price: number): number`; `applyMargin(costCents, margin): number` (ceil, end in 90); `isSellable(priceCents, max): boolean`.
- [ ] Tests: `applyMargin(1000, 0.3) === 1390`; `applyMargin(1001, 0.3) === 1390`(1301.3→1390); `applyMargin(1350,0)===1390`; `toCents(12.345)===1235`; over max false. Implement, commit.

### Task 4: LZT client, mappers, fixtures
**Files:** `src/server/lzt/{client,schemas,mappers,fixtures}.ts` + tests
**Produces:** `type Game = "valorant"|"steam"|"fortnite"`; `interface LztClient { search(game, cursor?): Promise<{items: LztItem[]; nextCursor: string|null}>; getItem(id): Promise<LztItem|null>; fastBuy(id, price): Promise<FastBuyResult> }`; `FastBuyResult = {kind:"ok"; login; password; email?: {login,password}} | {kind:"sold"|"price_changed"|"no_balance"|"retry"|"error"; message}`; `mapItem(game, item, cfg): NewListing | null` (null when currency ≠ brl, origin not allowed, over max); `createLztClient(env)` returns fixtures client when `LZT_USE_FIXTURES=true`.
- [ ] Tests: mapper per game extracts attrs (valorant rank/skins/agents/region/level; steam games/level/country/cs2; fortnite skins/vbucks/level/pickaxes); rejects `phishing` origin; rejects `usd`; fastBuy error classification from `{"errors":["This item is sold."]}` → `sold`, `retry_request` → `retry`, "not enough money" → `no_balance`. Implement with fetch + zod, commit.

### Task 5: Catalog sync
**Files:** `src/server/catalog/{sync,queries}.ts` + test, `src/app/api/cron/sync/route.ts`, `scripts/sync.ts`
**Produces:** `syncGame(db, lzt, game, cfg): Promise<{upserted; removed}>` (max 5 pages, 3.1 s apart against real API); `listListings(db, game, filters, cursor)`; `getListing(db, id)`; route checks `Authorization: Bearer CRON_SECRET` → 401 otherwise, also runs `sweepStuckOrders`.
- [ ] Tests (test DB + fake LZT): upserts, marks missing as unavailable, keeps listing reserved by an active order unavailable-safe. Implement, commit.

### Task 6: Credential crypto
**Files:** `src/server/crypto.ts` + test. **Produces:** `encrypt(plain: string): {ciphertext,iv,tag}` / `decrypt(...)` (base64 fields).
- [ ] Tests: round-trip; tampered tag throws. Implement, commit.

### Task 7: Ascent client and signature
**Files:** `src/server/ascent/{client,signature,schemas}.ts` + tests
**Produces:** `verifyAscentSignature(rawBody, header, secret, nowSec): boolean`; `interface AscentClient { createCharge({orderId, amountCents, description}): Promise<Charge>; refund(chargeId, orderId): Promise<Refund>; getCharge(id) }`; `parseAscentEvent(raw): AscentEvent`.
- [ ] Tests: valid sig true; tampered body false; t older than 300 s false; malformed header false. Implement, commit.

### Task 8: Orders service and webhook
**Files:** `src/server/orders/{create,webhook,fulfill,queries,sweep}.ts` + tests, `src/app/api/webhooks/ascent/route.ts`, `src/app/api/orders/[id]/route.ts`
**Produces:** `createOrder(deps, userId, listingId)` → `{ok:true, orderId} | {ok:false, reason:"not_found"|"unavailable"|"listing_reserved"|"price_changed"}`; `handleAscentEvent(deps, event)` → `{fulfill?: orderId}`; `fulfillOrder(deps, orderId)`; `getOrderForUser(db, userId, orderId)`; `getCredentialsForUser`; `sweepStuckOrders(deps)`.
- [ ] Tests: concurrent createOrder on same listing → one `listing_reserved`; duplicate event processed once; paid → delivered with encrypted creds; sold → refunded with `refund-<id>` key; retry exhausted → `needs_attention`; paid after expired → still fulfilled; other user's order → null. Implement; webhook route reads `req.text()`, verifies, responds 200, fulfils in `after()`. Commit.

### Task 9: Auth
**Files:** `src/server/auth.ts`, `src/app/api/auth/[...all]/route.ts`, `src/lib/auth-client.ts`, `src/server/session.ts`
**Produces:** `getSession(): Promise<{userId,email,name}|null>`, `requireUser()` (redirects `/entrar`). Email+password, min 8 chars.
- [ ] Generate Better Auth schema into Drizzle (Task 2 migration amended before first commit or new migration), commit.

### Task 10: Design system + home
**Files:** `src/app/layout.tsx`, `src/app/globals.css`, `src/components/ui/*` (Chamfer, Button, Badge, Field), `src/components/site/{Header,Footer}.tsx`, `src/components/home/{HeroScene,Hero,Portals}.tsx`, `public/brand/*` (optimized webp from `Inject Imgs`)
- [ ] Convert logos/banner to webp; build tokens + components; Three.js hero (instanced chamfered blades + butterfly sprite particles, mouse parallax, pauses offscreen, disabled with reduced motion); GSAP diagonal reveals. Commit.

### Task 11: Catalog + detail
**Files:** `src/app/(store)/[game]/page.tsx`, `src/app/(store)/conta/[id]/page.tsx`, `src/components/catalog/*`
- [ ] Ledger rows, per-game filters via search params (zod-parsed), empty/error/loading states, `buyAction` server action → `createOrder` → redirect. Commit.

### Task 12: Auth pages, checkout, dashboard
**Files:** `src/app/(auth)/{entrar,criar-conta}/page.tsx`, `src/app/checkout/[id]/page.tsx` + `CheckoutStatus.tsx`, `src/app/painel/page.tsx` + `CredentialReveal.tsx`
- [ ] Checkout polls `/api/orders/[id]` every 4 s, copy button, timer; dashboard lists orders, reveals creds via server action. Commit.

### Task 13: E2E, verification, deploy config
**Files:** `playwright.config.ts`, `e2e/store.spec.ts`, `railway.json`, `README.md`
- [ ] E2E with `LZT_USE_FIXTURES=true` and `ASCENT_FAKE=true` (in-process fake Ascent client): signup → catalog → buy → checkout → fake-paid webhook signed with test secret → dashboard shows creds; desktop + mobile. Run typecheck, lint, test, build, e2e. Commit.
