// Headless balance simulation (PLAN.md section 4). Runs the real core/ code with a greedy buyer.
// Exits with an error if the active profile misses a target.
import { apply, canStudyChassis, canUnlockProduct, type Action } from '../src/core/actions';
import { hireCost, moneyPerSecond, moneyPerTap, rpPerSecond, rpPerTap, upgradeCost } from '../src/core/economy';
import { formatNumber } from '../src/core/format';
import { applyOffline } from '../src/core/offline';
import { canFreeze, freeze } from '../src/core/prestige';
import { newGame, type GameState } from '../src/core/state';
import { tick } from '../src/core/tick';
import { SCIENTIST_IDS, STARTER_PRODUCT, UPGRADE_IDS } from '../src/data/balance';
import { CHASSIS_BY_ID, type ChassisId } from '../src/data/chassis';
import { PRODUCT_BY_ID } from '../src/data/products';

// Player model. The plan does not fix a tap rate, so these are assumptions.
const TAPS_PER_SECOND = Number(process.env.TAPS ?? 6);
const PETRI_SHARE = Number(process.env.PETRI ?? 0.5);

const MIN = 60;
const HOUR = 60 * MIN;
const LIMIT = 1000 * HOUR;

/** The plan's sim-time order. */
const ORDER = [
  'riboflavin', 'ethanol', 'ecoli', 'lactic-acid', 'artemisinin', 'propanediol', 'insulin',
  'pputida', 'rhamnolipids', 'muconic-acid', 'sophorolipids', 'stemcells', 'ground-meat', 'sausage',
  'cultivated-chicken', 'aspergillus', 'citric-acid', 'cautoethanogenum', 'waste-gas-ethanol',
  'feed-protein', 'lovastatin', 'ergothioneine', 'isopropanol', 'streptomyces', 'propargylglycine',
  'ethylene', 'ethylene-glycol', 'norleucine', 'polyethylene', 'fluorinated-amino-acid', 'moonshot',
  'space-carotenoids', 'isoprene', 'steak', 'follistatin', 'ai-phage', 'binder-protein',
  'waste-gas-acetone', 'xenobots', 'transplant-organs',
];

type Profile = { name: string; first: number; session: number; every: number };
const ACTIVE: Profile = { name: 'Active', first: 20 * MIN, session: 3 * MIN, every: 30 * MIN };
const LAZY: Profile = { name: 'Lazy', first: 2 * MIN, session: 2 * MIN, every: 4 * HOUR };

type Unlock = { id: string; at: number; state: GameState };
type Run = { unlocks: Unlock[]; end: GameState; finished: boolean };

const isChassis = (id: string): id is ChassisId => CHASSIS_BY_ID.has(id as ChassisId);
const owns = (s: GameState, id: string) =>
  isChassis(id) ? s.chassis.includes(id) : s.products.includes(id);

/** Spend money on whatever is cheapest until nothing is affordable. */
function spend(state: GameState): GameState {
  for (;;) {
    const options: { cost: number; action: Action }[] = [
      ...UPGRADE_IDS.map((id) => ({
        cost: upgradeCost(state, id),
        action: { type: 'buyUpgrade', id } as const,
      })),
      ...SCIENTIST_IDS.map((id) => ({
        cost: hireCost(state, id),
        action: { type: 'hire', id } as const,
      })),
    ];
    const cheapest = options.reduce((a, b) => (b.cost < a.cost ? b : a));
    if (cheapest.cost > state.money) return state;
    state = apply(state, cheapest.action);
  }
}

function play(profile: Profile, start: GameState, stopWhen?: (s: GameState) => boolean): Run {
  let state = start;
  let time = 0;
  let sessionStart = 0;
  let sessionLength = profile.first;
  let petriTaps = 0;
  let taps = 0;
  const unlocks: Unlock[] = [];
  const pending = ORDER.filter((id) => !owns(state, id));
  const done = () => pending.length === 0 || (stopWhen?.(state) ?? false);

  const claim = () => {
    while (pending.length > 0) {
      const id = pending[0]!;
      if (isChassis(id)) {
        if (canStudyChassis(state, id)) state = apply(state, { type: 'studyChassis', id });
      } else if (canUnlockProduct(state, id)) {
        state = apply(state, { type: 'unlockProduct', id });
      }
      if (!owns(state, id)) return;
      pending.shift();
      unlocks.push({ id, at: time, state });
    }
  };

  while (!done() && time < LIMIT) {
    if (time - sessionStart >= sessionLength) {
      const next = sessionStart + profile.every;
      state = applyOffline(state, next - time).state;
      time = sessionStart = next;
      sessionLength = profile.session;
    }
    const due = Math.floor((time + 1) * TAPS_PER_SECOND) - Math.floor(time * TAPS_PER_SECOND);
    for (let i = 0; i < due; i++) {
      const at = time * 1000 + (i * 1000) / due;
      // Tap the reactor until the starter product arrives, then split taps between the two.
      const petri = state.products.includes(STARTER_PRODUCT) && petriTaps < taps * PETRI_SHARE;
      taps++;
      if (petri) petriTaps++;
      state = apply(state, { type: petri ? 'tapPetri' : 'tapReactor', at });
    }
    state = tick(state, 1);
    time += 1;
    claim();
    state = spend(state);
  }
  return { unlocks, end: state, finished: pending.length === 0 };
}

