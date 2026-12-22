# Bioreactor Idle Clicker: Build Plan

**For Claude Code.** Put this file and the design notes (`docs/DESIGN.md`) in an empty repo.
This plan wins where the two disagree.

**Kickoff prompt**

> Read PLAN.md and docs/DESIGN.md. Write a short CLAUDE.md from sections 1-2, then build Milestone 0 only.
> Stop when its "Done when" checks pass, show me how to run it, and list anything you had to assume.

Then: "Build Milestone N. Stop at its checks." One milestone per session, one commit or more per milestone.

---

## 1. What we're building

A portrait mobile idle clicker about synthetic biology. Tap a bioreactor for money, tap a petri dish for
research points (RP), unlock organisms and real products. The surface stays simple; the science lives in a codex.

**Working rules**

- Local only. No backend, accounts, analytics, ads, purchases or cloud services.
- All code, no game editor.
- Game logic is pure TypeScript with no DOM access, so it can be tested and simulated.
- All balance numbers and card text live in data files, never in components.
- Do not add mechanics. The design notes' "What Was Cut" list is binding.
- Do not invent scientific facts. Unsourced claims stay `verified: false` (section 6).

## 2. Stack and layout

TypeScript (strict), Vite, Preact with signals, plain CSS, one small `<canvas>` for the bioreactor, Vitest,
Playwright for one smoke test. Saves go in `localStorage`. Ships as a PWA; Capacitor wrapping is a later option.

Why not Phaser: this is mostly buttons, lists and text, which the DOM handles better.

```
src/
  core/      state.ts  economy.ts  actions.ts  tick.ts  offline.ts  prestige.ts  save.ts  format.ts
  data/      chassis.ts  products.ts  balance.ts  tutorial.ts
  ui/        App  TopBar  Bioreactor  PetriDish  UpgradeBar  BottomNav  Notebook  ProductCard  Scientists
  assets/icons/
scripts/     sim.ts  check-content.ts
tests/
docs/        DESIGN.md  SCIENCE_REVIEW.md
```

Core API: `tick(state, dtSeconds) => state` and `apply(state, action) => state`.
UI dispatches actions and renders state; it never calculates costs or rates itself.

## 3. Decisions made here

The design notes left these open or contradicted themselves. Change any before Milestone 1.

| # | Question | Decision |
|---|---|---|
| 1 | One active product, or all at once? | All unlocked products earn at once. The selected one only sets the bioreactor's colour and bubbles. |
| 2 | Riboflavin comes before any chassis in the tutorial, but needs Yeast | The player starts with Yeast studied. Riboflavin is free after 5 taps. |
| 3 | "Beer → Ethanol → Liquor" track has no cards | Cut as a track. Beer and spirits appear in Ethanol's icon and text. |
| 4 | "~20 products" | The notes list 26. Superseded by decision 12. |
| 5 | Follistatin is missing from the chassis table | Goes under Moonshot chassis. |
| 6 | Research costs "RP + time/scientists" | RP only. No timers. |
| 7 | Are moonshots purchasable? | Yes, all of them. |
| 8 | Scientist tiers | Grad Student → Postdoc → PI. |
| 9 | Prestige affects output only | **It must also multiply RP.** See section 4. |
| 10 | What survives a freeze? | One chosen product, its chassis, the permanent bonus, codex text already revealed. Everything else resets, including RP and scientists. |
| 11 | Taps fade once income grows (M2 playtest) | Add a fourth upgrade, Tap power. It raises what each tap pays, on both dishes. |
| 12 | Card sheet (Dec 2026) replaces the design notes' cards | 8 chassis and 33 products. New chassis: *Clostridium autoethanogenum*. Lovastatin replaces the polyketide antibiotic, Cultivated chicken replaces Chicken nuggets, and Waste-gas acetone replaces CO₂-derived acetone. Sophorolipids sit under Yeast and Norleucine under E. coli. |

## 4. Economy v1

Starting values, from a quick simulation. Expect to tune them.

### Formulas

```
bio(L)       = L * 2^floor(L / 25)
effMicrobes  = min(M, 2*S) + 0.25 * max(0, M - 2*S)      // Sensors cap Microbes
$/s          = sum(product.base) * bio(B) * (1 + 0.05*(S-1)) * 1.08^(effMicrobes - 1) * prestige
$ per tap    = bio(B) * prestige + (0.02 + 0.01*(T-1)) * $/s
RP/s         = sum(scientists * rate) * prestige
RP per tap   = 0.5 * prestige + (0.05 + 0.005*(T-1)) * RP/s
```

B, S, M and T (Tap power) start at level 1. Level-up cost = `base * growth^(level - 1)`. Hire cost = `base * growth^owned`.

| Buy | Base $ | Growth | Effect |
|---|---|---|---|
| Bioreactor | 15 | 1.22 | see `bio` |
| Sensors | 100 | 1.35 | +5% output, raises Microbes cap by 2 |
| Microbes | 50 | 1.28 | ×1.08 output while under the cap |
| Tap power | 200 | 2.00 | each tap pays +1% of $/s and +0.5% of RP/s |
| Grad Student | 100 | 1.30 | 0.2 RP/s |
| Postdoc | 100,000 | 1.35 | 2 RP/s |
| PI | 100,000,000 | 1.40 | 20 RP/s |

