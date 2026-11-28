import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import {
  REFERENCE,
  uvCategory,
  ratio,
  bandForRatio,
  trailingMean,
  assess,
} from './bands';
import {
  CURRENT_PM2_5,
  CURRENT_PM10,
  CURRENT_NO2,
  CURRENT_OZONE,
  CURRENT_UV_INDEX,
} from './fields';
import type { CurrentReading, HourlyForecast } from './types';

describe('bands and ratios', () => {
  describe('REFERENCE', () => {
    it('P1: should have correct WHO 24-hour levels', () => {
      expect(REFERENCE.pm2_5_24h).toBe(15);
      expect(REFERENCE.pm10_24h).toBe(45);
      expect(REFERENCE.no2_24h).toBe(25);
      expect(REFERENCE.o3_8h).toBe(100);
    });

    it('P1: should have correct WHO annual levels', () => {
      expect(REFERENCE.pm2_5_annual).toBe(5);
      expect(REFERENCE.pm10_annual).toBe(15);
      expect(REFERENCE.no2_annual).toBe(10);
      expect(REFERENCE.o3_peak).toBe(60);
    });
  });

  describe('uvCategory', () => {
    it('should categorize UV indices correctly', () => {
      expect(uvCategory(1)).toBe(0); // low (0-2)
      expect(uvCategory(3)).toBe(1); // moderate (3-5)
      expect(uvCategory(6)).toBe(2); // high (6-7)
      expect(uvCategory(8)).toBe(3); // very high (8-10)
      expect(uvCategory(11)).toBe(4); // extreme (11+)
      expect(uvCategory(null)).toBe(null); // no reading
    });

    it('P2: should handle boundary cases', () => {
      expect(uvCategory(2.9)).toBe(0);
      expect(uvCategory(3.0)).toBe(1);
      expect(uvCategory(5.9)).toBe(1);
      expect(uvCategory(6.0)).toBe(2);
    });

    it('P2: should handle extreme values', () => {
      expect(uvCategory(0)).toBe(0);
      expect(uvCategory(15)).toBe(4);
    });
  });

  describe('ratio', () => {
    it('should calculate correct ratios', () => {
      expect(ratio(15, 15)).toBe(1);
      expect(ratio(30, 15)).toBe(2);
      expect(ratio(7.5, 15)).toBe(0.5);
      expect(ratio(0, 15)).toBe(0);
    });

    it('should return null for null values', () => {
      expect(ratio(null, 15)).toBe(null);
    });

    it('P3: ratios should be non-negative for non-negative values', () => {
      fc.assert(
        fc.property(fc.integer({ min: 0, max: 1000 }), (value) => {
          const r = ratio(value, 10);
          return r === null || r >= 0;
        })
      );
    });
  });

  describe('bandForRatio', () => {
    it('should assign correct bands', () => {
      expect(bandForRatio(0)).toBe(0); // ≤ 0.5
      expect(bandForRatio(0.5)).toBe(0);
      expect(bandForRatio(0.75)).toBe(1); // ≤ 1
      expect(bandForRatio(1)).toBe(1);
      expect(bandForRatio(1.5)).toBe(2); // ≤ 2
      expect(bandForRatio(2)).toBe(2);
      expect(bandForRatio(3)).toBe(3); // ≤ 4
      expect(bandForRatio(4)).toBe(3);
      expect(bandForRatio(5)).toBe(4); // > 4
      expect(bandForRatio(null)).toBe(null);
    });

    it('P3: band should monotonically increase with ratio', () => {
      fc.assert(
        fc.property(
          fc.tuple(
            fc.float({ min: 0, max: 10, noNaN: true }),
            fc.float({ min: 0, max: 10, noNaN: true })
          ),
          ([r1, r2]) => {
            const b1 = bandForRatio(r1) as number;
            const b2 = bandForRatio(r2) as number;
            return r1 <= r2 ? b1 <= b2 : b1 >= b2;
          }
        )
      );
    });
  });

  describe('trailingMean', () => {
    it('should calculate mean over window', () => {
      const values = [1, 2, 3, 4, 5, null, 7, 8, 9, 10];
      expect(trailingMean(values, 4, 5)).toBe(3); // [1,2,3,4,5]
      expect(trailingMean(values, 9, 3)).toBe(9); // [8,9,10]
    });

    it('should require 75% non-null values', () => {
      // 24-hour window needs 18+ non-null
      const values = new Array(24).fill(null);
      values[0] = 10; // only 1 value, need 18
      expect(trailingMean(values, 23, 24)).toBe(null);

      // Add 18 values total
      for (let i = 1; i < 18; i++) values[i] = 10;
      expect(trailingMean(values, 23, 24)).toBe(10);
    });

    it('should handle edge cases', () => {
      // Empty window
      const empty: (number | null)[] = [];
      expect(trailingMean(empty, -1, 1)).toBe(null);

      // Single value
      expect(trailingMean([5], 0, 1)).toBe(5);
    });
  });

  describe('assess', () => {
    it('should assess all hazards', () => {
      const current: CurrentReading = {
        time: '2026-11-28T12:00',
        interval: 3600,
        pm2_5: 10,
        pm10: 20,
        nitrogen_dioxide: 15,
        ozone: 50,
        uv_index: 5,
        european_aqi: null,
      };

      // Create hourly data with 96 hours
      const hourly: HourlyForecast = {
        time: Array.from({ length: 96 }, (_, i) =>
          new Date(2026, 10, 27, i, 0).toISOString().slice(0, 16)
        ),
        pm2_5: Array(96).fill(10),
        pm10: Array(96).fill(20),
        nitrogen_dioxide: Array(96).fill(15),
        ozone: Array(96).fill(50),
        uv_index: Array(96).fill(5),
      };

      const result = assess(current, hourly, 72);

      expect(result.hazards).toHaveLength(5);
      expect(result.hazards[0].pollutant).toBe(CURRENT_PM2_5);
      expect(result.hazards[1].pollutant).toBe(CURRENT_PM10);
      expect(result.hazards[2].pollutant).toBe(CURRENT_NO2);
      expect(result.hazards[3].pollutant).toBe(CURRENT_OZONE);
      expect(result.hazards[4].pollutant).toBe(CURRENT_UV_INDEX);

      // All should have ratios
      expect(result.hazards[0].ratio).toBe(10 / 15); // PM2.5
      expect(result.hazards[1].ratio).toBe(20 / 45); // PM10

      expect(result.worst).toBeDefined();
    });

    it('should identify worst hazard', () => {
      const current: CurrentReading = {
        time: '2026-11-28T12:00',
        interval: 3600,
        pm2_5: 100, // band 4 (100/15 = 6.67)
        pm10: 20,
        nitrogen_dioxide: 15,
        ozone: 50,
        uv_index: 5,
        european_aqi: null,
      };

      const hourly: HourlyForecast = {
        time: Array.from({ length: 96 }, (_, i) =>
          new Date(2026, 10, 27, i, 0).toISOString().slice(0, 16)
        ),
        pm2_5: Array(96).fill(100),
        pm10: Array(96).fill(20),
        nitrogen_dioxide: Array(96).fill(15),
        ozone: Array(96).fill(50),
        uv_index: Array(96).fill(5),
      };

      const result = assess(current, hourly, 72);
      expect(result.worst.pollutant).toBe(CURRENT_PM2_5);
      expect(result.worst.band).toBe(4);
    });
  });
});
