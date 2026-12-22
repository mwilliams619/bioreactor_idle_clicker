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

export function effectiveMicrobes(microbes: number, sensors: number): number {
  const cap = microbesCap(sensors);
  return Math.min(microbes, cap) + B.OVER_CAP_WEIGHT * Math.max(0, microbes - cap);
}

export function prestigeMultiplier(state: GameState): number {
  return 1 + state.freezeSteps * B.FREEZE_STEP;
}

export function moneyPerSecond(state: GameState): number {
  const { bioreactor, sensors, microbes } = state.levels;
  const base = state.products.reduce((sum, id) => sum + (PRODUCT_BY_ID.get(id)?.baseRate ?? 0), 0);
  return (
    base *
    bio(bioreactor) *
    (1 + B.SENSOR_BONUS * (sensors - 1)) *
    B.MICROBE_MULTIPLIER ** (effectiveMicrobes(microbes, sensors) - 1) *
    prestigeMultiplier(state)
  );
}

export function moneyPerTap(state: GameState): number {
  return (
    bio(state.levels.bioreactor) * prestigeMultiplier(state) +
    B.MONEY_TAP_RATE_SHARE * moneyPerSecond(state)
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
  return B.RP_TAP_BASE * prestigeMultiplier(state) + B.RP_TAP_RATE_SHARE * rpPerSecond(state);
}

/** Cost of the next level. */
export function upgradeCost(state: GameState, id: B.UpgradeId): number {
  const { base, growth } = B.UPGRADES[id];
  return base * growth ** (state.levels[id] - 1);
}

/** Cost of the next hire. */
export function hireCost(state: GameState, id: B.ScientistId): number {
  const { base, growth } = B.SCIENTISTS[id];
  return base * growth ** state.scientists[id];
}
