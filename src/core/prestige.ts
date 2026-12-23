import {
  FREEZE_CHASSIS,
  FREEZE_LOG_OFFSET,
  FREEZE_MIN_STEPS,
  FREEZE_STEP,
} from '../data/balance';
import { PRODUCT_BY_ID } from '../data/products';
import { newGame, type GameState } from './state';

export function canFreeze(state: GameState): boolean {
  return state.chassis.includes(FREEZE_CHASSIS);
}

/** Bonus steps (10% each) a freeze would add now. */
export function freezeStepsGained(lifetimeMoney: number): number {
  if (lifetimeMoney <= 0) return FREEZE_MIN_STEPS;
  return Math.max(FREEZE_MIN_STEPS, Math.floor(Math.log10(lifetimeMoney) - FREEZE_LOG_OFFSET));
}

const toPercent = (steps: number) => Math.round(steps * FREEZE_STEP * 100);

/** The permanent bonus held now. */
export function freezeBonusPercent(state: GameState): number {
  return toPercent(state.freezeSteps);
}

/** What a freeze would add now, and the bonus after it. */
export function freezePreview(state: GameState): { gainPercent: number; totalPercent: number } {
  const gained = freezeStepsGained(state.lifetimeMoney);
  return { gainPercent: toPercent(gained), totalPercent: toPercent(state.freezeSteps + gained) };
}

/** Start over, keeping one product, its chassis, the bonus and the revealed codex text. */
export function freeze(state: GameState, keepProduct: string): GameState {
  const kept = PRODUCT_BY_ID.get(keepProduct);
  if (!kept || !canFreeze(state) || !state.products.includes(keepProduct)) return state;
  const fresh = newGame();
  return {
    ...fresh,
    chassis: [...new Set([...fresh.chassis, kept.chassis])],
    products: [kept.id],
    selectedProduct: kept.id,
    freezeSteps: state.freezeSteps + freezeStepsGained(state.lifetimeMoney),
    revealed: state.revealed,
    tutorialDone: true,
  };
}
