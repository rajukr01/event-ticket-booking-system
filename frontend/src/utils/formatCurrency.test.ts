import { describe, expect, it } from 'vitest';
import { formatCurrency } from './formatCurrency';

describe('formatCurrency', () => {
  it('formats INR amounts using Indian digit grouping', () => {
    expect(formatCurrency(12500)).toContain('12,500');
  });

  it('rejects non-finite values', () => {
    expect(() => formatCurrency(Number.NaN)).toThrow('finite number');
  });
});
