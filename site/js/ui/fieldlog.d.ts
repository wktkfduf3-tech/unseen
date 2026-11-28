/**
 * Field log UI — encounter storage and CSV export
 * Requirements: 7.1–7.3, 12.1–12.3
 */
/**
 * Set the current location and assessment (called from main.ts)
 */
export declare function setCurrentContext(location: string, latitude: number, longitude: number, assessment: any): void;
/**
 * Initialize the field log view
 */
export declare function initFieldLog(): void;
/**
 * Save a new encounter to the field log
 */
export declare function logEncounter(location: string, latitude: number, longitude: number, pm2_5: number | null, pm2_5_ratio: number | null, pm10: number | null, pm10_ratio: number | null, nitrogen_dioxide: number | null, nitrogen_dioxide_ratio: number | null, ozone: number | null, ozone_ratio: number | null, uv_index: number | null, worstHazard: string): void;
/**
 * Log the current reading from assessment data
 */
export declare function logCurrentEncounter(location: string, latitude: number, longitude: number, assessment: any): void;
/**
 * Update field log display
 */
export declare function updateFieldLog(): void;
