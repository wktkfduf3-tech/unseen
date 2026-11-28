/**
 * API URL builders and fetch with sessionStorage cache
 * Properties P9: URL building, caching
 */
import type { Forecast, GeocodingResult } from '../core/types';
/**
 * Build the air quality forecast URL
 */
export declare function airUrl(latitude: number, longitude: number): string;
/**
 * Build the geocoding search URL
 */
export declare function geoUrl(query: string): string;
/**
 * Fetch and parse a forecast for the given location
 * Uses 30-min cache per rounded location (2 decimals)
 */
export declare function getForecast(latitude: number, longitude: number): Promise<Forecast>;
/**
 * Search for places by name
 */
export declare function searchPlaces(query: string): Promise<GeocodingResult[]>;
