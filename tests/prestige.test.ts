import { describe, expect, it } from 'vitest';
import { apply } from '../src/core/actions';
import { prestigeMultiplier } from '../src/core/economy';
import { freezeBonusPercent, freezePreview, freezeStepsGained } from '../src/core/prestige';
import { newGame, type GameState } from '../src/core/state';

const ready = (): GameState => ({
  ...newGame(),
  money: 5e13,
  rp: 100,
  lifetimeMoney: 2e14,
  chassis: ['yeast', 'ecoli', 'aspergillus'],
  products: ['riboflavin', 'insulin'],
  scientists: { grad: 5, postdoc: 1, pi: 0 },
  freezeSteps: 2,
  revealed: ['yeast', 'ecoli', 'aspergillus', 'riboflavin', 'insulin'],
});

describe('freeze', () => {
  it('gains 10% per power of ten past 1e10, and at least 10%', () => {
    expect([0, 1e9, 1e11, 1e12, 1e14, 9e22].map(freezeStepsGained)).toEqual([1, 1, 1, 2, 4, 12]);
  });

  it('keeps one product, its chassis, the bonus and the codex', () => {
    const s = apply(ready(), { type: 'freeze', keepProduct: 'insulin' });
    expect(s).toEqual({
      ...newGame(),
      chassis: ['yeast', 'ecoli'],
      products: ['insulin'],
      selectedProduct: 'insulin',
      freezeSteps: 6,
      revealed: ready().revealed,
      tutorialDone: true,
    });
    expect(prestigeMultiplier(s)).toBeCloseTo(1.6, 12);
    // What the dialog promised is what the player gets.
    expect(freezePreview(ready())).toEqual({ gainPercent: 40, totalPercent: 60 });
    expect(freezeBonusPercent(s)).toBe(60);
  });

  it('needs Aspergillus and an unlocked product to keep', () => {
    const early: GameState = { ...ready(), chassis: ['yeast', 'ecoli'] };
    expect(apply(early, { type: 'freeze', keepProduct: 'insulin' })).toBe(early);
    const s = ready();
    expect(apply(s, { type: 'freeze', keepProduct: 'steak' })).toBe(s);
  });
});
