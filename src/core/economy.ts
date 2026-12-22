import * as B from '../data/balance';
import { PRODUCT_BY_ID } from '../data/products';
import type { GameState } from './state';

export function bio(level: number): number {
  return level * 2 ** Math.floor(level / B.BIO_DOUBLING_LEVELS);
}

/** Highest Microbes level that counts in full at this Sensors level. */
export function microbesCap(sensors: number): number {
  return B.MICROBES_PER_SENSOR * sensors;
}

/** True when the next Microbes level would count for less than a full one. */
export function microbesAtCap(state: GameState): boolean {
  return state.levels.microbes >= microbesCap(state.levels.sensors);
}

export function effectiveMicrobes(microbes: number, sensors: number): number {
  const cap = microbesCap(sensors);
  return Math.min(microbes, cap) + B.OVER_CAP_WEIGHT * Math.max(0, microbes - cap);
}

export function prestigeMultiplier(state: GameState): number {
  return 1 + state.freezeSteps * B.FREEZE_STEP;
}

/** Everything that multiplies a product's base rate. */
function outputMultiplier(state: GameState): number {
  const { bioreactor, sensors, microbes } = state.levels;
  return (
    bio(bioreactor) *
    (1 + B.SENSOR_BONUS * (sensors - 1)) *
    B.MICROBE_MULTIPLIER ** (effectiveMicrobes(microbes, sensors) - 1) *
    prestigeMultiplier(state)
  );
}

/** What one product earns, or would earn if unlocked. */
export function productPerSecond(state: GameState, id: string): number {
  return (PRODUCT_BY_ID.get(id)?.baseRate ?? 0) * outputMultiplier(state);
}

export function moneyPerSecond(state: GameState): number {
  return state.products.reduce((sum, id) => sum + productPerSecond(state, id), 0);
}

export function moneyPerTap(state: GameState): number {
  return (
    bio(state.levels.bioreactor) * prestigeMultiplier(state) +
    (B.MONEY_TAP_RATE_SHARE + B.MONEY_TAP_SHARE_PER_LEVEL * (state.levels.taps - 1)) *
      moneyPerSecond(state)
  );
}

export function rpPerSecond(state: GameState): number {
  const base = B.SCIENTIST_IDS.reduce(
    (sum, id) => sum + state.scientists[id] * B.SCIENTISTS[id].rpPerSecond,
    0,
  );
  return base * prestigeMultiplier(state);
}

export function rpPerTap(state: GameState): number {
  const share = B.RP_TAP_RATE_SHARE + B.RP_TAP_SHARE_PER_LEVEL * (state.levels.taps - 1);
  return B.RP_TAP_BASE * prestigeMultiplier(state) + share * rpPerSecond(state);
}

/** Cost of the next `count` levels. */
export function upgradeCost(state: GameState, id: B.UpgradeId, count = 1): number {
  return bulkCost(B.UPGRADES[id], state.levels[id] - 1, count);
}

/** Cost of the next `count` hires. */
export function hireCost(state: GameState, id: B.ScientistId, count = 1): number {
  return bulkCost(B.SCIENTISTS[id], state.scientists[id], count);
}

type Pricing = { base: number; growth: number };

function bulkCost({ base, growth }: Pricing, bought: number, count: number): number {
  let total = 0;
  for (let i = 0; i < count; i++) total += base * growth ** (bought + i);
  return total;
}

export type BuyAmount = 1 | 10 | 'max';
export type Quote = { count: number; cost: number; affordable: boolean };

export function quoteUpgrade(state: GameState, id: B.UpgradeId, amount: BuyAmount): Quote {
  return quote(B.UPGRADES[id], state.levels[id] - 1, amount, state.money);
}

export function quoteHire(state: GameState, id: B.ScientistId, amount: BuyAmount): Quote {
  return quote(B.SCIENTISTS[id], state.scientists[id], amount, state.money);
}

/** ×10 is all or nothing. Max quotes one when nothing is affordable, so there is a price to show. */
function quote(pricing: Pricing, bought: number, amount: BuyAmount, money: number): Quote {
  let count = amount === 'max' ? 1 : amount;
  let cost = bulkCost(pricing, bought, count);
  while (amount === 'max') {
    const next = cost + pricing.base * pricing.growth ** (bought + count);
    if (next > money) break;
    cost = next;
    count++;
  }
  return { count, cost, affordable: cost <= money };
}
