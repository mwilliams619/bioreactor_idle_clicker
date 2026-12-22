import { describe, expect, it } from 'vitest';
import { apply } from '../src/core/actions';
import { newGame, type GameState } from '../src/core/state';

const game = (over: Partial<GameState> = {}): GameState => ({ ...newGame(), ...over });

describe('taps', () => {
  it('gives Riboflavin free on the fifth reactor tap', () => {
    let s = newGame();
    for (let i = 0; i < 4; i++) s = apply(s, { type: 'tapReactor', at: i * 200 });
    expect(s.products).toEqual([]);
    expect(s.money).toBe(4);
    s = apply(s, { type: 'tapReactor', at: 800 });
    expect(s.products).toEqual(['riboflavin']);
    expect(s.selectedProduct).toBe('riboflavin');
    expect(s.lifetimeMoney).toBe(5);
  });

  it('petri taps give RP and do not count towards Riboflavin', () => {
    let s = newGame();
    for (let i = 0; i < 6; i++) s = apply(s, { type: 'tapPetri', at: i * 200 });
    expect(s.rp).toBe(3);
    expect(s.money).toBe(0);
    expect(s.products).toEqual([]);
  });

  it('ignores taps past 15 per second, shared across both targets', () => {
    let s = newGame();
    for (let i = 0; i < 10; i++) s = apply(s, { type: 'tapReactor', at: i });
    for (let i = 10; i < 30; i++) s = apply(s, { type: 'tapPetri', at: i });
    // Ten taps, the last five with 2% of Riboflavin's $1/s on top.
    expect(s.money).toBeCloseTo(10.1, 10);
    expect(s.rp).toBe(2.5);
    expect(apply(s, { type: 'tapReactor', at: 999 })).toBe(s);
    expect(apply(s, { type: 'tapPetri', at: 1000 }).rp).toBe(3);
  });

  it('keeps accepting taps when the clock moves backwards', () => {
    let s = newGame();
    for (let i = 0; i < 15; i++) s = apply(s, { type: 'tapReactor', at: 1e6 + i });
    expect(apply(s, { type: 'tapReactor', at: 10 }).money).toBeGreaterThan(s.money);
  });
});

describe('purchases', () => {
  it('buys at the exact price and charges it', () => {
    const s = apply(game({ money: 15 }), { type: 'buyUpgrade', id: 'bioreactor' });
    expect(s.money).toBe(0);
    expect(s.levels.bioreactor).toBe(2);
    const h = apply(game({ money: 150 }), { type: 'hire', id: 'grad' });
    expect(h.money).toBe(50);
    expect(h.scientists.grad).toBe(1);
  });

  it('changes nothing when unaffordable', () => {
    const s = game({ money: 14.99, rp: 92.99 });
    expect(apply(s, { type: 'buyUpgrade', id: 'bioreactor' })).toBe(s);
    expect(apply(s, { type: 'hire', id: 'grad' })).toBe(s);
    expect(apply(s, { type: 'unlockProduct', id: 'ethanol' })).toBe(s);
    expect(apply(s, { type: 'studyChassis', id: 'ecoli' })).toBe(s);
  });

  it('never mutates the state it is given', () => {
    const s = game({ money: 1000, rp: 1000 });
    const before = structuredClone(s);
    apply(s, { type: 'buyUpgrade', id: 'sensors' });
    apply(s, { type: 'hire', id: 'grad' });
    apply(s, { type: 'studyChassis', id: 'ecoli' });
    apply(s, { type: 'tapReactor', at: 0 });
    expect(s).toEqual(before);
  });
});

describe('research', () => {
  it('locks products until their chassis is studied', () => {
    const s = game({ rp: 1000 });
    expect(apply(s, { type: 'unlockProduct', id: 'lactic-acid' })).toBe(s);
    const studied = apply(s, { type: 'studyChassis', id: 'ecoli' });
    expect(studied.rp).toBe(670);
    const unlocked = apply(studied, { type: 'unlockProduct', id: 'lactic-acid' });
    expect(unlocked.rp).toBe(180);
    expect(unlocked.products).toEqual(['lactic-acid']);
  });

  it('needs E. coli before Stem cells', () => {
    const s = game({ rp: 1e6 });
    expect(apply(s, { type: 'studyChassis', id: 'stemcells' })).toBe(s);
    const ready = apply(s, { type: 'studyChassis', id: 'ecoli' });
    expect(apply(ready, { type: 'studyChassis', id: 'stemcells' }).chassis).toContain('stemcells');
  });

  it('does not sell anything twice, sell the starter, or accept unknown ids', () => {
    const s = game({ rp: 1e6, products: ['ethanol'] });
    expect(apply(s, { type: 'unlockProduct', id: 'ethanol' })).toBe(s);
    expect(apply(s, { type: 'studyChassis', id: 'yeast' })).toBe(s);
    expect(apply(s, { type: 'unlockProduct', id: 'riboflavin' })).toBe(s);
    expect(apply(s, { type: 'unlockProduct', id: 'nope' })).toBe(s);
  });

  it('only selects unlocked products', () => {
    const s = game({ products: ['riboflavin', 'ethanol'], selectedProduct: 'riboflavin' });
    expect(apply(s, { type: 'selectProduct', id: 'ethanol' }).selectedProduct).toBe('ethanol');
    expect(apply(s, { type: 'selectProduct', id: 'insulin' })).toBe(s);
  });
});