**Scientist assignment** (Milestone 4, not in the simulation): each scientist assigned to a chassis gives -1% research
cost (max -25%) and +2% output (max +50%) for that chassis. Assigned scientists still produce RP. Re-run the sim after adding it.

**Taps:** ignore anything over 15 per second.
**Offline:** RP and $ at the current rates, up to 8 hours. Rates cannot change while away, so this is `rate * seconds`.
**Numbers:** the full tree passes 1e22. Plain doubles are fine; no big-number library. Format as K, M, B, T, then scientific.

### Unlock costs

"Sim time" is elapsed time for a player who taps for 20 minutes, then returns for 3 minutes every half hour.

In unlock order, with times from `npm run sim`. Organism for each product: `src/data/products.ts`.

| Chassis or product | RP | Base $/s | Sim time |
|---|---|---|---|
| **Yeast** | start | | 0 |
| Riboflavin | 0 | 1 | 0.0 min |
| Ethanol | 93 | 2 | 0.9 min |
| **E. coli** | 330 |  | 2.6 min |
| Lactic acid | 490 | 5 | 4.1 min |
| Artemisinin precursor | 830 | 8 | 5.9 min |
| 1,3-Propanediol | 4.30K | 14 | 8.6 min |
| Insulin | 10.0K | 25 | 11.8 min |
| **Pseudomonas putida** | 41.0K |  | 17.9 min |
| Rhamnolipids | 84.0K | 50 | 30.0 min |
| Muconic acid | 84.0K | 90 | 31.8 min |
| Sophorolipids | 430K | 150 | 1.0 h |
| **Stem cells** (needs E. coli) | 430K |  | 1.5 h |
| Ground meat | 790K | 300 | 2.0 h |
| Sausage | 790K | 500 | 2.0 h |
| Cultivated chicken | 1.10M | 900 | 2.5 h |
| **Aspergillus** | 1.30M |  | 3.0 h |
| Citric acid | 1.30M | 1.80K | 3.5 h |
| **Clostridium autoethanogenum** | 2.50M |  | 4.0 h |
| Waste-gas ethanol | 2.50M | 2.20K | 5.0 h |
| Feed protein | 2.50M | 2.60K | 5.5 h |
| Lovastatin | 3.20M | 3.00K | 6.0 h |
| Ergothioneine | 3.20M | 5.00K | 7.0 h |
| Isopropanol | 3.50M | 6.50K | 7.5 h |
| **Streptomyces** | 3.80M |  | 8.5 h |
| L-Propargylglycine | 3.80M | 10.0K | 9.0 h |
| Ethylene | 4.00M | 12.0K | 10.0 h |
| Ethylene glycol (MEG) | 4.00M | 14.0K | 10.5 h |
| Norleucine | 4.40M | 17.0K | 11.5 h |
| Polyethylene | 5.00M | 22.0K | 12.5 h |
| Fluorinated amino acid | 7.00M | 30.0K | 13.5 h |
| **Moonshot chassis** | 7.50M |  | 14.5 h |
| Space carotenoids | 7.50M | 60.0K | 16.0 h |
| Isoprene | 8.00M | 80.0K | 17.0 h |
| Steak | 8.20M | 100K | 18.0 h |
| Follistatin | 12.0M | 150K | 20.0 h |
| AI-designed phage | 12.0M | 250K | 21.5 h |
| De novo binder protein | 16.0M | 400K | 23.5 h |
| Waste-gas acetone | 20.0M | 700K | 26.5 h |
| Xenobots | 24.0M | 1.20M | 29.5 h |
| Transplant organs | 36.0M | 2.50M | 33.5 h |

### Prestige: "Freeze the strain"

- Available once Aspergillus is studied (about 3 hours in).
- Bonus gained = `10% * floor(log10(lifetime $ this run) - 10)`, minimum 10%. Bonuses add up across freezes.
  A freeze at 3 hours gives about +40%; at the end of the tree, about +120%.
- The bonus multiplies **both money and RP**. Unlocks are gated by RP, so an output-only bonus is nearly worthless:

| Bonus | Full tree |
|---|---|
| None | 30.5 h |
| ×10 money only | 25 h |
| ×1.5 money and RP | 20.5 h |
| ×2 money and RP | 15.5 h |

### `scripts/sim.ts`

Run the real `core/` code headlessly with a greedy buyer that acts only while the app is "open".
It buys unlocks in sim-time order. Print the table above plus the longest wait between unlocks.
Check three profiles: active (above), lazy (2 minutes every 4 hours), and post-freeze.

**Targets:** tutorial done in 2-4 min; Pseudomonas in 15-25 min; Aspergillus in 2.5-4 h; full tree in 25-35 h;
no wait over 5.5 h for the active profile.

## 5. Milestones

### M0: Skeleton
Scaffold the stack, folders, CLAUDE.md, and scripts: `dev`, `build`, `test`, `sim`, `check`.
**Done when:** the app shows an empty portrait layout at 390×844, and build and tests pass.

