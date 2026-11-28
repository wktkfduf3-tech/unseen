import { describe, it, expect } from 'vitest';
import { parseForecast, parseGeocodingResponse, findNowIndex, ContractError } from './parse';

describe('parse', () => {
  describe('parseForecast', () => {
    it('P7: should parse a valid forecast response', () => {
      const response = {
        latitude: 37.7749,
        longitude: -122.4194,
        timezone: 'America/Los_Angeles',
        utc_offset_seconds: -28800,
        current: {
          time: '2026-11-28T14:00',
          interval: 3600,
          pm2_5: 12.5,
          pm10: 25.3,
          nitrogen_dioxide: 15.2,
          ozone: 45.8,
          uv_index: 3.2,
          european_aqi: 45,
        },
        hourly: {
          time: Array.from({ length: 96 }, (_, i) =>
            new Date(2026, 10, 27, i, 0).toISOString().slice(0, 16)
          ),
          pm2_5: Array(96).fill(12.5),
          pm10: Array(96).fill(25.3),
          nitrogen_dioxide: Array(96).fill(15.2),
          ozone: Array(96).fill(45.8),
          uv_index: Array(96).fill(3.2),
        },
        current_units: { pm2_5: 'µg/m³', pm10: 'µg/m³' },
        hourly_units: { pm2_5: 'µg/m³', pm10: 'µg/m³' },
      };

      const result = parseForecast(response);
      expect(result.latitude).toBe(37.7749);
      expect(result.longitude).toBe(-122.4194);
      expect(result.current.pm2_5).toBe(12.5);
      expect(result.hourly.time.length).toBe(96);
    });

    it('P7: should allow null values in current', () => {
      const response = {
        latitude: 37.7749,
        longitude: -122.4194,
        timezone: 'America/Los_Angeles',
        utc_offset_seconds: -28800,
        current: {
          time: '2026-11-28T14:00',
          interval: 3600,
          pm2_5: null,
          pm10: 25.3,
          nitrogen_dioxide: null,
          ozone: 45.8,
          uv_index: null,
          european_aqi: null,
        },
        hourly: {
          time: Array.from({ length: 96 }, (_, i) =>
            new Date(2026, 10, 27, i, 0).toISOString().slice(0, 16)
          ),
          pm2_5: Array(96).fill(null),
          pm10: Array(96).fill(25.3),
          nitrogen_dioxide: Array(96).fill(null),
          ozone: Array(96).fill(45.8),
          uv_index: Array(96).fill(null),
        },
        current_units: { pm2_5: 'µg/m³' },
        hourly_units: { pm2_5: 'µg/m³' },
      };

      const result = parseForecast(response);
      expect(result.current.pm2_5).toBe(null);
      expect(result.current.nitrogen_dioxide).toBe(null);
    });

    it('P7: should throw ContractError for invalid latitude', () => {
      const response = {
        latitude: 'not a number',
        longitude: -122.4194,
        timezone: 'America/Los_Angeles',
        utc_offset_seconds: -28800,
        current: {
          time: '2026-11-28T14:00',
          interval: 3600,
          pm2_5: 12.5,
          pm10: 25.3,
          nitrogen_dioxide: 15.2,
          ozone: 45.8,
          uv_index: 3.2,
          european_aqi: null,
        },
        hourly: {
          time: Array.from({ length: 96 }, (_, i) => `2026-11-${27 + Math.floor(i / 24)}`),
          pm2_5: Array(96).fill(12.5),
          pm10: Array(96).fill(25.3),
          nitrogen_dioxide: Array(96).fill(15.2),
          ozone: Array(96).fill(45.8),
          uv_index: Array(96).fill(3.2),
        },
        current_units: {},
        hourly_units: {},
      };

      expect(() => parseForecast(response)).toThrow(ContractError);
    });

    it('P7: should throw ContractError if hourly arrays are misaligned', () => {
      const response = {
        latitude: 37.7749,
        longitude: -122.4194,
        timezone: 'America/Los_Angeles',
        utc_offset_seconds: -28800,
        current: {
          time: '2026-11-28T14:00',
          interval: 3600,
          pm2_5: 12.5,
          pm10: 25.3,
          nitrogen_dioxide: 15.2,
          ozone: 45.8,
          uv_index: 3.2,
          european_aqi: null,
        },
        hourly: {
          time: Array.from({ length: 96 }, (_, i) =>
            new Date(2026, 10, 27, i, 0).toISOString().slice(0, 16)
          ),
          pm2_5: Array(96).fill(12.5),
          pm10: Array(50).fill(25.3), // Wrong length!
          nitrogen_dioxide: Array(96).fill(15.2),
          ozone: Array(96).fill(45.8),
          uv_index: Array(96).fill(3.2),
        },
        current_units: {},
        hourly_units: {},
      };

      expect(() => parseForecast(response)).toThrow(ContractError);
    });
  });

  describe('findNowIndex', () => {
    it('should find the index of the current hour', () => {
      const times = Array.from({ length: 96 }, (_, i) =>
        new Date(2026, 10, 27, i, 0).toISOString().slice(0, 16)
      );

      // The current time matches the 72nd hour (3 days * 24 hours)
      const nowIndex = findNowIndex(times, '2026-11-29T23:00');
      expect(times[nowIndex].slice(0, 13)).toBe('2026-11-29T23');
    });

    it('should handle exact matches', () => {
      const times = [
        '2026-11-27T00:00',
        '2026-11-27T01:00',
        '2026-11-27T02:00',
      ];

      expect(findNowIndex(times, '2026-11-27T01:30')).toBe(1);
    });
  });

  describe('parseGeocodingResponse', () => {
    it('should parse a valid geocoding response', () => {
      const response = {
        results: [
          {
            name: 'San Francisco',
            latitude: 37.7749,
            longitude: -122.4194,
            country: 'United States',
            country_code: 'US',
            admin1: 'California',
            timezone: 'America/Los_Angeles',
          },
          {
            name: 'San Francisco de Macorís',
            latitude: 19.3014,
            longitude: -70.2521,
            country: 'Dominican Republic',
            country_code: 'DO',
            timezone: 'America/Puerto_Rico',
          },
        ],
      };

      const result = parseGeocodingResponse(response);
      expect(result).toHaveLength(2);
      expect(result[0].name).toBe('San Francisco');
      expect(result[0].admin1).toBe('California');
      expect(result[1].admin1).toBeUndefined();
    });

    it('should handle empty results', () => {
      const response = {
        results: [],
      };

      const result = parseGeocodingResponse(response);
      expect(result).toHaveLength(0);
    });

    it('should handle missing results field', () => {
      const response = {};

      const result = parseGeocodingResponse(response);
      expect(result).toHaveLength(0);
    });

    it('should throw ContractError for invalid result', () => {
      const response = {
        results: [
          {
            name: 'San Francisco',
            latitude: 'not a number', // Invalid
            longitude: -122.4194,
            country: 'United States',
            country_code: 'US',
            timezone: 'America/Los_Angeles',
          },
        ],
      };

      expect(() => parseGeocodingResponse(response)).toThrow(ContractError);
    });
  });

  describe('integration with fixtures', () => {
    it('P7: should parse all recorded fixture files without error', async () => {
      // Import fixture files
      const fixtures = await Promise.all([
        import('../../site/fixtures/seoul-2026-11-29.json', { assert: { type: 'json' } }).then(m => m.default),
        import('../../site/fixtures/delhi-2026-11-29.json', { assert: { type: 'json' } }).then(m => m.default),
        import('../../site/fixtures/london-2026-11-29.json', { assert: { type: 'json' } }).then(m => m.default),
        import('../../site/fixtures/los-angeles-2026-11-29.json', { assert: { type: 'json' } }).then(m => m.default),
      ]);

      for (const fixture of fixtures) {
        expect(() => parseForecast(fixture)).not.toThrow();
        const result = parseForecast(fixture);
        
        // Verify structure
        expect(result).toHaveProperty('latitude');
        expect(result).toHaveProperty('longitude');
        expect(result).toHaveProperty('timezone');
        expect(result).toHaveProperty('current');
        expect(result).toHaveProperty('hourly');
        
        // Verify hourly array alignment
        expect(result.hourly.time.length).toBe(96);
        expect(result.hourly.pm2_5.length).toBe(96);
        expect(result.hourly.pm10.length).toBe(96);
        expect(result.hourly.nitrogen_dioxide.length).toBe(96);
        expect(result.hourly.ozone.length).toBe(96);
        expect(result.hourly.uv_index.length).toBe(96);
      }
    });
  });
});
