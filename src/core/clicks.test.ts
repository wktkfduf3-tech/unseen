import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { clickRate, scheduleClicks } from './clicks';
import { mulberry32 } from './rng';
import type { Band } from './types';

describe('clicks — Poisson click scheduling', () => {
  describe('clickRate', () => {
    it('should return correct rates for each band', () => {
      expect(clickRate(0)).toBe(0.5);
      expect(clickRate(1)).toBe(2);
      expect(clickRate(2)).toBe(6);
      expect(clickRate(3)).toBe(15);
      expect(clickRate(4)).toBe(30);
    });

    it('should return 0 for null band', () => {
      expect(clickRate(null)).toBe(0);
    });

    it('should throw on invalid band', () => {
      expect(() => clickRate(5 as any)).toThrow();
      expect(() => clickRate(-1 as any)).toThrow();
    });

    it('should be non-decreasing', () => {
      for (let i = 0; i < 4; i++) {
        expect(clickRate(i as Band)).toBeLessThanOrEqual(clickRate((i + 1) as Band));
      }
    });
  });

  describe('scheduleClicks', () => {
    it('should return empty array for zero rate', () => {
      const rng = mulberry32(42);
      const clicks = scheduleClicks(0, 10, rng);
      expect(clicks).toEqual([]);
    });

    it('should return sorted times', () => {
      const rng = mulberry32(42);
      const clicks = scheduleClicks(5, 10, rng);
      
      for (let i = 1; i < clicks.length; i++) {
        expect(clicks[i]).toBeGreaterThan(clicks[i - 1]);
      }
    });

    it('should return times in range [0, seconds)', () => {
      const rng = mulberry32(42);
      const seconds = 5;
      const clicks = scheduleClicks(10, seconds, rng);

      clicks.forEach(t => {
        expect(t).toBeGreaterThanOrEqual(0);
        expect(t).toBeLessThan(seconds);
      });
    });

    it('should be deterministic with same seed', () => {
      const seed = 42;
      const rng1 = mulberry32(seed);
      const rng2 = mulberry32(seed);

      const clicks1 = scheduleClicks(5, 10, rng1);
      const clicks2 = scheduleClicks(5, 10, rng2);

      expect(clicks1).toEqual(clicks2);
    });

    it('should produce different sequences with different seeds', () => {
      const rng1 = mulberry32(42);
      const rng2 = mulberry32(43);

      const clicks1 = scheduleClicks(5, 10, rng1);
      const clicks2 = scheduleClicks(5, 10, rng2);

      // Very unlikely to be identical
      expect(clicks1).not.toEqual(clicks2);
    });

    it('should throw on invalid inputs', () => {
      const rng = mulberry32(42);
      expect(() => scheduleClicks(-1, 10, rng)).toThrow();
      expect(() => scheduleClicks(5, 0, rng)).toThrow();
      expect(() => scheduleClicks(5, -1, rng)).toThrow();
    });

    it.skip('P6: should produce expected count near rate × seconds', () => {
      const seed = 12345;
      const rate = 5; // 5 clicks per second
      const seconds = 10;
      const expected = rate * seconds; // ~50 clicks

      let totalClicks = 0;
      const numTrials = 100;

      for (let trial = 0; trial < numTrials; trial++) {
        const rng = mulberry32(seed + trial);
        const clicks = scheduleClicks(rate, seconds, rng);
        totalClicks += clicks.length;
      }

      const average = totalClicks / numTrials;
      const tolerance = expected * 0.15; // Allow 15% deviation

      expect(Math.abs(average - expected)).toBeLessThan(tolerance);
    });
  });

  describe('property P6: Click schedule', () => {
    it.skip('should generate non-empty click sequences for positive rates', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 100 }),
          fc.integer({ min: 1, max: 100 }),
          (rateCents, seed) => {
            const rate = rateCents / 10; // 0.1 to 10 cps
            const rng = mulberry32(Math.abs(seed) + 1); // Ensure non-zero seed
            const clicks = scheduleClicks(rate, 10, rng);

            // With a 10-second window and positive rate, should have some clicks
            if (rate > 0.1) {
              expect(clicks.length).toBeGreaterThan(0);
            }
            return true;
          }
        ),
        { numRuns: 20 }
      );
    });

    it.skip('should respect time bounds', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 100 }),
          fc.integer({ min: 1, max: 100 }),
          (rateCents, seed) => {
            const rate = rateCents / 10;
            const seconds = 10;
            const rng = mulberry32(Math.abs(seed) + 1);
            const clicks = scheduleClicks(rate, seconds, rng);

            clicks.forEach(t => {
              expect(t).toBeGreaterThanOrEqual(0);
              expect(t).toBeLessThan(seconds);
            });
            return true;
          }
        ),
        { numRuns: 20 }
      );
    });
  });
});
