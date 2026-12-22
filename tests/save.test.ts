import { describe, expect, it } from 'vitest';
import { BACKUP_KEY, loadGame, SAVE_KEY, saveGame, serialize } from '../src/core/save';
import { newGame, type GameState } from '../src/core/state';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

const played = (): GameState => ({
  money: 1.5e22,
  rp: 1234.567,
  lifetimeMoney: 3e22,
  starterTaps: 5,
  levels: { bioreactor: 80, sensors: 20, microbes: 41, taps: 1 },
  scientists: { grad: 9, postdoc: 4, pi: 1 },
  chassis: ['yeast', 'ecoli'],
  products: ['riboflavin', 'insulin'],
  selectedProduct: 'insulin',
  freezeSteps: 4,
  revealed: ['yeast', 'riboflavin', 'steak'],
  tutorialDone: true,
  recentTaps: [],
});

/** A valid save with one part changed. */
function altered(change: (file: any) => void): string {
  const file = JSON.parse(serialize(played(), 1000));
  change(file);
  return JSON.stringify(file);
}

describe('save', () => {
  it('starts a new game when there is no save', () => {
    expect(loadGame(memoryStorage(), 0)).toEqual({ status: 'new', state: newGame(), offline: null });
  });

  it('round-trips every field, leaving out recent taps', () => {
    const storage = memoryStorage();
    saveGame(storage, { ...played(), recentTaps: [1, 2, 3] }, 1000);
    const result = loadGame(storage, 1000);
    expect(result.status).toBe('loaded');
    expect(result.state).toEqual(played());
  });

  it('loads a version 1 save with Tap power at level 1', () => {
    const text = altered((f) => {
      f.version = 1;
      delete f.state.levels.taps;
      delete f.state.tutorialDone;
    });
    const result = loadGame(memoryStorage({ [SAVE_KEY]: text }), 1000);
    expect(result.status).toBe('loaded');
    expect(result.state).toEqual({ ...played(), revealed: [...played().revealed, 'ecoli'] });
  });

  it('carries renamed and moved products over from a version 2 save', () => {
    const text = altered((f) => {
      f.version = 2;
      delete f.state.tutorialDone;
      f.state.chassis = ['yeast', 'ecoli', 'moonshot'];
      f.state.products = ['riboflavin', 'chicken-nuggets', 'polyketide-antibiotic', 'co2-acetone'];
      f.state.selectedProduct = 'co2-acetone';
      f.state.revealed = ['yeast', 'chicken-nuggets'];
    });
    const { status, state } = loadGame(memoryStorage({ [SAVE_KEY]: text }), 1000);
    expect(status).toBe('loaded');
    expect(state.products).toEqual(['riboflavin', 'cultivated-chicken', 'lovastatin', 'waste-gas-acetone']);
    expect(state.selectedProduct).toBe('waste-gas-acetone');
    expect(state.chassis).toContain('cautoethanogenum');
    expect(state.revealed).toContain('cultivated-chicken');
    expect(state.money).toBeGreaterThanOrEqual(played().money);
  });

  it('shows the tutorial to an old save that never reached E. coli', () => {
    const text = altered((f) => {
      f.version = 2;
      delete f.state.tutorialDone;
      Object.assign(f.state, { chassis: ['yeast'], products: ['riboflavin'], selectedProduct: 'riboflavin', freezeSteps: 0 });
    });
    expect(loadGame(memoryStorage({ [SAVE_KEY]: text }), 1000).state.tutorialDone).toBe(false);
  });

  it('pays offline earnings on load', () => {
    const storage = memoryStorage();
    saveGame(storage, played(), 1000);
    const { state, offline } = loadGame(storage, 61_000);
    expect(offline?.seconds).toBe(60);
    expect(offline?.rp).toBeGreaterThan(0);
    expect(state.rp).toBeCloseTo(played().rp + offline!.rp, 6);
  });

  const bad: [string, string][] = [
    ['broken JSON', '{"version":1,'],
    ['the wrong shape', 'null'],
    ['another version', altered((f) => (f.version = 99))],
    ['a missing field', altered((f) => delete f.state.levels)],
    ['a null number', altered((f) => (f.state.money = null))],
    ['a negative number', altered((f) => (f.state.rp = -1))],
    ['a fractional level', altered((f) => (f.state.levels.sensors = 1.5))],
    ['an unknown product', altered((f) => f.state.products.push('nope'))],
    ['a locked selection', altered((f) => (f.state.selectedProduct = 'steak'))],
  ];
  it.each(bad)('falls back and keeps a backup for %s', (_, text) => {
    const storage = memoryStorage({ [SAVE_KEY]: text });
    expect(loadGame(storage, 0)).toEqual({ status: 'corrupt', state: newGame(), offline: null });
    expect(storage.data.get(BACKUP_KEY)).toBe(text);
  });

  it('still starts when the backup cannot be written', () => {
    const storage = {
      getItem: () => 'garbage',
      setItem: () => {
        throw new Error('full');
      },
    };
    expect(loadGame(storage, 0).status).toBe('corrupt');
  });
});
