/**
 * WHO reference levels and ratio/band calculations
 * Property P1, P2, P3
 */
import type { Reference, CurrentReading, HourlyForecast, Assessment, UVBand, Band } from './types';
/**
 * WHO 2021 Air Quality Guideline levels (µg/m³)
 * and UV index categories
 */
export declare const REFERENCE: Reference;
/**
 * UV index categories (WHO, Global Solar UV Index: A Practical Guide, 2002)
 * Returns the category index (0-4) based on UV index value
 */
export declare function uvCategory(uvIndex: number | null): UVBand;
/**
 * Calculate the ratio of a pollutant value to its WHO guideline level
 * @param value - the current pollutant concentration (µg/m³) or UV index
 * @param reference - the WHO guideline level
 * @returns the ratio (value / reference), or null if value is null
 */
export declare function ratio(value: number | null, reference: number): number | null;
/**
 * Determine the band (0-4) for a given ratio
 * Band 0: ≤ 0.5 (quiet)
 * Band 1: ≤ 1 (stirring)
 * Band 2: ≤ 2 (restless)
 * Band 3: ≤ 4 (haunting)
 * Band 4: > 4 (screaming)
 */
export declare function bandForRatio(r: number | null): Band;
/**
 * Calculate the trailing mean over a window of hours
 * Returns null if fewer than 75% of values are non-null
 */
export declare function trailingMean(values: (number | null)[], endIndex: number, windowHours: number): number | null;
/**
 * Assess all hazards at the current moment
 * Returns the worst hazard and all hazards
 */
export declare function assess(current: CurrentReading, hourly: HourlyForecast, nowIndex: number): Assessment;
