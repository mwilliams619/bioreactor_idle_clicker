import { moneyPerSecond, rpPerSecond } from './economy';
import type { GameState } from './state';

export function earnMoney(state: GameState, amount: number): GameState {
  return {
    ...state,
    money: state.money + amount,
    lifetimeMoney: state.lifetimeMoney + amount,
  };
}

/** Advance passive income. Rates only change through actions, so any step size gives the same result. */
export function tick(state: GameState, dtSeconds: number): GameState {
  if (!(dtSeconds > 0)) return state;
  const earned = earnMoney(state, moneyPerSecond(state) * dtSeconds);
  return { ...earned, rp: state.rp + rpPerSecond(state) * dtSeconds };
}
