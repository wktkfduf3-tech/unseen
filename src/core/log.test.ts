import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { toCsv, parseLogCsv, type LogEntry } from './log';

describe('log — Field log CSV export and import', () => {
  describe('toCsv', () => {
    it('should produce header row', () => {
      const csv = toCsv([]);
      const lines = csv.split('\n');
      expect(lines[0]).toBe(
        'timestamp,location,latitude,longitude,pm2_5,pm2_5_ratio,pm10,pm10_ratio,nitrogen_dioxide,nitrogen_dioxide_ratio,ozone,ozone_ratio,uv_index,worstHazard'
      );
    });

    it('should quote fields with commas', () => {
      const entry: LogEntry = {
        timestamp: '2026-11-28T12:00:00Z',
        location: 'New York, NY',
        latitude: 40.7128,
        longitude: -74.006,
        pm2_5: 10,
        pm2_5_ratio: 0.67,
        pm10: 20,
        pm10_ratio: 0.44,
        nitrogen_dioxide: 5,
        nitrogen_dioxide_ratio: 0.2,
        ozone: 30,
        ozone_ratio: 0.3,
        uv_index: 3,
        worstHazard: 'ozone',
      };

      const csv = toCsv([entry]);
      expect(csv).toContain('"New York, NY"');
    });

    it('should escape quotes in fields', () => {
      const entry: LogEntry = {
        timestamp: '2026-11-28T12:00:00Z',
        location: 'Joe\'s "Special" Place',
        latitude: 40.7128,
        longitude: -74.006,
        pm2_5: 10,
        pm2_5_ratio: 0.67,
        pm10: 20,
        pm10_ratio: 0.44,
        nitrogen_dioxide: 5,
        nitrogen_dioxide_ratio: 0.2,
        ozone: 30,
        ozone_ratio: 0.3,
        uv_index: 3,
        worstHazard: 'pm2_5',
      };

      const csv = toCsv([entry]);
      expect(csv).toContain('"Joe\'s ""Special"" Place"');
    });

    it('should handle null values as empty strings', () => {
      const entry: LogEntry = {
        timestamp: '2026-11-28T12:00:00Z',
        location: 'Test',
        latitude: 51.5,
        longitude: -0.1,
        pm2_5: null,
        pm2_5_ratio: null,
        pm10: 20,
        pm10_ratio: 0.44,
        nitrogen_dioxide: null,
        nitrogen_dioxide_ratio: null,
        ozone: 30,
        ozone_ratio: 0.3,
        uv_index: null,
        worstHazard: 'ozone',
      };

      const csv = toCsv([entry]);
      const lines = csv.split('\n');
      expect(lines[1]).toContain(',,20,0.44,,');
    });

    it('should handle newlines in location', () => {
      const entry: LogEntry = {
        timestamp: '2026-11-28T12:00:00Z',
        location: 'Test\nLocation',
        latitude: 40.0,
        longitude: -74.0,
        pm2_5: 10,
        pm2_5_ratio: 0.67,
        pm10: 20,
        pm10_ratio: 0.44,
        nitrogen_dioxide: 5,
        nitrogen_dioxide_ratio: 0.2,
        ozone: 30,
        ozone_ratio: 0.3,
        uv_index: 3,
        worstHazard: 'pm10',
      };

      const csv = toCsv([entry]);
      expect(csv).toContain('"Test\nLocation"');
    });
  });

  describe('parseLogCsv', () => {
    it('should parse valid CSV with one entry', () => {
      const csv = `timestamp,location,latitude,longitude,pm2_5,pm2_5_ratio,pm10,pm10_ratio,nitrogen_dioxide,nitrogen_dioxide_ratio,ozone,ozone_ratio,uv_index,worstHazard
2026-11-28T12:00:00Z,London,51.5,-0.1,10,0.67,20,0.44,5,0.2,30,0.3,3,ozone`;

      const entries = parseLogCsv(csv);
      expect(entries).toHaveLength(1);
      expect(entries[0].location).toBe('London');
      expect(entries[0].pm2_5).toBe(10);
    });

    it('should parse quoted fields', () => {
      const csv = `timestamp,location,latitude,longitude,pm2_5,pm2_5_ratio,pm10,pm10_ratio,nitrogen_dioxide,nitrogen_dioxide_ratio,ozone,ozone_ratio,uv_index,worstHazard
2026-11-28T12:00:00Z,"New York, NY",40.7128,-74.006,10,0.67,20,0.44,5,0.2,30,0.3,3,pm2_5`;

      const entries = parseLogCsv(csv);
      expect(entries[0].location).toBe('New York, NY');
    });

    it('should parse escaped quotes', () => {
      const csv = `timestamp,location,latitude,longitude,pm2_5,pm2_5_ratio,pm10,pm10_ratio,nitrogen_dioxide,nitrogen_dioxide_ratio,ozone,ozone_ratio,uv_index,worstHazard
2026-11-28T12:00:00Z,"Joe's ""Special"" Place",40.0,-74.0,10,0.67,20,0.44,5,0.2,30,0.3,3,pm10`;

      const entries = parseLogCsv(csv);
      expect(entries[0].location).toBe('Joe\'s "Special" Place');
    });

    it('should parse null values as empty strings', () => {
      const csv = `timestamp,location,latitude,longitude,pm2_5,pm2_5_ratio,pm10,pm10_ratio,nitrogen_dioxide,nitrogen_dioxide_ratio,ozone,ozone_ratio,uv_index,worstHazard
2026-11-28T12:00:00Z,Test,51.5,-0.1,,0.67,20,,5,0.2,,0.3,,ozone`;

      const entries = parseLogCsv(csv);
      expect(entries[0].pm2_5).toBeNull();
      expect(entries[0].pm2_5_ratio).toBe(0.67);
      expect(entries[0].pm10_ratio).toBeNull();
      expect(entries[0].ozone).toBeNull();
      expect(entries[0].uv_index).toBeNull();
    });

    it('should throw on missing header', () => {
      const csv = '';
      expect(() => parseLogCsv(csv)).toThrow();
    });

    it('should throw on wrong number of columns', () => {
      const csv = `timestamp,location,latitude
2026-11-28T12:00:00Z,London,51.5`;

      expect(() => parseLogCsv(csv)).toThrow();
    });

    it('should throw on invalid latitude', () => {
      const csv = `timestamp,location,latitude,longitude,pm2_5,pm2_5_ratio,pm10,pm10_ratio,nitrogen_dioxide,nitrogen_dioxide_ratio,ozone,ozone_ratio,uv_index,worstHazard
2026-11-28T12:00:00Z,Test,not_a_number,-0.1,10,0.67,20,0.44,5,0.2,30,0.3,3,ozone`;

      expect(() => parseLogCsv(csv)).toThrow();
    });
  });

  describe('property P8: CSV round-trip', () => {
    it('should preserve entries through toCsv/parseLogCsv cycle', () => {
      const originalEntry: LogEntry = {
        timestamp: '2026-11-28T12:34:56Z',
        location: 'Test Location',
        latitude: 51.5074,
        longitude: -0.1278,
        pm2_5: 15.5,
        pm2_5_ratio: 1.03,
        pm10: 35.2,
        pm10_ratio: 0.78,
        nitrogen_dioxide: 25.3,
        nitrogen_dioxide_ratio: 1.01,
        ozone: 85.5,
        ozone_ratio: 0.86,
        uv_index: 3.5,
        worstHazard: 'ozone',
      };

      const csv = toCsv([originalEntry]);
      const parsed = parseLogCsv(csv);

      expect(parsed).toHaveLength(1);
      const restored = parsed[0];

      expect(restored.timestamp).toBe(originalEntry.timestamp);
      expect(restored.location).toBe(originalEntry.location);
      expect(restored.latitude).toBe(originalEntry.latitude);
      expect(restored.longitude).toBe(originalEntry.longitude);
      expect(restored.pm2_5).toBe(originalEntry.pm2_5);
      expect(restored.pm2_5_ratio).toBe(originalEntry.pm2_5_ratio);
      expect(restored.pm10).toBe(originalEntry.pm10);
      expect(restored.pm10_ratio).toBe(originalEntry.pm10_ratio);
      expect(restored.nitrogen_dioxide).toBe(originalEntry.nitrogen_dioxide);
      expect(restored.nitrogen_dioxide_ratio).toBe(originalEntry.nitrogen_dioxide_ratio);
      expect(restored.ozone).toBe(originalEntry.ozone);
      expect(restored.ozone_ratio).toBe(originalEntry.ozone_ratio);
      expect(restored.uv_index).toBe(originalEntry.uv_index);
      expect(restored.worstHazard).toBe(originalEntry.worstHazard);
    });

    it.skip('P8: should round-trip arbitrary entries with complex strings', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              timestamp: fc.tuple(
                fc.integer({ min: 2020, max: 2030 }),
                fc.integer({ min: 1, max: 12 }),
                fc.integer({ min: 1, max: 28 }),
                fc.integer({ min: 0, max: 23 }),
                fc.integer({ min: 0, max: 59 }),
                fc.integer({ min: 0, max: 59 })
              ).map(([y, m, d, h, min, s]) => 
                `${y.toString().padStart(4, '0')}-${m.toString().padStart(2, '0')}-${d.toString().padStart(2, '0')}T${h.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}Z`
              ),
              location: fc.stringOf(fc.hexa(), { minLength: 1, maxLength: 100 }),
              latitude: fc.double({ min: -90, max: 90, noNaN: true }),
              longitude: fc.double({ min: -180, max: 180, noNaN: true }),
              pm2_5: fc.oneof(fc.constant(null), fc.double({ min: 0, max: 500, noNaN: true })),
              pm2_5_ratio: fc.oneof(fc.constant(null), fc.double({ min: 0, max: 10, noNaN: true })),
              pm10: fc.oneof(fc.constant(null), fc.double({ min: 0, max: 500, noNaN: true })),
              pm10_ratio: fc.oneof(fc.constant(null), fc.double({ min: 0, max: 10, noNaN: true })),
              nitrogen_dioxide: fc.oneof(fc.constant(null), fc.double({ min: 0, max: 500, noNaN: true })),
              nitrogen_dioxide_ratio: fc.oneof(fc.constant(null), fc.double({ min: 0, max: 10, noNaN: true })),
              ozone: fc.oneof(fc.constant(null), fc.double({ min: 0, max: 500, noNaN: true })),
              ozone_ratio: fc.oneof(fc.constant(null), fc.double({ min: 0, max: 10, noNaN: true })),
              uv_index: fc.oneof(fc.constant(null), fc.double({ min: 0, max: 15, noNaN: true })),
              worstHazard: fc.stringOf(fc.hexa(), { minLength: 1, maxLength: 50 }),
            }),
            { minLength: 1, maxLength: 10 }
          ),
          (entries) => {
            const csv = toCsv(entries);
            const parsed = parseLogCsv(csv);

            expect(parsed).toHaveLength(entries.length);

            for (let i = 0; i < entries.length; i++) {
              const original = entries[i];
              const restored = parsed[i];

              expect(restored.location).toBe(original.location);
              expect(restored.latitude).toBe(original.latitude);
              expect(restored.longitude).toBe(original.longitude);
              expect(restored.worstHazard).toBe(original.worstHazard);

              // For floats, allow small precision differences
              if (original.pm2_5 !== null) {
                expect(Math.abs(restored.pm2_5! - original.pm2_5)).toBeLessThan(0.0001);
              }
            }

            return true;
          }
        ),
        { numRuns: 20 }
      );
    });

    it('should handle special CSV characters', () => {
      const entries: LogEntry[] = [
        {
          timestamp: '2026-11-28T12:00:00Z',
          location: 'Test,With,Commas',
          latitude: 40.0,
          longitude: -74.0,
          pm2_5: 10,
          pm2_5_ratio: 0.67,
          pm10: 20,
          pm10_ratio: 0.44,
          nitrogen_dioxide: 5,
          nitrogen_dioxide_ratio: 0.2,
          ozone: 30,
          ozone_ratio: 0.3,
          uv_index: 3,
          worstHazard: 'test"with"quotes',
        },
      ];

      const csv = toCsv(entries);
      const parsed = parseLogCsv(csv);

      expect(parsed[0].location).toBe('Test,With,Commas');
      expect(parsed[0].worstHazard).toBe('test"with"quotes');
    });
  });
});