### M1: Core economy, no UI
State, formulas, actions, tick, save/load with a version number, offline earnings, sim.
**Done when:**
- Unit tests cover every formula, the Sensors cap on both sides, unaffordable purchases, and locked products.
- One 60 s tick equals sixty 1 s ticks.
- The save round-trips; a corrupt save falls back safely and keeps a backup copy.
- `npm run sim` meets the targets.

### M2: Playable screen
Top bar, tappable bioreactor and petri dish, three upgrade buttons, hiring, plain product list. Placeholder art.
Bioreactor bubbles respond to taps and take the selected product's colour. Add buy ×1 / ×10 / Max.
**Done when:** a new player can reach Insulin on a phone; tap targets are at least 44 px; it holds 60 fps while tapping.

**Stop here for a human playtest. Do not start M3 until I say the tapping feels good.**

### M3: Tutorial and Lab Notebook
Tutorial: 5 taps → free Riboflavin → prompt to tap the petri dish → study E. coli → done. Skippable, and resumes after a reload.
Notebook: Chassis tab and Products tab. Cards show badge, icon, one-liner, nerd note and game stats.
Locked moonshot cards show their name, badge and nerd note.
When Microbes exceed the Sensors cap, show it on the button with a link to "you can't control what you can't measure".
**Done when:** the Playwright test completes the tutorial from a clean save, and all 33 products and 8 chassis render from data.

### M4: Scientists and prestige
Assign scientists to a chassis. Freeze flow: one button, one sentence, choose the product to keep, confirm.
**Done when:** tests cover exactly what resets and survives, and the sim still meets its targets with assignment on.

### M5: Art, sound, polish
32×32 pixel icons of everyday items, one per product, drawn at integer scale. Short sounds with a mute toggle.
Offline "while you were away" summary. Reduced-motion support. Badges use text as well as colour.
Icons are generic objects: no real logos, brand names or recognisable packaging.
**Done when:** every product has an icon and none relies on the placeholder.

### M6: Content lock and release build
Finish section 6. Add PWA manifest, offline cache, save export/import.
**Done when:** `npm run check` passes with no unverified content, and the installed PWA works in airplane mode.

## 6. Content and science review

```ts
type Product = {
  id: string; name: string; chassis: ChassisId;
  rpCost: number; baseRate: number; icon: string; color: string;
  status: 'available' | 'development' | 'moonshot';
  oneLiner: string;            // 90 characters max
  nerdNote: string;            // 280 characters max
  realHost?: string;           // when the real organism differs from the game branch
  sources: string[]; verified: boolean; reviewedOn?: string;
}
```

`check-content.ts` fails the release build if any product lacks a source, icon or review date, or is `verified: false`.
Claude Code drafts text from DESIGN.md. **I** set `verified: true`.

### Corrections to the design notes

Handled in the card sheet (`docs/cards.csv`). Open checks are listed in `docs/SCIENCE_REVIEW.md`.

| Item | Problem | Do this |
|---|---|---|
| Chicken nuggets | Believer Meats cleared FDA and USDA in 2025, then shut down that December ([source](https://www.foodprocessing.com/ingredients/animal-proteins/news/55337945/believer-meats-shuts-down-operations)) | Rewrite the note. Confirm that someone sells cultured chicken now before using "Available Now". |
| Sausage | Listed "In development", but Mission Barns' pork fat got USDA clearance in July 2025 ([source](https://missionbarns.com/usda-clearance/)) | Change to "Available Now" if current sales are confirmed. |
| Sophorolipids | Made by the yeast *Starmerella bombicola*, not *P. putida*; Evonik has commercialised them ([source](https://www.thechemicalengineer.com/news/evonik-commercialises-first-biosurfactants/)) | "Available Now". Set `realHost`, or move the card to Yeast. |
| Riboflavin | Industry mainly uses *Ashbya gossypii* and *Bacillus subtilis*, not *S. cerevisiae* ([source](https://link.springer.com/doi/10.1007/s10295-016-1842-7)) | Keep it as the starter. Set `realHost`. |
| Fluorinated amino acid | "Biosynthesis poorly understood" is wrong; the 4-fluorothreonine pathway in *S. cattleya* is established ([source](https://pmc.ncbi.nlm.nih.gov/articles/PMC7162832)) | Rewrite the note; make the challenge something else, with a source. |
| Norleucine | Sits under Streptomyces, but its own note describes *E. coli* | Set `realHost`, or move the card. |
| Polyketide antibiotic | Names no product | Pick a specific molecule, or drop "Available Now". |

Every other claim in the design notes is **unchecked**. Start with those most likely to be wrong or out of date: xenobot size and
lifespan, the phage counts, cultured meat costs and approvals, the ISS experiments, CO₂-to-acetone rate, organ timelines, and
which companies sell which consumer products.

## 7. Open questions for me

1. Sophorolipids and Norleucine: *Settled: moved, see decision 12.*
2. Game name? *Default: "Bioreactor" as a placeholder.*
3. Web only, or app stores later? *Default: PWA first.*
4. Who draws the 26 icons? *Default: simple code-drawn pixel art until replaced.*
