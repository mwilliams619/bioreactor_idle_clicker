# Bioreactor (idle clicker)

Portrait mobile idle clicker about synthetic biology. Tap the bioreactor for $, tap the petri dish for
research points (RP), unlock organisms (chassis) and real products. Simple surface; the science lives in the codex.

`PLAN.md` is the source of truth and wins over `docs/DESIGN.md`. Build one milestone per session and stop at
its "Done when" checks. M2 ends with a human playtest: do not start M3 until the user approves.

## Rules
- Local only: no backend, accounts, analytics, ads, purchases or cloud services.
- All code, no game editor.
- `src/core/` is pure TypeScript with no DOM access (no `window`, `document`, `localStorage`, Preact).
  Pass storage in as a parameter. `tests/purity.test.ts` enforces this for `src/core/` and `src/data/`.
- All balance numbers live in `src/data/balance.ts`; unlock costs in `chassis.ts` and `products.ts`.
  Card text comes from `docs/cards.csv`: never edit `src/data/cards.ts` by hand, and keep text out of components.
- Core API: `tick(state, dtSeconds) => state`, `apply(state, action) => state`. The UI dispatches actions
  and renders state; it never computes costs or rates.
- Do not add mechanics. DESIGN.md's "What Was Cut" list is binding.
- Do not invent scientific facts. Unsourced claims stay `verified: false`. Only the user sets `verified: true`.
- Product icons are generic objects: no logos, brand names or recognisable packaging.

## Stack
TypeScript (strict), Vite, Preact + signals, plain CSS, one `<canvas>` for the bioreactor, Vitest,
Playwright (one smoke test), `localStorage` saves, PWA. No Phaser, no big-number library (plain doubles).

## Commands
- `npm run dev`: dev server (open at 390×844 in device mode)
- `npm run dev -- --host`: same, reachable from a phone on the same Wi-Fi
- `npm run build`: typecheck + production build
- `npm test`: Vitest unit tests (`tests/**/*.test.ts`)
- `npm run test:e2e`: Playwright smoke test at 390×844 (builds and previews first)
- `npm run sim`: headless balance simulation (`scripts/sim.ts`)
- `npm run cards [export.csv]`: import card text from the sheet into `src/data/cards.ts` and `docs/SCIENCE_REVIEW.md`
- `npm run check`: content release gate (`scripts/check-content.ts`)

## Layout
```
src/core/   state economy actions tick offline prestige save format  (pure logic)
src/data/   chassis products balance tutorial                        (numbers and text)
src/ui/     Preact components + app.css
scripts/    sim.ts check-content.ts
tests/      unit tests; tests/e2e/ Playwright
docs/       DESIGN.md SCIENCE_REVIEW.md
```
