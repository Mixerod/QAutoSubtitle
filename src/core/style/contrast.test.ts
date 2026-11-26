import { describe, expect, it } from 'vitest';
import { contrastRatio, isWcagAa } from './contrast';

describe('WCAG contrast', () => {
  it('computes 21:1 for black and white', () => {
    expect(contrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21, 1);
  });

  it('computes 1:1 for identical colors', () => {
    expect(contrastRatio('#2F5BEA', '#2F5BEA')).toBeCloseTo(1, 2);
  });

  it('validates WCAG AA 4.5:1 threshold', () => {
    expect(isWcagAa('#FFFFFF', '#000000')).toBe(true);
    expect(isWcagAa('#FFE600', '#000000')).toBe(true);
    expect(isWcagAa('#CCCCCC', '#FFFFFF')).toBe(false);
  });
});
