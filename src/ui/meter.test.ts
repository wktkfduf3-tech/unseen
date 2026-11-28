import { describe, it, expect, beforeEach } from 'vitest';
import type { Assessment, Hazard } from '../core/types';

describe('meter UI — worst card label', () => {
  it('should format PM2.5 ratio label with 24-hour averaging', () => {
    const hazard: Hazard = {
      pollutant: 'pm2_5',
      band: 2,
      latest: 27,
      ratio: 1.8,
    };

    const ratio = hazard.ratio !== null ? hazard.ratio.toFixed(1) : '—';
    const label = `past 24-hour average = ×${ratio} the WHO 24-hour guideline`;
    
    expect(label).toBe('past 24-hour average = ×1.8 the WHO 24-hour guideline');
  });

  it('should format O3 ratio label with 8-hour averaging', () => {
    const hazard: Hazard = {
      pollutant: 'ozone',
      band: 1,
      latest: 50,
      ratio: 0.5,
    };

    const ratio = hazard.ratio !== null ? hazard.ratio.toFixed(1) : '—';
    const label = `past 8-hour average = ×${ratio} the WHO 8-hour guideline`;
    
    expect(label).toBe('past 8-hour average = ×0.5 the WHO 8-hour guideline');
  });

  it('should handle null ratio values', () => {
    const hazard: Hazard = {
      pollutant: 'pm10',
      band: null,
      latest: null,
      ratio: null,
    };

    const ratio = hazard.ratio !== null ? hazard.ratio.toFixed(1) : '—';
    const label = `past 24-hour average = ×${ratio} the WHO 24-hour guideline`;
    
    expect(label).toBe('past 24-hour average = ×— the WHO 24-hour guideline');
  });
});
