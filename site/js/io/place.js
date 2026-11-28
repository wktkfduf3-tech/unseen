/**
 * Geolocation and geocoding search
 */
import { searchPlaces as apiSearchPlaces } from './api.js';
/**
 * Get the user's current location via Geolocation API
 * Returns location data or uses a default
 */
export async function getCurrentLocation() {
    if (!navigator.geolocation) {
        return {
            latitude: 51.5,
            longitude: -0.1,
            place: 'London',
        };
    }
    return new Promise((resolve) => {
        navigator.geolocation.getCurrentPosition((position) => {
            const { latitude, longitude } = position.coords;
            resolve({
                latitude,
                longitude,
                place: `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`,
            });
        }, () => {
            // Permission denied or error - use default
            resolve({
                latitude: 51.5,
                longitude: -0.1,
                place: 'London',
            });
        }, { timeout: 8000, maximumAge: 600000 });
    });
}
/**
 * Search for a place by name
 */
export async function searchPlaces(query) {
    return apiSearchPlaces(query);
}
/**
 * Format a place for display
 */
export function formatPlace(place) {
    const parts = [place.name];
    if (place.admin1)
        parts.push(place.admin1);
    parts.push(place.country);
    return parts.join(', ');
}
