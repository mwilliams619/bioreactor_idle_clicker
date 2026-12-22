import { STARTER_CHASSIS, type ScientistId, type UpgradeId } from '../data/balance';
import type { ChassisId } from '../data/chassis';

export type GameState = {
  money: number;
  rp: number;
  /** Money earned since the last freeze; decides the next freeze bonus. */
  lifetimeMoney: number;
  /** Bioreactor taps this run, counted up to the free starter product. */
  starterTaps: number;
  levels: Record<UpgradeId, number>;
  scientists: Record<ScientistId, number>;
  chassis: ChassisId[];
  products: string[];
  /** Cosmetic only: sets the bioreactor's colour. */
  selectedProduct: string | null;
  /** Total freeze bonus in steps of FREEZE_STEP. An integer, so it never drifts. */
  freezeSteps: number;
  /** Chassis and product ids whose codex text has been seen. Survives a freeze. */
  revealed: string[];
  /** The tutorial was finished or skipped. Survives a freeze. */
  tutorialDone: boolean;
  /** Accepted tap times (ms) in the last second. Never saved. */
  recentTaps: number[];
};

export function newGame(): GameState {
  return {
    money: 0,
    rp: 0,
    lifetimeMoney: 0,
    starterTaps: 0,
    levels: { bioreactor: 1, sensors: 1, microbes: 1, taps: 1 },
    scientists: { grad: 0, postdoc: 0, pi: 0 },
    chassis: [STARTER_CHASSIS],
    products: [],
    selectedProduct: null,
    freezeSteps: 0,
    revealed: [STARTER_CHASSIS],
    tutorialDone: false,
    recentTaps: [],
  };
}
