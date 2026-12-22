import { describe, expect, it } from 'vitest';
import { moneyPerSecond, rpPerSecond } from '../src/core/economy';
import { applyOffline } from '../src/core/offline';
import { newGame, type GameState } from '../src/core/state';
import { tick } from '../src/core/tick';

const busy = (): GameState => ({
  ...newGame(),
  money: 12.5,
  products: ['riboflavin', 'insulin'],
  levels: { bioreactor: 30, sensors: 4, microbes: 11, taps: 1 },
  scientists: { grad: 7, postdoc: 1, pi: 0 },
  freezeSteps: 3,
});

describe('tick', () => {
  it('one 60 s tick equals sixty 1 s ticks', () => {
    const once = tick(busy(), 60);
    let many = busy();
    for (let i = 0; i < 60; i++) many = tick(many, 1);
    // Equal up to floating-point rounding.
    expect(many.money / once.money).toBeCloseTo(1, 12);
    expect(many.rp / once.rp).toBeCloseTo(1, 12);
    expect(many.lifetimeMoney / once.lifetimeMoney).toBeCloseTo(1, 12);
  });

  it('ignores zero, negative and invalid time', () => {
    const s = busy();
    for (const dt of [0, -5, NaN]) expect(tick(s, dt)).toBe(s);
  });
});

describe('offline', () => {
  it('pays the current rates for the time away', () => {
    const s = busy();
    const r = applyOffline(s, 3600);
    expect(r.seconds).toBe(3600);
    expect(r.money).toBeCloseTo(moneyPerSecond(s) * 3600, 4);
    expect(r.rp).toBeCloseTo(rpPerSecond(s) * 3600, 4);
  });

  it('caps at 8 hours', () => {
    expect(applyOffline(busy(), 1e7)).toEqual(applyOffline(busy(), 8 * 3600));
  });

  it('pays nothing if the clock moved backwards', () => {
    const s = busy();
    expect(applyOffline(s, -100)).toEqual({ state: s, seconds: 0, money: 0, rp: 0 });
  });
});
