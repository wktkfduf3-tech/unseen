/**
 * Geolocation and geocoding search
 */
import type { GeocodingResult } from '../core/types';
/**
 * Get the user's current location via Geolocation API
 * Returns [latitude, longitude] or null if unavailable
 */
export declare function getCurrentLocation(): Promise<[number, number] | null>;
/**
 * Search for a place by name
 */
export declare function searchPlace(query: string): Promise<GeocodingResult[]>;
/**
 * Format a place for display
 */
export declare function formatPlace(place: GeocodingResult): string;
