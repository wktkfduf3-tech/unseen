/**
 * Quiet window calculation — finding the best time for outdoor activity
 * Pure functions for computing trailing means and searching for quiet windows
 */
import type { Forecast, Band } from './types';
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
export declare function trailingMean(series: (number | null)[], endIndex: number, hours: number, minShare?: number): number | null;
/**
 * Quiet window result
 */
export interface Window {
    startIndex: number;
    hours: number;
    worstBand: Band;
    maxRatio: number;
    worstHazard: string;
}
/**
 * Options for quiet window search
 */
export interface QuietWindowOptions {
    awake: [number, number];
    uvHours: [number, number];
    horizon: number;
    includeUv: boolean;
}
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
export declare function quietWindow(forecast: Forecast, minutes: number, nowIndex: number, options?: Partial<QuietWindowOptions>): Window[];
/**
 * Generate an iCalendar (.ics) string for a quiet window
 *
 * @param window The quiet window
 * @param forecast The forecast (for time data)
 * @param place Place name for the event summary
 * @returns iCalendar format string
 */
export declare function windowIcs(window: Window, forecast: Forecast, place: string): string;
