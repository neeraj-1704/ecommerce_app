import { describe, expect, it } from 'vitest';
import { formatCurrency, getDiscountPercent } from '../format';

describe('utils', () => {
  it('formats USD currency consistently', () => {
    expect(formatCurrency(0)).toBe('$0.00');
    expect(formatCurrency(12.5)).toBe('$12.50');
  });

  it('calculates discount percent safely', () => {
    expect(getDiscountPercent(4.99, 6.49)).toBe(23);
    expect(getDiscountPercent(5, undefined)).toBeNull();
    expect(getDiscountPercent(10, 8)).toBeNull();
  });
});
