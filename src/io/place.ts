/**
 * Geolocation and geocoding search
 */

import { searchPlaces } from './api';
import type { GeocodingResult } from '../core/types';

/**
 * Get the user's current location via Geolocation API
 * Returns [latitude, longitude] or null if unavailable
 */
export async function getCurrentLocation(): Promise<[number, number] | null> {
  if (!navigator.geolocation) {
    return null;
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        resolve([latitude, longitude]);
      },
      () => {
        // Permission denied or error
        resolve(null);
      },
      { timeout: 5000 }
    );
  });
}

/**
 * Search for a place by name
 */
export async function searchPlace(query: string): Promise<GeocodingResult[]> {
  return searchPlaces(query);
}

/**
 * Format a place for display
 */
export function formatPlace(place: GeocodingResult): string {
  const parts = [place.name];
  if (place.admin1) parts.push(place.admin1);
  parts.push(place.country);
  return parts.join(', ');
}
