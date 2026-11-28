/**
 * WHO reference levels and ratio/band calculations
 * Property P1, P2, P3
 */

import type { Reference, CurrentReading, HourlyForecast, Hazard, Assessment, UVBand, Band } from './types';
import {
  CURRENT_PM2_5,
  CURRENT_PM10,
  CURRENT_NO2,
  CURRENT_OZONE,
  CURRENT_UV_INDEX,
  HOURLY_PM2_5,
  HOURLY_PM10,
  HOURLY_NO2,
  HOURLY_OZONE,
  HOURLY_UV_INDEX,
} from './fields';

/**
 * WHO 2021 Air Quality Guideline levels (µg/m³)
 * and UV index categories
 */
export const REFERENCE: Reference = {
  pm2_5_24h: 15,
  pm2_5_annual: 5,
  pm10_24h: 45,
  pm10_annual: 15,
  no2_24h: 25,
  no2_annual: 10,
  o3_8h: 100,
  o3_peak: 60,
};

/**
 * UV index categories (WHO, Global Solar UV Index: A Practical Guide, 2002)
 * Returns the category index (0-4) based on UV index value
 */
export function uvCategory(uvIndex: number | null): UVBand {
  if (uvIndex === null || uvIndex === undefined) return null;
  if (uvIndex < 3) return 0; // low (0-2)
  if (uvIndex < 6) return 1; // moderate (3-5)
  if (uvIndex < 8) return 2; // high (6-7)
  if (uvIndex < 11) return 3; // very high (8-10)
  return 4; // extreme (11+)
}

/**
 * Calculate the ratio of a pollutant value to its WHO guideline level
 * @param value - the current pollutant concentration (µg/m³) or UV index
 * @param reference - the WHO guideline level
 * @returns the ratio (value / reference), or null if value is null
 */
export function ratio(value: number | null, reference: number): number | null {
  if (value === null || value === undefined) return null;
  return value / reference;
}

/**
 * Determine the band (0-4) for a given ratio
 * Band 0: ≤ 0.5 (quiet)
 * Band 1: ≤ 1 (stirring)
 * Band 2: ≤ 2 (restless)
 * Band 3: ≤ 4 (haunting)
 * Band 4: > 4 (screaming)
 */
export function bandForRatio(r: number | null): Band {
  if (r === null || r === undefined) return null;
  if (r <= 0.5) return 0;
  if (r <= 1) return 1;
  if (r <= 2) return 2;
  if (r <= 4) return 3;
  return 4;
}

/**
 * Calculate the trailing mean over a window of hours
 * Returns null if fewer than 75% of values are non-null
 */
export function trailingMean(
  values: (number | null)[],
  endIndex: number,
  windowHours: number
): number | null {
  const startIndex = Math.max(0, endIndex - windowHours + 1);
  const window = values.slice(startIndex, endIndex + 1);

  const nonNull = window.filter(v => v !== null && v !== undefined);
  const minRequired = Math.ceil(windowHours * 0.75);

  if (nonNull.length < minRequired) return null;

  const sum = nonNull.reduce((acc, v) => acc + (v as number), 0);
  return sum / nonNull.length;
}

/**
 * Assess all hazards at the current moment
 * Returns the worst hazard and all hazards
 */
export function assess(
  current: CurrentReading,
  hourly: HourlyForecast,
  nowIndex: number
): Assessment {
  const hazards: Hazard[] = [];

  // PM2.5: 24-hour average
  const pm25_24h = trailingMean(hourly.pm2_5, nowIndex, 24);
  const pm25_ratio = pm25_24h !== null ? ratio(pm25_24h, REFERENCE.pm2_5_24h) : null;
  hazards.push({
    pollutant: CURRENT_PM2_5,
    latest: current.pm2_5,
    ratio: pm25_ratio,
    band: bandForRatio(pm25_ratio),
    avgType: pm25_24h !== null ? '24h' : 'latest',
  });

  // PM10: 24-hour average
  const pm10_24h = trailingMean(hourly.pm10, nowIndex, 24);
  const pm10_ratio = pm10_24h !== null ? ratio(pm10_24h, REFERENCE.pm10_24h) : null;
  hazards.push({
    pollutant: CURRENT_PM10,
    latest: current.pm10,
    ratio: pm10_ratio,
    band: bandForRatio(pm10_ratio),
    avgType: pm10_24h !== null ? '24h' : 'latest',
  });

  // NO2: 24-hour average
  const no2_24h = trailingMean(hourly.nitrogen_dioxide, nowIndex, 24);
  const no2_ratio = no2_24h !== null ? ratio(no2_24h, REFERENCE.no2_24h) : null;
  hazards.push({
    pollutant: CURRENT_NO2,
    latest: current.nitrogen_dioxide,
    ratio: no2_ratio,
    band: bandForRatio(no2_ratio),
    avgType: no2_24h !== null ? '24h' : 'latest',
  });

  // O3: 8-hour average
  const o3_8h = trailingMean(hourly.ozone, nowIndex, 8);
  const o3_ratio = o3_8h !== null ? ratio(o3_8h, REFERENCE.o3_8h) : null;
  hazards.push({
    pollutant: CURRENT_OZONE,
    latest: current.ozone,
    ratio: o3_ratio,
    band: bandForRatio(o3_ratio),
    avgType: o3_8h !== null ? '8h' : 'latest',
  });

  // UV Index: use category, not ratio
  const uv_cat = uvCategory(current.uv_index);
  hazards.push({
    pollutant: CURRENT_UV_INDEX,
    latest: current.uv_index,
    ratio: current.uv_index !== null ? current.uv_index : null, // store raw value for reference
    band: uv_cat,
    avgType: 'latest',
  });

  // Find worst (highest band number, ties broken by order)
  const worst = hazards.reduce((w, h) => {
    if (w.band === null) return h;
    if (h.band === null) return w;
    return (h.band as number) > (w.band as number) ? h : w;
  });

  return { hazards, worst };
}
