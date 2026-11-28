/**
 * Quiet window calculation — finding the best time for outdoor activity
 * Pure functions for computing trailing means and searching for quiet windows
 */

import type { Forecast, Band } from './types';
import { assess } from './bands';

/**
 * Compute the trailing mean of a series over a window ending at endIndex
 * Returns null if fewer than minShare (default 75%) of values are non-null
 *
 * @param series Array of values or nulls
 * @param endIndex Index to end the window at (inclusive)
 * @param hours Number of hours to look back
 * @param minShare Minimum proportion of non-null values required (0–1)
 * @returns Mean of non-null values, or null if insufficient coverage
 */
export function trailingMean(
  series: (number | null)[],
  endIndex: number,
  hours: number,
  minShare: number = 0.75
): number | null {
  if (endIndex >= series.length) {
    throw new Error('endIndex out of bounds');
  }
  if (hours <= 0) {
    throw new Error('hours must be positive');
  }

  const startIndex = Math.max(0, endIndex - hours + 1);
  const values = series.slice(startIndex, endIndex + 1);
  const nonNull = values.filter(v => v !== null) as number[];

  if (nonNull.length === 0) {
    return null;
  }

  const requiredCount = Math.ceil(hours * minShare);
  if (nonNull.length < requiredCount) {
    return null;
  }

  return nonNull.reduce((sum, v) => sum + v, 0) / nonNull.length;
}

/**
 * Quiet window result
 */
export interface Window {
  startIndex: number;
  hours: number;
  worstBand: Band;
  maxRatio: number;
  worstHazard: string; // Pollutant name string, e.g., "pm2_5", "ozone"
}

/**
 * Options for quiet window search
 */
export interface QuietWindowOptions {
  awake: [number, number]; // local hour range, e.g. [7, 21] = 7 AM to 9 PM
  uvHours: [number, number]; // local hour range to include UV, e.g. [6, 18]
  horizon: number; // maximum hours to search ahead
  includeUv: boolean; // whether to include UV in the assessment
}

const DEFAULT_QUIET_WINDOW_OPTIONS: QuietWindowOptions = {
  awake: [7, 21],
  uvHours: [6, 18],
  horizon: 48,
  includeUv: true,
};

/**
 * Find the quiet window (best time for outdoor activity)
 * Returns all candidate windows sorted by score (best first)
 * Score = (max band, max ratio, start time)
 *
 * @param forecast The air quality forecast
 * @param minutes Duration requested (30, 60, 120, or 180)
 * @param nowIndex Hour index of the current time in the forecast
 * @param options Search options
 * @returns Array of valid windows sorted by score (best first)
 */
