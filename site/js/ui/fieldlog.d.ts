/**
 * Field log UI — encounter storage and CSV export
 * Requirements: 7.1–7.3
 */
/**
 * Initialize the field log view
 * Shows stored encounters, newest first
 */
export declare function initFieldLog(): void;
/**
 * Save a new encounter to the field log
 */
export declare function logEncounter(location: string, latitude: number, longitude: number, reading: any, ratios: any, worstHazard: string): void;
/**
 * Export field log as CSV
 */
export declare function exportCsv(): void;
