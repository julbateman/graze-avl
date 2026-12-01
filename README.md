# Graze AVL

**A live map of where Asheville's food trucks are right now.**

[![CI](https://github.com/julbateman/graze-avl/actions/workflows/ci.yml/badge.svg)](https://github.com/julbateman/graze-avl/actions/workflows/ci.yml)

**Live:** [graze-avl.com](https://www.graze-avl.com) · **Case study:** [Graze AVL case study](docs/case-study.md)

<p>
  <img src="docs/case-study/map.jpg" alt="The Graze map on a phone, with muted pins for scheduled trucks" width="260">
  <img src="docs/case-study/truck-drawer.jpg" alt="A truck's details drawer" width="260">
</p>

## Why I built it

In Asheville, a food truck's schedule lives in an Instagram story, a brewery's Facebook post, or word of mouth. Customers miss the trucks they love, and trucks lose foot traffic they'd have had if people knew where they were.

Graze collapses that into one map. The whole product rests on one idea: **the map has to be trustworthy.** A sparse map people believe beats a full one they don't. Most of the interesting decisions below come from protecting that.

I built it on my own time as a working product and a place to show how I make engineering and design decisions on a map-based app.

## What it does

- **Customers** open a live map of trucks that are out now or scheduled today, filter to live-only, favorite trucks, and quietly flag a truck that isn't really there.
- **Truck owners** set a recurring weekly schedule, then go live at a named venue in two taps. Their pin closes itself when the shift ends.
- **Admins** seed the map with known trucks before launch. Real owners can then claim their truck, with admin approval and a magic-link handoff.

## Stack

| Layer | Choice |
| --- | --- |
| App | Next.js 16 (App Router), React 19, TypeScript (strict) |
| Map | Mapbox GL JS via `react-map-gl`, clustering with `supercluster` |
| Data | Supabase: Postgres with row-level security, Auth, Realtime, Storage |
| Styling | Tailwind CSS 4 |
| Email | Resend + React Email |
| Hosting | Vercel; session cleanup runs on a GitHub Actions schedule |
| Quality | Vitest, Playwright, ESLint, `tsc --noEmit`, GitHub Actions |

## Key decisions

**1. A schedule is a prediction, not proof.** Recurring schedules create *scheduled* sessions, shown as muted pins. Only the owner tapping "Go live" turns a pin live. An earlier version promoted scheduled sessions to live automatically, which was exactly the stale-listing problem the app exists to solve. See [`lib/sessions/schedule-window.ts`](src/lib/sessions/schedule-window.ts).

**2. Stale pins disappear on two layers.** A scheduled job closes expired sessions every ten minutes, and the client also hides any session past its end time without waiting for the job ([`lib/sessions/visibility.ts`](src/lib/sessions/visibility.ts)). Cleanup used to run inside the homepage render, so it ran on every page view and never overnight. It now has its own authenticated cron route.

**3. Cluster by venue first, then by distance.** Three trucks at one brewery become one pin with a count before proximity clustering runs. Cluster pins carry summed live and total counts, so a cluster can say "3 live" without walking its children ([`lib/map/`](src/lib/map/)).

**4. Encouraging by default.** There are no star ratings or written reviews. The planned recommend feature is a growing count, never a percentage, and gated to customers within 300 m of a live truck ([`lib/geo.ts`](src/lib/geo.ts)). Flags never appear publicly, only in admin review.

**5. Security lives in the database.** Row-level security enforces every data rule. Claiming a truck checks five conditions server-side, and the final update is guarded on `claimed = false`, so an approved claim can only be used once ([`lib/claims.ts`](src/lib/claims.ts)). That check replaced an earlier flow that trusted a truck id from the client. In the same review, migration `00005` stopped users from setting `is_admin` on their own profile through the public REST API, by replacing table-wide grants with column grants.

## Tests

```bash
npm test            # Vitest unit tests
npm run test:e2e    # Playwright end-to-end tests
```

### Unit tests (Vitest)

Unit tests cover the logic the map's trustworthiness depends on:

- **Schedule → session windows.** Eastern-time conversion across EDT and EST, the "still Friday in Asheville after UTC midnight" case, and never creating a pin whose window has already ended.
- **Map visibility.** Sessions vanish the moment they end, and hidden trucks and venues stay hidden.
- **Clustering.** Venues merge at city zoom and split at street zoom, counts add up, and edge-of-screen pins don't drop.
- **Venue grouping.** String coordinates from Postgres numerics, and venues with missing coordinates.
- **Distance.** The haversine maths and the 300 m gate.
- **Venue page scraper.** Parsing a saved copy of a brewery's schedule page, plus the defensive cases. These tests caught a bug where "Friday–Sunday" parsed as Sunday through Friday.

The React-free logic lives in `src/lib/`. The hooks and components are thin wrappers around it, which keeps it testable.

### End-to-end tests (Playwright)

[`e2e/live-map.spec.ts`](e2e/live-map.spec.ts) walks through the main customer flow on a phone-sized viewport: open the map, filter to "Live now", open a truck from its pin, open a venue with two trucks, switch to list view, and dismiss the welcome modal.

The tests run a real production build of the app, with two pieces swapped out so they're deterministic and need no secrets:

- **Supabase** is replaced by a small mock server ([`e2e/support/mock-supabase.mjs`](e2e/support/mock-supabase.mjs)) that serves fixture sessions relative to the current time.
- **Mapbox** gets an empty base style. Truck pins are DOM markers, so they still render and can be clicked.

The fixtures deliberately include a session still marked live after its end time and a live session for a hidden truck. The first test asserts that neither ever reaches the map. Every test also fails if any request leaves the test environment.

Writing these fixtures turned up a bug. The "N trucks live now" strip was a separate server-side count, so it included hidden trucks and never updated after the page loaded. It now counts the same sessions as the pins.

## Running it locally

Requires Node 22+ and a Supabase project (the free tier works).

```bash
cp .env.local.example .env.local   # fill in Mapbox and Supabase keys
npm install
npm run dev
```

Apply the schema in `supabase/migrations/` in order, then optionally load `supabase/seed.sql`.

| Script | What it does |
| --- | --- |
| `npm run dev` | Next.js dev server on :3000 |
| `npm run lint` | ESLint (Next core-web-vitals and React Compiler rules) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest unit tests |
| `npm run test:e2e` | Playwright; builds into `.next-e2e` against the mocks. Run `npx playwright install chromium` once first |

CI runs lint, typecheck, unit tests, and the Playwright suite on every push and pull request.

## Project layout

```
src/
  app/            routes: map, owner dashboard, admin, claim flow, API routes
  components/     UI; map/ holds the live map, pins, and drawers
  hooks/          data and map hooks (realtime sessions, clustering, location)
  lib/            framework-free logic, unit-tested
    map/          venue grouping and clustering
    sessions/     schedule windows and visibility rules
    scrape/       venue schedule page parsers
supabase/
  migrations/     schema, RLS policies, security-definer functions
e2e/              Playwright tests, mock Supabase server, fixtures
```

## How I used AI

<!--
  TODO (Juliette): rewrite this in your own words before publishing.
  Keep only what is true. Bracketed lines are prompts, not claims.
-->

I built Graze with Claude (Claude Code) as a pair programmer. I wrote the product spec in `docs/` and `features/` first (the core loop, the data model, and the trust and security rules), then worked through it with Claude.

Claude drafted much of the implementation, the test suite, and the extraction of map and schedule logic into testable modules. I reviewed each change before it merged.

[What did you check or verify yourself? For example: reading each test against the behaviour you wanted, trying the claim flow as a non-owner, checking timezone handling around daylight saving time.]

[Where did you push back on or rewrite what Claude produced?]

## What's next

Near term: the recommendation system, and the morning digest and live push notifications.
