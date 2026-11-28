import { describe, it, expect } from 'vitest';
import { mulberry32, exponential } from './rng';

describe('rng — seeded PRNG', () => {
  describe('mulberry32', () => {
    it('should generate the same sequence for the same seed', () => {
      const rng1 = mulberry32(42);
      const rng2 = mulberry32(42);

      for (let i = 0; i < 100; i++) {
        const v1 = rng1();
        const v2 = rng2();
        expect(v1).toBe(v2);
      }
    });

    it('should generate different sequences for different seeds', () => {
      const rng1 = mulberry32(42);
      const rng2 = mulberry32(43);

      const seq1 = Array.from({ length: 10 }, () => rng1());
      const seq2 = Array.from({ length: 10 }, () => rng2());

      // At least one value should be different
      expect(seq1.some((v, i) => v !== seq2[i])).toBe(true);
    });

    it('should return values in [0, 1)', () => {
      const rng = mulberry32(123);
      for (let i = 0; i < 1000; i++) {
        const v = rng();
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThan(1);
      }
    });

    it('should not return all identical values', () => {
      const rng = mulberry32(999);
      const values = Array.from({ length: 100 }, () => rng());
      const uniqueValues = new Set(values);
      expect(uniqueValues.size).toBeGreaterThan(1);
    });

    it('should handle zero seed (might be non-ideal but should work)', () => {
      const rng = mulberry32(0);
      const v1 = rng();
      expect(typeof v1).toBe('number');
      expect(v1).toBeGreaterThanOrEqual(0);
      expect(v1).toBeLessThan(1);
    });
  });

  describe('exponential', () => {
    it('should return positive values', () => {
      const rng = mulberry32(42);
      for (let i = 0; i < 100; i++) {
        const v = exponential(rng, 2);
        expect(v).toBeGreaterThan(0);
      }
    });

    it('should have correct mean (1/lambda)', () => {
      const rng = mulberry32(42);
      const lambda = 2;
      const samples = Array.from({ length: 10000 }, () => exponential(rng, lambda));
      const mean = samples.reduce((a, b) => a + b) / samples.length;
      const expected = 1 / lambda;

      // Allow 10% tolerance for statistical fluctuation
      expect(Math.abs(mean - expected) / expected).toBeLessThan(0.1);
    });

    it('should throw on non-positive lambda', () => {
      const rng = mulberry32(42);
      expect(() => exponential(rng, 0)).toThrow();
      expect(() => exponential(rng, -1)).toThrow();
    });
  });
});
