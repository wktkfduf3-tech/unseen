/**
 * API URL builders and fetch with sessionStorage cache
 * Properties P9: URL building, caching
 */

import { parseForecast, parseGeocodingResponse, findNowIndex } from '../core/parse';
import {
  PARAM_LATITUDE,
  PARAM_LONGITUDE,
  PARAM_TIMEZONE,
} from '../core/fields';
import type { Forecast, GeocodingResult } from '../core/types';

const AIR_QUALITY_API = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const GEOCODING_API = 'https://geocoding-api.open-meteo.com/v1/search';

/**
 * Cache duration: 30 minutes
 */
const CACHE_DURATION_MS = 30 * 60 * 1000;

/**
 * Build the air quality forecast URL
 */
export function airUrl(latitude: number, longitude: number): string {
  const params = new URLSearchParams();
  params.set(PARAM_LATITUDE, latitude.toFixed(2));
  params.set(PARAM_LONGITUDE, longitude.toFixed(2));
  params.set('current', 'pm2_5,pm10,nitrogen_dioxide,ozone,uv_index,european_aqi');
  params.set('hourly', 'pm2_5,pm10,nitrogen_dioxide,ozone,uv_index');
  params.set('past_days', '1');
  params.set('forecast_days', '3');
  params.set(PARAM_TIMEZONE, 'auto');

  return `${AIR_QUALITY_API}?${params.toString()}`;
}

/**
 * Build the geocoding search URL
 */
export function geoUrl(query: string): string {
  const params = new URLSearchParams();
  params.set('name', query);
  params.set('count', '5');
  params.set('language', 'en');
  params.set('format', 'json');

  return `${GEOCODING_API}?${params.toString()}`;
}

/**
 * Cache key for sessionStorage
 */
function cacheKey(latitude: number, longitude: number): string {
  // Round to 2 decimals as per data-contracts
  const lat = latitude.toFixed(2);
  const lon = longitude.toFixed(2);
  return `unseen:forecast:${lat}:${lon}`;
}

/**
 * Get cached forecast if available and not expired
 */
function getFromCache(latitude: number, longitude: number): Forecast | null {
  if (typeof sessionStorage === 'undefined') return null;

  const key = cacheKey(latitude, longitude);
  const cached = sessionStorage.getItem(key);
  if (!cached) return null;

  try {
    const { data, timestamp } = JSON.parse(cached);
    const age = Date.now() - timestamp;

    if (age < CACHE_DURATION_MS) {
      return data as Forecast;
    }

    // Expired, remove it
    sessionStorage.removeItem(key);
  } catch (err) {
    // Invalid cached data, remove it
    sessionStorage.removeItem(key);
  }

  return null;
}

/**
 * Cache the forecast in sessionStorage
 */
function saveToCache(latitude: number, longitude: number, forecast: Forecast): void {
  if (typeof sessionStorage === 'undefined') return;

  const key = cacheKey(latitude, longitude);
  const cached = {
    data: forecast,
    timestamp: Date.now(),
  };

  try {
    sessionStorage.setItem(key, JSON.stringify(cached));
  } catch (err) {
    // sessionStorage might be full or unavailable
    console.warn('Failed to cache forecast:', err);
  }
}

/**
 * Fetch and parse a forecast for the given location
 * Uses 30-min cache per rounded location (2 decimals)
 */
export async function getForecast(latitude: number, longitude: number): Promise<Forecast> {
  // Check cache first
  const cached = getFromCache(latitude, longitude);
  if (cached) {
    return cached;
  }

  // Fetch from API
  const url = airUrl(latitude, longitude);
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Air Quality API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  const forecast = parseForecast(data);

  // Calculate nowIndex based on current time
  const nowIndex = findNowIndex(forecast.hourly.time, forecast.current.time);

  // Cache for future requests
  saveToCache(latitude, longitude, forecast);

  return forecast;
}

/**
 * Search for places by name
 */
export async function searchPlaces(query: string): Promise<GeocodingResult[]> {
  if (!query.trim()) {
    return [];
  }

  const url = geoUrl(query);
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Geocoding API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  return parseGeocodingResponse(data);
}
