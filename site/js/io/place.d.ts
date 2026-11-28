/**
 * Geolocation and geocoding search
 */
import type { GeocodingResult } from '../core/types';
export interface LocationData {
    latitude: number;
    longitude: number;
    place: string;
}
/**
 * Get the user's current location via Geolocation API
 * Returns location data or uses a default
 */
export declare function getCurrentLocation(): Promise<LocationData>;
/**
 * Search for a place by name
 */
export declare function searchPlaces(query: string): Promise<GeocodingResult[]>;
/**
 * Format a place for display
 */
export declare function formatPlace(place: GeocodingResult): string;
