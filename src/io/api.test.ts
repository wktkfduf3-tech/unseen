import { describe, it, expect, beforeEach, vi } from 'vitest';
import { airUrl, geoUrl } from './api';

describe('api', () => {
  describe('airUrl', () => {
    it('P9: should build correct air quality URL', () => {
      const url = airUrl(37.7749, -122.4194);

      expect(url).toContain('https://air-quality-api.open-meteo.com/v1/air-quality');
      expect(url).toContain('latitude=37.77');
      expect(url).toContain('longitude=-122.42');
      expect(url).toContain('current=pm2_5%2Cpm10%2Cnitrogen_dioxide%2Cozone%2Cuv_index%2Ceuropean_aqi');
      expect(url).toContain('hourly=pm2_5%2Cpm10%2Cnitrogen_dioxide%2Cozone%2Cuv_index');
      expect(url).toContain('past_days=1');
      expect(url).toContain('forecast_days=3');
      expect(url).toContain('timezone=auto');
    });

    it('P9: should round latitude and longitude to 2 decimals', () => {
      const url = airUrl(37.77491, -122.41942);

      expect(url).toContain('latitude=37.77');
      expect(url).toContain('longitude=-122.42');
    });

    it('P9: should handle negative coordinates', () => {
      const url = airUrl(-33.8688, 151.2093); // Sydney

      expect(url).toContain('latitude=-33.87');
      expect(url).toContain('longitude=151.21');
    });
  });

  describe('geoUrl', () => {
    it('should build correct geocoding URL', () => {
      const url = geoUrl('San Francisco');

      expect(url).toContain('https://geocoding-api.open-meteo.com/v1/search');
      expect(url).toContain('name=');
      expect(url).toContain('count=5');
      expect(url).toContain('language=en');
      expect(url).toContain('format=json');
    });

    it('should handle special characters', () => {
      const url = geoUrl('São Paulo');

      expect(url).toContain('https://geocoding-api.open-meteo.com/v1/search');
      expect(url).toContain('name=');
    });
  });
});
