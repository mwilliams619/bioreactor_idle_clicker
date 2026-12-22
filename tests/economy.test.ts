import { describe, expect, it } from 'vitest';
import * as E from '../src/core/economy';
import { newGame, type GameState } from '../src/core/state';

const game = (over: Partial<GameState> = {}): GameState => ({ ...newGame(), ...over });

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
      levels: { bioreactor: 25, sensors: 3, microbes: 10 },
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
      levels: { bioreactor: 10, sensors: 1, microbes: 1 },
      freezeSteps: 10,
    });
    expect(E.moneyPerSecond(s)).toBe(500);
    expect(E.moneyPerTap(s)).toBe(10 * 2 + 10);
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
