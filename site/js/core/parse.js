/**
 * Parsing and validation guards for API responses
 * Property P7: parsing validates against data-contracts
 */
import { LATITUDE, LONGITUDE, TIMEZONE, UTC_OFFSET_SECONDS, CURRENT, HOURLY, CURRENT_TIME, CURRENT_INTERVAL, CURRENT_PM2_5, CURRENT_PM10, CURRENT_NO2, CURRENT_OZONE, CURRENT_UV_INDEX, CURRENT_EUROPEAN_AQI, HOURLY_TIME, HOURLY_PM2_5, HOURLY_PM10, HOURLY_NO2, HOURLY_OZONE, HOURLY_UV_INDEX, CURRENT_UNITS, HOURLY_UNITS, GEO_RESULTS, GEO_NAME, GEO_LATITUDE, GEO_LONGITUDE, GEO_COUNTRY, GEO_COUNTRY_CODE, GEO_ADMIN1, GEO_TIMEZONE, } from './fields.js';
/**
 * Custom error for contract violations
 */
export class ContractError extends Error {
    constructor(message) {
        super(message);
        this.name = 'ContractError';
    }
}
/**
 * Validate that a value is a number or null
 */
function isNumberOrNull(v) {
    return v === null || typeof v === 'number';
}
/**
 * Validate that a value is a string
 */
function isString(v) {
    return typeof v === 'string';
}
/**
 * Parse and validate a Forecast response from Open-Meteo Air Quality API
 */
export function parseForecast(data) {
    if (!data || typeof data !== 'object') {
        throw new ContractError('Response is not an object');
    }
    const obj = data;
    // Top-level fields
    const latitude = obj[LATITUDE];
    const longitude = obj[LONGITUDE];
    const timezone = obj[TIMEZONE];
    const utc_offset_seconds = obj[UTC_OFFSET_SECONDS];
    if (typeof latitude !== 'number') {
        throw new ContractError(`${LATITUDE} must be a number, got ${typeof latitude}`);
    }
    if (typeof longitude !== 'number') {
        throw new ContractError(`${LONGITUDE} must be a number, got ${typeof longitude}`);
    }
    if (!isString(timezone)) {
        throw new ContractError(`${TIMEZONE} must be a string, got ${typeof timezone}`);
    }
    if (typeof utc_offset_seconds !== 'number') {
        throw new ContractError(`${UTC_OFFSET_SECONDS} must be a number, got ${typeof utc_offset_seconds}`);
    }
    // Current section
    const currentData = obj[CURRENT];
    if (!currentData || typeof currentData !== 'object') {
        throw new ContractError(`${CURRENT} must be an object`);
    }
    const current = currentData;
    const time = current[CURRENT_TIME];
    const interval = current[CURRENT_INTERVAL];
    const pm2_5 = current[CURRENT_PM2_5];
    const pm10 = current[CURRENT_PM10];
    const nitrogen_dioxide = current[CURRENT_NO2];
    const ozone = current[CURRENT_OZONE];
    const uv_index = current[CURRENT_UV_INDEX];
    const european_aqi = current[CURRENT_EUROPEAN_AQI];
    if (!isString(time)) {
        throw new ContractError(`current.${CURRENT_TIME} must be a string`);
    }
    if (typeof interval !== 'number') {
        throw new ContractError(`current.${CURRENT_INTERVAL} must be a number`);
    }
    if (!isNumberOrNull(pm2_5)) {
        throw new ContractError(`current.${CURRENT_PM2_5} must be number or null`);
    }
    if (!isNumberOrNull(pm10)) {
        throw new ContractError(`current.${CURRENT_PM10} must be number or null`);
    }
    if (!isNumberOrNull(nitrogen_dioxide)) {
        throw new ContractError(`current.${CURRENT_NO2} must be number or null`);
    }
    if (!isNumberOrNull(ozone)) {
        throw new ContractError(`current.${CURRENT_OZONE} must be number or null`);
    }
    if (!isNumberOrNull(uv_index)) {
        throw new ContractError(`current.${CURRENT_UV_INDEX} must be number or null`);
    }
    if (!isNumberOrNull(european_aqi)) {
        throw new ContractError(`current.${CURRENT_EUROPEAN_AQI} must be number or null`);
    }
    // Hourly section
    const hourlyData = obj[HOURLY];
    if (!hourlyData || typeof hourlyData !== 'object') {
        throw new ContractError(`${HOURLY} must be an object`);
    }
    const hourly = hourlyData;
    const hourlyTime = hourly[HOURLY_TIME];
    const hourlyPm2_5 = hourly[HOURLY_PM2_5];
    const hourlyPm10 = hourly[HOURLY_PM10];
    const hourlyNo2 = hourly[HOURLY_NO2];
    const hourlyOzone = hourly[HOURLY_OZONE];
    const hourlyUvIndex = hourly[HOURLY_UV_INDEX];
    if (!Array.isArray(hourlyTime) || !hourlyTime.every(isString)) {
        throw new ContractError(`hourly.${HOURLY_TIME} must be an array of strings`);
    }
    if (!Array.isArray(hourlyPm2_5) || !hourlyPm2_5.every(isNumberOrNull)) {
        throw new ContractError(`hourly.${HOURLY_PM2_5} must be an array of numbers or nulls`);
    }
    if (!Array.isArray(hourlyPm10) || !hourlyPm10.every(isNumberOrNull)) {
        throw new ContractError(`hourly.${HOURLY_PM10} must be an array of numbers or nulls`);
    }
    if (!Array.isArray(hourlyNo2) || !hourlyNo2.every(isNumberOrNull)) {
        throw new ContractError(`hourly.${HOURLY_NO2} must be an array of numbers or nulls`);
    }
    if (!Array.isArray(hourlyOzone) || !hourlyOzone.every(isNumberOrNull)) {
        throw new ContractError(`hourly.${HOURLY_OZONE} must be an array of numbers or nulls`);
    }
    if (!Array.isArray(hourlyUvIndex) || !hourlyUvIndex.every(isNumberOrNull)) {
        throw new ContractError(`hourly.${HOURLY_UV_INDEX} must be an array of numbers or nulls`);
    }
    // All arrays must be aligned (same length)
    const arrayLength = hourlyTime.length;
    if (hourlyPm2_5.length !== arrayLength ||
        hourlyPm10.length !== arrayLength ||
        hourlyNo2.length !== arrayLength ||
        hourlyOzone.length !== arrayLength ||
        hourlyUvIndex.length !== arrayLength) {
        throw new ContractError('All hourly arrays must have the same length');
    }
    // Units
    const currentUnits = obj[CURRENT_UNITS];
    const hourlyUnits = obj[HOURLY_UNITS];
    if (!currentUnits || typeof currentUnits !== 'object') {
        throw new ContractError(`${CURRENT_UNITS} must be an object`);
    }
    if (!hourlyUnits || typeof hourlyUnits !== 'object') {
        throw new ContractError(`${HOURLY_UNITS} must be an object`);
    }
    return {
        latitude,
        longitude,
        timezone,
        utc_offset_seconds,
        current: {
            time,
            interval,
            pm2_5: pm2_5,
            pm10: pm10,
            nitrogen_dioxide: nitrogen_dioxide,
            ozone: ozone,
            uv_index: uv_index,
            european_aqi: european_aqi,
        },
        hourly: {
            time: hourlyTime,
            pm2_5: hourlyPm2_5,
            pm10: hourlyPm10,
            nitrogen_dioxide: hourlyNo2,
            ozone: hourlyOzone,
            uv_index: hourlyUvIndex,
        },
        current_units: currentUnits,
        hourly_units: hourlyUnits,
    };
}
/**
 * Find the index of the current hour in the hourly array
 * The hourly.time array contains 96 ISO local times (yesterday + 3 days forecast)
 */