export function quietWindow(
  forecast: Forecast,
  minutes: number,
  nowIndex: number,
  options?: Partial<QuietWindowOptions>
): Window[] {
  const opts = { ...DEFAULT_QUIET_WINDOW_OPTIONS, ...options };
  const hours = Math.ceil(minutes / 60);

  if (hours <= 0) {
    throw new Error('minutes must be positive');
  }
  if (nowIndex < 0 || nowIndex >= forecast.hourly.time.length) {
    throw new Error('nowIndex out of bounds');
  }

  const windows: Window[] = [];

  // Try every possible start time
  for (let startIndex = nowIndex; startIndex + hours <= nowIndex + opts.horizon; startIndex++) {
    // Check if the window fits entirely within awake hours
    let fitsBounds = true;
    const awakeStart = opts.awake[0];
    const awakeEnd = opts.awake[1];

    for (let i = startIndex; i < startIndex + hours; i++) {
      if (i >= forecast.hourly.time.length) {
        fitsBounds = false;
        break;
      }
      // Extract local hour from ISO time string "YYYY-MM-DDTHH:mm"
      const timeStr = forecast.hourly.time[i];
      const localHour = parseInt(timeStr.slice(11, 13), 10);

      // Check if this hour is within awake range
      // awakeStart <= localHour < awakeEnd (awakeEnd hour not included, e.g., 21:00 is last awake minute)
      if (!(awakeStart <= localHour && localHour < awakeEnd)) {
        fitsBounds = false;
        break;
      }
    }

    if (!fitsBounds) continue;

    // Compute worst band and max ratio over this window
    let worstBand: Band = null;
    let maxRatio = 0;
    let worstHazard: string | null = null;
    let hasNonNull = false;

    for (let i = startIndex; i < startIndex + hours; i++) {
      const timeStr = forecast.hourly.time[i];
      const localHour = parseInt(timeStr.slice(11, 13), 10);

      // For this window calculation, we don't assess the full current state
      // Instead, we just check if there's any non-null data at this hour
      const hasData =
        (forecast.hourly.pm2_5[i] !== null) ||
        (forecast.hourly.pm10[i] !== null) ||
        (forecast.hourly.nitrogen_dioxide[i] !== null) ||
        (forecast.hourly.ozone[i] !== null) ||
        (opts.includeUv && localHour >= opts.uvHours[0] && localHour < opts.uvHours[1] && forecast.hourly.uv_index[i] !== null);

      if (hasData) {
        hasNonNull = true;
      }

      // For window assessment, we calculate the worst in a simplified way
      // by looking at individual hour assessments
      const reading = {
        time: timeStr,
        interval: 3600,
        pm2_5: forecast.hourly.pm2_5[i],
        pm10: forecast.hourly.pm10[i],
        nitrogen_dioxide: forecast.hourly.nitrogen_dioxide[i],
        ozone: forecast.hourly.ozone[i],
        uv_index: opts.includeUv && localHour >= opts.uvHours[0] && localHour < opts.uvHours[1]
          ? forecast.hourly.uv_index[i]
          : null,
        european_aqi: null,
      };

      // Assess this hour's hazards
      const assessment = assess(reading, forecast.hourly, i);
      const w = assessment.worst;

      if (w && (w.latest !== null || w.ratio !== null)) {
        // Update worst band and max ratio
        if (w.band !== null && (worstBand === null || (w.band as number) > (worstBand as number))) {
          worstBand = w.band;
          worstHazard = w.pollutant;
        }
        if (w.ratio !== null && w.ratio > maxRatio) {
          maxRatio = w.ratio;
        }
      }
    }

    // A valid window must have at least one non-null hazard value
    if (!hasNonNull) continue;

    if (worstHazard === null) continue;

    windows.push({
      startIndex,
      hours,
      worstBand: worstBand || 0,
      maxRatio,
      worstHazard,
    });
  }

  // Sort by score: (worst band, max ratio, start index)
  windows.sort((a, b) => {
    if (a.worstBand !== b.worstBand) {
      return (a.worstBand ?? 0) - (b.worstBand ?? 0);
    }
    if (a.maxRatio !== b.maxRatio) {
      return a.maxRatio - b.maxRatio;
    }
    return a.startIndex - b.startIndex;
  });

  return windows;
}

/**
 * Generate an iCalendar (.ics) string for a quiet window
 *
 * @param window The quiet window
 * @param forecast The forecast (for time data)
 * @param place Place name for the event summary
 * @returns iCalendar format string
 */
export function windowIcs(
  window: Window,
  forecast: Forecast,
  place: string
): string {
  const startTimeStr = forecast.hourly.time[window.startIndex]; // "2026-11-27T10:00"
  const endIndex = window.startIndex + window.hours - 1;
  const endTimeStr = forecast.hourly.time[endIndex]; // "2026-11-27T12:00"

  // Convert to iCalendar format YYYYMMDDTHHMMSS
  const formatToICS = (timeStr: string): string => {
    const [date, time] = timeStr.split('T');
    const dateNoHyphens = date.replace(/-/g, '');
    const [hour, minute] = time.split(':');
    return `${dateNoHyphens}T${hour}${minute}00`;
  };

  // Start time
  const icsStart = formatToICS(startTimeStr);
  
  // End time is the hour after the last hour in the window
  const endHourInt = parseInt(endTimeStr.slice(11, 13), 10) + 1;
  const endDate = endTimeStr.slice(0, 10);
  
  let icsEnd: string;
  if (endHourInt < 24) {
    icsEnd = `${endDate.replace(/-/g, '')}T${String(endHourInt).padStart(2, '0')}0000`;
  } else {
    // Handle day overflow
    const nextDay = new Date(endDate + 'T00:00:00Z');
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);
    const nextDayStr = nextDay.toISOString().split('T')[0];
    icsEnd = `${nextDayStr.replace(/-/g, '')}T000000`;
  }

  const uid = `unseen-window-${window.startIndex}-${Date.now()}@example.com`;
  const dtstamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  // Build iCalendar (DTSTART/DTEND in floating time, local to the place)
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//UNSEEN//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtstamp}`,
    `DTSTART:${icsStart}`,
    `DTEND:${icsEnd}`,
    `SUMMARY:Quiet air window — ${place}`,
    'DESCRIPTION:Best time for outdoor activity from UNSEEN air quality forecast',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  return ics;
}
