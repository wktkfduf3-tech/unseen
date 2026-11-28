import { describe, it, expect } from 'vitest';
import { formatPlace } from './place';
import type { GeocodingResult } from '../core/types';

describe('place', () => {
  describe('formatPlace', () => {
    it('should format a place with admin1', () => {
      const place: GeocodingResult = {
        name: 'San Francisco',
        latitude: 37.7749,
        longitude: -122.4194,
        country: 'United States',
        country_code: 'US',
        admin1: 'California',
        timezone: 'America/Los_Angeles',
      };

      expect(formatPlace(place)).toBe('San Francisco, California, United States');
    });

    it('should format a place without admin1', () => {
      const place: GeocodingResult = {
        name: 'London',
        latitude: 51.5074,
        longitude: -0.1278,
        country: 'United Kingdom',
        country_code: 'GB',
        timezone: 'Europe/London',
      };

      expect(formatPlace(place)).toBe('London, United Kingdom');
    });
  });
});
