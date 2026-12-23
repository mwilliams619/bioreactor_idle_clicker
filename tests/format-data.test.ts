import { describe, expect, it } from 'vitest';
import { formatCost, formatDuration, formatNumber } from '../src/core/format';
import { CARDS } from '../src/data/cards';
import { CHASSIS, CHASSIS_BY_ID } from '../src/data/chassis';
import { PRODUCTS } from '../src/data/products';

describe('formatNumber', () => {
  it.each([
    [0, '0'], [0.5, '0.5'], [15, '15'], [999.99, '999.9'], [1000, '1.00K'], [12_345, '12.3K'],
    [999_999, '999K'], [1e6, '1.00M'], [2.5e9, '2.50B'], [1e12, '1.00T'], [9.99e14, '999T'],
    [1e15, '1.00e15'], [1.234e22, '1.23e22'],
  ])('%d → %s', (value, text) => expect(formatNumber(value)).toBe(text));
});

describe('formatCost', () => {
  it.each([
    [0, '0'], [15, '15'], [18.3, '18.3'], [18.31, '18.4'], [999.99, '1.00K'], [1000, '1.00K'],
    [1231, '1.24K'], [24_000, '24.0K'], [999_001, '1.00M'], [1.231e22, '1.24e22'],
  ])('%d → %s', (value, text) => expect(formatCost(value)).toBe(text));
});

describe('formatDuration', () => {
  it.each([[300, '5 min'], [3599, '59 min'], [7200, '2 h'], [7859, '2 h 10 min']])('%d s → %s', (s, text) =>
    expect(formatDuration(s)).toBe(text),
  );
});

describe('data', () => {
  it('has 8 chassis and 33 products with unique ids', () => {
    expect(CHASSIS).toHaveLength(8);
    expect(PRODUCTS).toHaveLength(33);
    expect(new Set([...CHASSIS, ...PRODUCTS].map((x) => x.id)).size).toBe(41);
  });

  it('uses every card once, under the organism the card sheet gives', () => {
    const icons = [...CHASSIS, ...PRODUCTS].map((x) => x.icon);
    expect(icons.sort()).toEqual(Object.keys(CARDS).sort());
    for (const p of PRODUCTS) {
      expect([p.name, CHASSIS_BY_ID.get(p.chassis)?.shortName]).toEqual([p.name, p.organism]);
    }
  });

  it('gives every chassis a product', () => {
    for (const c of CHASSIS) expect(PRODUCTS.some((p) => p.chassis === c.id)).toBe(true);
  });
});
