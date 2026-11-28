# Save

**Buy normally. We watch what happens afterward.**

Save is an MVP of a purchase-protection agent. It watches prices after you buy something,
checks the retailer's price-adjustment policy, and tells you when you can get money back.
When you can, it prepares the claim for you.

This build is a **no-login, no-data-collection demo**. Purchases, retailers and policies are
fictional placeholders, and everything you do is saved in your browser's `localStorage`.

## Run it

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm test         # domain rules (Vitest)
pnpm typecheck && pnpm lint
pnpm build && pnpm start
```

## Device-based routing

Every screen exists three times, with a layout built for each device:

| Device  | Experience |
|---------|------------|
| Mobile  | A Tinder-style card stack. Swipe right to claim, left to skip, with a bottom tab bar (For You · Purchases · Activity). |
| Tablet  | Hybrid: the swipe deck beside a compact savings summary and lists, plus a navigation rail. |
| Desktop | Dashboard: a sidebar, stat tiles, and dense tables for price drops, claims and watched items. |

How it works:

- `src/proxy.ts` (Next.js 16's renamed middleware) rewrites the public URL (`/`, `/purchases`,
  `/purchases/:id`, `/claims`, `/activity`, `/add`, `/settings`) to `app/mobile`, `app/tablet`
  or `app/desktop`. URLs never show the device, and direct visits to `/mobile/...` redirect to the
  public URL.
- The proxy picks a device in this order: a pinned view (the `save-view` cookie or `?view=mobile|tablet|desktop`)
  → the viewport the browser measured (the `save-viewport` cookie) → the user agent.
- `DeviceSync` measures the real viewport and reloads once if the server guessed wrong. Typical
  cases: iPadOS reporting a Mac user agent, a resized desktop window, or a phone in landscape.
- Settings → Layout lets you pin a view. `?view=auto` returns to automatic.

> If you deploy behind a CDN other than Vercel, make sure the cache keys on the `User-Agent`
> and `Cookie` headers (or serve HTML as private). The same URL returns different HTML per device.

## Product model

`src/lib/domain` is pure TypeScript with no React or I/O, so it can move to a server unchanged.

- **Data model** (`types.ts`): Purchase → PurchaseItem → Product, plus PriceObservation, Claim
  and ActivityEvent, following PRD §19. Money is stored as integer cents. No payment details or
  receipt images are stored.
- **Retailer policies are data** (`src/data/retailers.ts`): window, eligible channels,
  qualifying price types and conditions, exclusions, required documentation, claim method,
  and how the retailer confirms and pays out.
- **Eligibility engine** (`evaluate.ts`): OBSERVE → DECIDE. It reads the latest price snapshot
  and runs every policy check (lower price, exact product match, sold by the retailer,
  qualifying price type, condition, stock, channel, window). From that it derives the lifecycle
  state: `MONITORING`, `PRICE_DROP`, `ELIGIBLE`, `NOT_ELIGIBLE`, `CLAIM_*`, `EXPIRED` or
  `RECOVERED`.
- **Exact matching** (PRD §12): an item added without a SKU, UPC, ASIN or item number stays in
  `PRICE_DROP` until you confirm it's the same product.
- **Prepared claims** (`claim-message.ts`): PRD Level 3. You get a ready-to-send request, where to
  send it, and what documents to have ready.
- **Skips**: a skipped drop comes back if the price drops further, or 2 days before the window closes.
- **Notifications** (`activity.ts`): in-app only, and money-first ("We found $120 you can get back").
- Savings are always labeled **potential**. The retailer confirms the final amount.

## Demo controls

Use the flask icon, or Settings → Demo:

- **Run price check** simulates the background price monitor. Prices move, lower prices that
  don't qualify appear, and at least one new drop is guaranteed.
- **Skip ahead one day** moves the demo clock forward, so window reminders and expiry can be seen.
- **Reset / Start empty** restores the sample purchases or clears everything.

## Stack

Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS v4, shadcn/ui-style
components written into the repo on top of Radix, Motion (the deck gestures), Zustand (browser
state), Sonner (toasts) and Vitest.

## Not in this MVP

There's no accounts, database, real price feeds, OCR, email sending, or retailer integrations.
The domain layer and data model are shaped so a Postgres store, a job queue and the
Python/Playwright price service from the PRD can be added without changing the rules.
