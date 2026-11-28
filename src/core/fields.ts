/**
 * Open-Meteo API field names
 * This is the ONLY file allowed to contain raw field-name strings from the APIs.
 */

// Air Quality API - current fields
export const CURRENT_TIME = 'time';
export const CURRENT_INTERVAL = 'interval';
export const CURRENT_PM2_5 = 'pm2_5';
export const CURRENT_PM10 = 'pm10';
export const CURRENT_NO2 = 'nitrogen_dioxide';
export const CURRENT_OZONE = 'ozone';
export const CURRENT_UV_INDEX = 'uv_index';
export const CURRENT_EUROPEAN_AQI = 'european_aqi';

// Air Quality API - hourly fields
export const HOURLY_TIME = 'time';
export const HOURLY_PM2_5 = 'pm2_5';
export const HOURLY_PM10 = 'pm10';
export const HOURLY_NO2 = 'nitrogen_dioxide';
export const HOURLY_OZONE = 'ozone';
export const HOURLY_UV_INDEX = 'uv_index';

// Response metadata
export const LATITUDE = 'latitude';
export const LONGITUDE = 'longitude';
export const TIMEZONE = 'timezone';
export const UTC_OFFSET_SECONDS = 'utc_offset_seconds';
export const CURRENT_UNITS = 'current_units';
export const HOURLY_UNITS = 'hourly_units';

// Top-level sections
export const CURRENT = 'current';
export const HOURLY = 'hourly';

// Geocoding API fields
export const GEO_RESULTS = 'results';
export const GEO_NAME = 'name';
export const GEO_LATITUDE = 'latitude';
export const GEO_LONGITUDE = 'longitude';
export const GEO_COUNTRY = 'country';
export const GEO_COUNTRY_CODE = 'country_code';
export const GEO_ADMIN1 = 'admin1';
export const GEO_TIMEZONE = 'timezone';

// Query parameter names (only contracted ones)
export const PARAM_LATITUDE = 'latitude';
export const PARAM_LONGITUDE = 'longitude';
export const PARAM_TIMEZONE = 'timezone';
