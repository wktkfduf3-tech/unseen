/**
 * Core types for UNSEEN
 */
/** WHO reference levels for air quality pollutants */
export interface Reference {
    pm2_5_24h: number;
    pm2_5_annual: number;
    pm10_24h: number;
    pm10_annual: number;
    no2_24h: number;
    no2_annual: number;
    o3_8h: number;
    o3_peak: number;
}
/** Current air quality and UV reading */
export interface CurrentReading {
    time: string;
    interval: number;
    pm2_5: number | null;
    pm10: number | null;
    nitrogen_dioxide: number | null;
    ozone: number | null;
    uv_index: number | null;
    european_aqi: number | null;
}
/** Hourly forecast data */
export interface HourlyForecast {
    time: string[];
    pm2_5: (number | null)[];
    pm10: (number | null)[];
    nitrogen_dioxide: (number | null)[];
    ozone: (number | null)[];
    uv_index: (number | null)[];
}
/** Units for display */
export interface Units {
    time: string;
    current: Record<string, string>;
    hourly: Record<string, string>;
}
/** Full air quality forecast response */
export interface Forecast {
    latitude: number;
    longitude: number;
    timezone: string;
    utc_offset_seconds: number;
    current: CurrentReading;
    hourly: HourlyForecast;
    current_units: Units['current'];
    hourly_units: Units['hourly'];
}
/** Geocoding search result */
export interface GeocodingResult {
    name: string;
    latitude: number;
    longitude: number;
    country: string;
    country_code: string;
    admin1?: string;
    timezone: string;
}
/** Ratio band (0–4 or null for no reading) */
export type Band = 0 | 1 | 2 | 3 | 4 | null;
/** UV category band (0–4 or null for no reading) */
export type UVBand = 0 | 1 | 2 | 3 | 4 | null;
/** Assessed hazard with ratio and band */
export interface Hazard {
    pollutant: string;
    latest: number | null;
    ratio: number | null;
    band: Band | UVBand;
    avgType: 'latest' | '24h' | '8h';
}
/** Assessment result for all hazards */
export interface Assessment {
    hazards: Hazard[];
    worst: Hazard;
}
/** Quiet window (best outdoor time) */
export interface QuietWindow {
    startHour: number;
    durationHours: number;
    worstHazard: Hazard;
    startTime: string;
    endTime: string;
}
/** Field log entry */
export interface LogEntry {
    timestamp: string;
    location: string;
    latitude: number;
    longitude: number;
    pm2_5: number | null;
    pm2_5_ratio: number | null;
    pm10: number | null;
    pm10_ratio: number | null;
    nitrogen_dioxide: number | null;
    nitrogen_dioxide_ratio: number | null;
    ozone: number | null;
    ozone_ratio: number | null;
    uv_index: number | null;
    worstHazard: string;
}
