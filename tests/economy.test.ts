import { describe, expect, it } from 'vitest';
import { apply } from '../src/core/actions';
import * as E from '../src/core/economy';
import { newGame, type GameState } from '../src/core/state';

const game = (over: Partial<GameState> = {}): GameState => ({ ...newGame(), ...over });

describe('bulk buying', () => {
  it('×10 costs the sum of ten single purchases, all or nothing', () => {
    let s = game({ money: 1e6 });
    const q = E.quoteUpgrade(s, 'bioreactor', 10);
    expect(q.count).toBe(10);
    for (let i = 0; i < 10; i++) s = apply(s, { type: 'buyUpgrade', id: 'bioreactor' });
    expect(1e6 - s.money).toBeCloseTo(q.cost, 6);
    expect(E.quoteUpgrade(game({ money: q.cost - 0.01 }), 'bioreactor', 10).affordable).toBe(false);
  });

  it.each([100, 5_000, 3e9, 1e22])('max with $%d buys all it can and no more', (money) => {
    const s = game({ money });
    const q = E.quoteHire(s, 'grad', 'max');
    expect(q.affordable).toBe(true);
    const after = apply(s, { type: 'hire', id: 'grad', count: q.count });
    expect(after.scientists.grad).toBe(q.count);
    expect(after.money).toBeGreaterThanOrEqual(0);
    expect(E.hireCost(s, 'grad', q.count + 1)).toBeGreaterThan(money);
  });

  it('max quotes one unaffordable item when broke', () => {
    expect(E.quoteUpgrade(newGame(), 'sensors', 'max')).toEqual({ count: 1, cost: 100, affordable: false });
  });

  it('rejects invalid counts', () => {
    const s = game({ money: 1e6 });
    for (const count of [0, -1, 1.5, NaN]) {
      expect(apply(s, { type: 'hire', id: 'grad', count })).toBe(s);
      expect(apply(s, { type: 'buyUpgrade', id: 'sensors', count })).toBe(s);
    }
  });
});

describe('formulas', () => {
  it('bio doubles every 25 levels', () => {
    expect([1, 24, 25, 49, 50, 75].map(E.bio)).toEqual([1, 24, 50, 98, 200, 600]);
  });

  it('counts Microbes in full up to the Sensors cap and at a quarter above it', () => {
    expect(E.effectiveMicrobes(5, 3)).toBe(5);
    expect(E.effectiveMicrobes(6, 3)).toBe(6);
    expect(E.effectiveMicrobes(7, 3)).toBe(6.25);
    expect(E.effectiveMicrobes(10, 3)).toBe(7);
  });

  it('money per second multiplies every factor', () => {
    const s = game({
      products: ['riboflavin', 'ethanol'],
      levels: { bioreactor: 25, sensors: 3, microbes: 10, taps: 1 },
      freezeSteps: 5,
    });
    // base 3, bio 50, sensors 1.1, 7 effective microbes, prestige 1.5
    expect(E.moneyPerSecond(s)).toBeCloseTo(3 * 50 * 1.1 * 1.08 ** 6 * 1.5, 8);
  });

  it('earns nothing passively without products', () => {
    expect(E.moneyPerSecond(newGame())).toBe(0);
  });

  it('money per tap is bio times prestige plus 2% of the rate', () => {
    const s = game({
      products: ['insulin'],
      levels: { bioreactor: 10, sensors: 1, microbes: 1, taps: 1 },
      freezeSteps: 10,
    });
    expect(E.moneyPerSecond(s)).toBe(500);
    expect(E.moneyPerTap(s)).toBe(10 * 2 + 10);
  });

  it('Tap power raises the share of $/s and RP/s each tap pays, and nothing else', () => {
    const s = game({
      products: ['insulin'],
      levels: { bioreactor: 10, sensors: 1, microbes: 1, taps: 11 },
      scientists: { grad: 0, postdoc: 5, pi: 0 },
    });
    expect(E.moneyPerSecond(s)).toBe(250);
    expect(E.rpPerSecond(s)).toBe(10);
    expect(E.moneyPerTap(s)).toBeCloseTo(10 + 0.12 * 250, 8);
    expect(E.rpPerTap(s)).toBeCloseTo(0.5 + 0.1 * 10, 8);
    expect(E.upgradeCost(s, 'taps')).toBe(200 * 2 ** 10);
  });

  it('RP per second and per tap', () => {
    const s = game({ scientists: { grad: 5, postdoc: 2, pi: 1 }, freezeSteps: 10 });
    expect(E.rpPerSecond(s)).toBe((1 + 4 + 20) * 2);
    expect(E.rpPerTap(s)).toBe(0.5 * 2 + 0.05 * 50);
  });

  it('upgrade costs start at the base price for level 1', () => {
    const s = newGame();
    expect(E.upgradeCost(s, 'bioreactor')).toBe(15);
    expect(E.upgradeCost(s, 'sensors')).toBe(100);
    expect(E.upgradeCost(s, 'microbes')).toBe(50);
    s.levels.bioreactor = 4;
    expect(E.upgradeCost(s, 'bioreactor')).toBeCloseTo(15 * 1.22 ** 3, 8);
  });

  it('hire costs grow with the number owned', () => {
    const s = newGame();
    expect(E.hireCost(s, 'grad')).toBe(100);
    expect(E.hireCost(s, 'postdoc')).toBe(100_000);
    expect(E.hireCost(s, 'pi')).toBe(100_000_000);
    s.scientists.grad = 3;
    expect(E.hireCost(s, 'grad')).toBeCloseTo(100 * 1.3 ** 3, 8);
  });
});
