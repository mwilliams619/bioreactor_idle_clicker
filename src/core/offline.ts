import { OFFLINE_CAP_SECONDS } from '../data/balance';
import type { GameState } from './state';
import { tick } from './tick';

export type OfflineResult = { state: GameState; seconds: number; money: number; rp: number };

/** Earnings for time away, capped. A clock that moved backwards earns nothing. */
export function applyOffline(state: GameState, secondsAway: number): OfflineResult {
  const seconds = Math.min(Math.max(0, secondsAway), OFFLINE_CAP_SECONDS);
  const next = tick(state, seconds);
  return { state: next, seconds, money: next.money - state.money, rp: next.rp - state.rp };
}
