/**
 * Hazard meter UI — EMF-style 5-LED indicator
 * Requirements: 3.1–3.3
 */
/**
 * Initialize and render the meter UI
 * Shows five LED columns (PM2.5, PM10, NO2, O3, UV)
 * with a damped needle pointing to the worst band
 */
export declare function initMeter(): void;
/**
 * Update meter display with new assessment
 */
export declare function updateMeter(worst: any, hazards: any[]): void;
