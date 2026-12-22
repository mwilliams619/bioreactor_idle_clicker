import { describe, expect, it } from 'vitest';
import { formatCost, formatNumber } from '../src/core/format';
import { CHASSIS } from '../src/data/chassis';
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

describe('data', () => {
  it('has 7 chassis and 26 products with unique ids', () => {
    expect(CHASSIS).toHaveLength(7);
    expect(PRODUCTS).toHaveLength(26);
    expect(new Set([...CHASSIS, ...PRODUCTS].map((x) => x.id)).size).toBe(33);
  });

  it('gives every chassis a product', () => {
    for (const c of CHASSIS) expect(PRODUCTS.some((p) => p.chassis === c.id)).toBe(true);
  });
});