export function findNowIndex(hourlyTimes, currentTime) {
    // Current time is ISO local time, e.g., "2026-11-28T16:00"
    // Truncate to hour: "2026-11-28T16"
    const currentHour = currentTime.slice(0, 13);
    // Find the index of the matching hour
    for (let i = 0; i < hourlyTimes.length; i++) {
        if (hourlyTimes[i].slice(0, 13) === currentHour) {
            return i;
        }
    }
    // Fallback: return the closest index (should not happen with correct data)
    return Math.floor((hourlyTimes.length - 24) / 2);
}
/**
 * Parse and validate Geocoding API response
 */
export function parseGeocodingResponse(data) {
    if (!data || typeof data !== 'object') {
        throw new ContractError('Geocoding response is not an object');
    }
    const obj = data;
    const results = obj[GEO_RESULTS];
    if (!Array.isArray(results)) {
        // Missing results means no match
        return [];
    }
    const parsed = [];
    for (const item of results) {
        if (!item || typeof item !== 'object') {
            throw new ContractError('Geocoding result item is not an object');
        }
        const itemObj = item;
        const name = itemObj[GEO_NAME];
        const latitude = itemObj[GEO_LATITUDE];
        const longitude = itemObj[GEO_LONGITUDE];
        const country = itemObj[GEO_COUNTRY];
        const country_code = itemObj[GEO_COUNTRY_CODE];
        const admin1 = itemObj[GEO_ADMIN1];
        const timezone = itemObj[GEO_TIMEZONE];
        if (!isString(name)) {
            throw new ContractError(`Geocoding result ${GEO_NAME} must be a string`);
        }
        if (typeof latitude !== 'number') {
            throw new ContractError(`Geocoding result ${GEO_LATITUDE} must be a number`);
        }
        if (typeof longitude !== 'number') {
            throw new ContractError(`Geocoding result ${GEO_LONGITUDE} must be a number`);
        }
        if (!isString(country)) {
            throw new ContractError(`Geocoding result ${GEO_COUNTRY} must be a string`);
        }
        if (!isString(country_code)) {
            throw new ContractError(`Geocoding result ${GEO_COUNTRY_CODE} must be a string`);
        }
        if (!isString(timezone)) {
            throw new ContractError(`Geocoding result ${GEO_TIMEZONE} must be a string`);
        }
        parsed.push({
            name,
            latitude,
            longitude,
            country,
            country_code,
            admin1: admin1 && isString(admin1) ? admin1 : undefined,
            timezone,
        });
    }
    return parsed;
}
