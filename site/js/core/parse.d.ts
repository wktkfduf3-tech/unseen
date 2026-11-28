/**
 * Parsing and validation guards for API responses
 * Property P7: parsing validates against data-contracts
 */
import type { Forecast, GeocodingResult } from './types';
/**
 * Custom error for contract violations
 */
export declare class ContractError extends Error {
    constructor(message: string);
}
/**
 * Parse and validate a Forecast response from Open-Meteo Air Quality API
 */
export declare function parseForecast(data: unknown): Forecast;
/**
 * Find the index of the current hour in the hourly array
 * The hourly.time array contains 96 ISO local times (yesterday + 3 days forecast)
 */
export declare function findNowIndex(hourlyTimes: string[], currentTime: string): number;
/**
 * Parse and validate Geocoding API response
 */
export declare function parseGeocodingResponse(data: unknown): GeocodingResult[];