const duration = (s: number) => (s < HOUR ? `${(s / MIN).toFixed(1)} min` : `${(s / HOUR).toFixed(1)} h`);
const timeOf = (run: Run, id: string) => run.unlocks.find((u) => u.id === id)?.at ?? Infinity;
const total = (run: Run) => (run.finished ? run.unlocks.at(-1)!.at : Infinity);

function longestWait(run: Run): { wait: number; id: string } {
  let previous = 0;
  let worst = { wait: 0, id: '' };
  for (const u of run.unlocks) {
    if (u.at - previous > worst.wait) worst = { wait: u.at - previous, id: u.id };
    previous = u.at;
  }
  return worst;
}

function printTable(runs: { name: string; run: Run }[]) {
  console.log(
    'Unlock'.padEnd(30) + 'RP'.padStart(8) + 'Base $/s'.padStart(10) +
      runs.map((r) => r.name.padStart(13)).join(''),
  );
  for (const id of ORDER) {
    const chassis = isChassis(id) ? CHASSIS_BY_ID.get(id) : undefined;
    const product = PRODUCT_BY_ID.get(id);
    const name = chassis ? `[${chassis.name}]` : product!.name;
    console.log(
      name.padEnd(30) +
        formatNumber((chassis ?? product)!.rpCost).padStart(8) +
        (product ? formatNumber(product.baseRate) : '').padStart(10) +
        runs
          .map(({ run }) => {
            const at = timeOf(run, id);
            return (Number.isFinite(at) ? duration(at) : 'kept').padStart(13);
          })
          .join(''),
    );
  }
}

const missing = [...CHASSIS_BY_ID.keys(), ...PRODUCT_BY_ID.keys()].filter(
  (id) => id !== 'yeast' && !ORDER.includes(id),
);
if (missing.length > 0) throw new Error(`not in ORDER: ${missing.join(', ')}`);

const active = play(ACTIVE, newGame());
const lazy = play(LAZY, newGame());
// Freeze at the first chance, keep the best product, then play the active profile again.
const beforeFreeze = play(ACTIVE, newGame(), canFreeze).end;
const best = [...beforeFreeze.products].sort(
  (a, b) => PRODUCT_BY_ID.get(b)!.baseRate - PRODUCT_BY_ID.get(a)!.baseRate,
)[0]!;
const frozen = freeze(beforeFreeze, best);
const postFreeze = play(ACTIVE, frozen);

const runs = [
  { name: 'Active', run: active },
  { name: 'Lazy', run: lazy },
  { name: 'Post-freeze', run: postFreeze },
];

console.log(`Player: ${TAPS_PER_SECOND} taps/s, ${PETRI_SHARE * 100}% on the petri dish, buys the cheapest item.\n`);
printTable(runs);
console.log();
for (const { name, run } of runs) {
  const { wait, id } = longestWait(run);
  const summary = run.finished ? `full tree ${duration(total(run))}` : 'NOT FINISHED';
  console.log(
    `${name}: ${summary}, longest wait ${duration(wait)} (before ${id}), ` +
      `lifetime $${formatNumber(run.end.lifetimeMoney)}`,
  );
}
console.log(`Freeze taken with lifetime $${formatNumber(beforeFreeze.lifetimeMoney)}: +${frozen.freezeSteps * 10}%, kept ${best}.\n`);

// What tapping only one target adds, compared with passive income.
console.log(`Tapping one target at ${TAPS_PER_SECOND}/s adds, on top of passive income:`);
for (const id of ['insulin', 'pputida', 'aspergillus', 'moonshot', 'transplant-organs']) {
  const s = active.unlocks.find((u) => u.id === id)?.state;
  if (!s) continue;
  const percent = (tap: number, rate: number) => `+${Math.round((100 * tap * TAPS_PER_SECOND) / rate)}%`;
  console.log(
    `  at ${id.padEnd(18)} $ ${percent(moneyPerTap(s), moneyPerSecond(s)).padStart(6)}` +
      `   RP ${percent(rpPerTap(s), rpPerSecond(s)).padStart(6)}   (Tap power ${s.levels.taps})`,
  );
}
console.log();

const targets: [string, number, number, number][] = [
  // label, seconds, min, max
  ['Tutorial done (E. coli)', timeOf(active, 'ecoli'), 2 * MIN, 4 * MIN],
  ['Pseudomonas', timeOf(active, 'pputida'), 15 * MIN, 25 * MIN],
  ['Aspergillus', timeOf(active, 'aspergillus'), 2.5 * HOUR, 4 * HOUR],
  ['Full tree', total(active), 25 * HOUR, 35 * HOUR],
  ['Longest wait', longestWait(active).wait, 0, 5.5 * HOUR],
];
let failed = false;
for (const [label, value, min, max] of targets) {
  const ok = value >= min && value <= max;
  failed ||= !ok;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}: ${duration(value)} (target ${duration(min)} to ${duration(max)})`);
}
if (failed) process.exitCode = 1;
