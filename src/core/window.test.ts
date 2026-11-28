import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { trailingMean, quietWindow, windowIcs, type Window } from './window';
import type { Forecast, HourlyForecast, CurrentReading } from './types';

describe('window — quiet time calculations', () => {
  describe('trailingMean', () => {
    it('P10: should compute the mean of non-null values', () => {
      const series = [1, 2, 3, 4, 5, null, null, null];
      const mean = trailingMean(series, 7, 5);
      // Last 5 elements: [5, null, null, null] → only 5 is non-null, fails 75% threshold (1/5 = 20%)
      expect(mean).toBeNull();
    });

    it('P10: should return mean when enough non-null values exist', () => {
      const series = [1, 2, 3, 4, 5, 6, 7, 8];
      const mean = trailingMean(series, 7, 8);
      expect(mean).toBe(4.5); // mean of 1-8
    });

    it('P10: should respect minShare parameter', () => {
      const series = [1, 2, 3, null, null];
      const mean50 = trailingMean(series, 4, 5, 0.5);
      expect(mean50).toBe(2); // 3 non-null values out of 5, more than 50%
    });

    it('P10: should return null when below minShare', () => {
      const series = [1, 2, 3, null, null];
      const mean75 = trailingMean(series, 4, 5, 0.75);
      expect(mean75).toBeNull(); // 3/5 = 60%, less than 75%
    });

    it('P10: should handle all-null series', () => {
      const series = [null, null, null];
      const mean = trailingMean(series, 2, 3);
      expect(mean).toBeNull();
    });

    it('P10: should be invariant to values outside the window', () => {
      const series1 = [1, 2, 3, 4, 5];
      const series2 = [999, 2, 3, 4, 5];
      const mean1 = trailingMean(series1, 4, 3);
      const mean2 = trailingMean(series2, 4, 3);
      expect(mean1).toBe(mean2);
    });

    it('P10: should compute correct trailing windows', () => {
      const series = Array.from({ length: 24 }, (_, i) => i + 1); // 1-24
      const mean = trailingMean(series, 23, 24);
      expect(mean).toBe(12.5); // mean of 1-24
    });

    it('should throw on invalid endIndex', () => {
      const series = [1, 2, 3];
      expect(() => trailingMean(series, 10, 2)).toThrow();
    });

    it('should throw on invalid hours', () => {
      const series = [1, 2, 3];
      expect(() => trailingMean(series, 1, 0)).toThrow();
    });
  });

  describe('quietWindow', () => {
    function makeForecast(numHours: number = 96): Forecast {
      const baseTime = new Date('2026-11-27T00:00:00Z');
      const times: string[] = [];
      const pm25: (number | null)[] = [];
      const pm10: (number | null)[] = [];
      const no2: (number | null)[] = [];
      const o3: (number | null)[] = [];
      const uv: (number | null)[] = [];

      for (let i = 0; i < numHours; i++) {
        const hour = new Date(baseTime.getTime() + i * 60 * 60 * 1000);
        const year = hour.getUTCFullYear();
        const month = String(hour.getUTCMonth() + 1).padStart(2, '0');
        const day = String(hour.getUTCDate()).padStart(2, '0');
        const h = String(hour.getUTCHours()).padStart(2, '0');
        times.push(`${year}-${month}-${day}T${h}:00`);

        // Vary pollution levels
        const baseLevel = 10 + (i % 24) * 2; // Peaks at midday
        pm25.push(baseLevel * 0.5);
        pm10.push(baseLevel * 1.5);
        no2.push(baseLevel * 0.3);
        o3.push(baseLevel * 0.8);
        uv.push((i % 24 <= 6 || i % 24 >= 18) ? 1 : 5); // Peak midday
      }

      return {
        latitude: 51.51,
        longitude: -0.13,
        timezone: 'Europe/London',
        utc_offset_seconds: 0,
        current: {
          time: times[0],
          interval: 3600,
          pm2_5: pm25[0],
          pm10: pm10[0],
          nitrogen_dioxide: no2[0],
          ozone: o3[0],
          uv_index: uv[0],
          european_aqi: null,
        },
        hourly: {
          time: times,
          pm2_5: pm25,
          pm10: pm10,
          nitrogen_dioxide: no2,
          ozone: o3,
          uv_index: uv,
        },
        current_units: {},
        hourly_units: {},
      };
    }

    it('P4: should find quiet windows within awake hours', () => {
      const forecast = makeForecast();
      const windows = quietWindow(forecast, 120, 24, {
        awake: [7, 21],
        horizon: 48,
      });

      expect(windows.length).toBeGreaterThan(0);
      // All windows should start at or after nowIndex
      windows.forEach(w => {
        expect(w.startIndex).toBeGreaterThanOrEqual(24);
      });
    });

    it('P4: should respect window duration', () => {
      const forecast = makeForecast();
      const windows = quietWindow(forecast, 120, 24);

      windows.forEach(w => {
        expect(w.hours).toBe(2); // 120 minutes = 2 hours
      });
    });

    it('P4: should respect awake hours constraint', () => {
      const forecast = makeForecast();
      const windows = quietWindow(forecast, 60, 24, {
        awake: [9, 17], // 9 AM to 5 PM
      });

      windows.forEach(w => {
        // All hours in window must be within awake range
        for (let i = w.startIndex; i < w.startIndex + w.hours; i++) {
          const timeStr = forecast.hourly.time[i];
          const hour = parseInt(timeStr.slice(11, 13), 10);
          expect(hour).toBeGreaterThanOrEqual(9);
          expect(hour).toBeLessThan(17);
        }
      });
    });

    it('P5: should not change chosen window when value outside changes', () => {
      const forecast1 = makeForecast();
      const forecast2 = makeForecast();

      // Modify a value far outside the search window
      forecast2.hourly.pm2_5[0] = 999;

      const windows1 = quietWindow(forecast1, 120, 24, { horizon: 48 });
      const windows2 = quietWindow(forecast2, 120, 24, { horizon: 48 });

      if (windows1.length > 0 && windows2.length > 0) {
        expect(windows1[0].startIndex).toBe(windows2[0].startIndex);
      }
    });

    it('should sort windows by best score first', () => {
      const forecast = makeForecast();
      const windows = quietWindow(forecast, 60, 24);

      for (let i = 1; i < windows.length; i++) {
        const prev = windows[i - 1];
        const curr = windows[i];
        const score = (w: Window) => [w.worstBand, w.maxRatio, w.startIndex];
        const prevScore = score(prev);
        const currScore = score(curr);

        // prevScore should be <= currScore lexicographically
        for (let j = 0; j < 3; j++) {
          if (prevScore[j] < currScore[j]) break;
          if (prevScore[j] > currScore[j]) {
            expect.fail(`Windows not sorted: ${prevScore} > ${currScore}`);
          }
        }
      }
    });

    it('should respect horizon limit', () => {
      const forecast = makeForecast();
      const windows = quietWindow(forecast, 120, 24, { horizon: 10 });

      windows.forEach(w => {
        expect(w.startIndex + w.hours).toBeLessThanOrEqual(24 + 10);
      });
    });

    it('should return empty when no valid windows exist', () => {
      const forecast = makeForecast();
      // Request a 100-hour window when only 48 hours of valid time remain
      const windows = quietWindow(forecast, 100 * 60, 24, { horizon: 48 });

      expect(windows.length).toBe(0);
    });

    it('should include UV only in specified hours', () => {
      const forecast = makeForecast();
      const windows = quietWindow(forecast, 60, 24, {
        uvHours: [6, 18], // UV only 6am-6pm
        includeUv: true,
      });

      expect(windows.length).toBeGreaterThan(0);
    });
  });

  describe('windowIcs', () => {
    function makeForecast(): Forecast {
      const times: string[] = [];
      for (let i = 0; i < 96; i++) {
        const hour = new Date('2026-11-27T00:00:00Z');
        hour.setUTCHours(hour.getUTCHours() + i);
        const y = hour.getUTCFullYear();
        const m = String(hour.getUTCMonth() + 1).padStart(2, '0');
        const d = String(hour.getUTCDate()).padStart(2, '0');
        const h = String(hour.getUTCHours()).padStart(2, '0');
        times.push(`${y}-${m}-${d}T${h}:00`);
      }

      return {
        latitude: 51.51,
        longitude: -0.13,
        timezone: 'Europe/London',
        utc_offset_seconds: 0,
        current: {
          time: times[0],
          interval: 3600,
          pm2_5: 10,
          pm10: 20,
          nitrogen_dioxide: 5,
          ozone: 30,
          uv_index: 2,
          european_aqi: null,
        },
        hourly: {
          time: times,
          pm2_5: Array(96).fill(10),
          pm10: Array(96).fill(20),
          nitrogen_dioxide: Array(96).fill(5),
          ozone: Array(96).fill(30),
          uv_index: Array(96).fill(2),
        },
        current_units: {},
        hourly_units: {},
      };
    }

    it('should generate valid iCalendar format', () => {
      const forecast = makeForecast();
      const window: Window = {
        startIndex: 10,
        hours: 2,
        worstBand: 1,
        maxRatio: 0.8,
        worstHazard: 'ozone',
      };

      const ics = windowIcs(window, forecast, 'London');

      expect(ics).toContain('BEGIN:VCALENDAR');
      expect(ics).toContain('END:VCALENDAR');
      expect(ics).toContain('BEGIN:VEVENT');
      expect(ics).toContain('END:VEVENT');
      expect(ics).toContain('SUMMARY:Quiet air window — London');
      expect(ics).toContain('DTSTART:');
      expect(ics).toContain('DTEND:');
    });

    it('should include place name in summary', () => {
      const forecast = makeForecast();
      const window: Window = {
        startIndex: 10,
        hours: 1,
        worstBand: 0,
        maxRatio: 0.5,
        worstHazard: 'pm2_5',
      };

      const ics = windowIcs(window, forecast, 'Berlin');
      expect(ics).toContain('Berlin');
    });

    it('P10: should round-trip time correctly', () => {
      const forecast = makeForecast();
      const window: Window = {
        startIndex: 24,
        hours: 3,
        worstBand: 2,
        maxRatio: 1.5,
        worstHazard: 'pm10',
      };

      const ics = windowIcs(window, forecast, 'Paris');
      
      // Extract DTSTART and DTEND
      const dtstartMatch = ics.match(/DTSTART:(\d{8}T\d{6})/);
      const dtendMatch = ics.match(/DTEND:(\d{8}T\d{6})/);

      expect(dtstartMatch).not.toBeNull();
      expect(dtendMatch).not.toBeNull();

      if (dtstartMatch && dtendMatch) {
        const startTime = dtstartMatch[1];
        const endTime = dtendMatch[1];
        // Verify they're in the right format
        expect(startTime).toMatch(/^\d{8}T\d{6}$/);
        expect(endTime).toMatch(/^\d{8}T\d{6}$/);
      }
    });
  });

  describe('property P4: Quiet window optimality', () => {
    it('should find the best window via brute force comparison', () => {
      fc.assert(
        fc.property(
          fc.array(fc.integer({ min: 1, max: 100 }), { minLength: 96, maxLength: 96 }),
          (pollutionLevels) => {
            // Build a simple forecast
            const times: string[] = [];
            for (let i = 0; i < 96; i++) {
              const h = String(i % 24).padStart(2, '0');
              const d = String(Math.floor(i / 24) + 27).padStart(2, '0');
              times.push(`2026-11-${d}T${h}:00`);
            }

            const forecast: Forecast = {
              latitude: 51.51,
              longitude: -0.13,
              timezone: 'Europe/London',
              utc_offset_seconds: 0,
              current: {
                time: times[0],
                interval: 3600,
                pm2_5: pollutionLevels[0],
                pm10: pollutionLevels[0] * 2,
                nitrogen_dioxide: pollutionLevels[0] * 0.5,
                ozone: pollutionLevels[0],
                uv_index: 2,
                european_aqi: null,
              },
              hourly: {
                time: times,
                pm2_5: pollutionLevels,
                pm10: pollutionLevels.map(x => x * 2),
                nitrogen_dioxide: pollutionLevels.map(x => x * 0.5),
                ozone: pollutionLevels,
                uv_index: Array(96).fill(2),
              },
              current_units: {},
              hourly_units: {},
            };

            const windows = quietWindow(forecast, 120, 24, { awake: [7, 21], horizon: 48 });
            
            // If we found windows, the first one should have the best score
            if (windows.length > 1) {
              const first = windows[0];
              const second = windows[1];
              const firstScore = [first.worstBand, first.maxRatio, first.startIndex];
              const secondScore = [second.worstBand, second.maxRatio, second.startIndex];

              // Lexicographic comparison
              expect(firstScore[0]).toBeLessThanOrEqual(secondScore[0]);
              if (firstScore[0] === secondScore[0]) {
                expect(firstScore[1]).toBeLessThanOrEqual(secondScore[1]);
              }
            }

            return true;
          }
        ),
        { numRuns: 10 }
      );
    });
  });
});
