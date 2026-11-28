/**
 * Field log entry handling and CSV export/import
 * Property P8: CSV round-trip fidelity
 */
/**
 * Field log entry — a recorded air quality encounter
 */
export interface LogEntry {
    timestamp: string;
    location: string;
    latitude: number;
    longitude: number;
    pm2_5: number | null;
    pm10: number | null;
    nitrogen_dioxide: number | null;
    ozone: number | null;
    uv_index: number | null;
    worstHazard: string;
    pm2_5_ratio: number | null;
    pm10_ratio: number | null;
    nitrogen_dioxide_ratio: number | null;
    ozone_ratio: number | null;
}
/**
 * Convert an array of log entries to RFC 4180 CSV format
 *
 * @param entries Array of log entries
 * @returns CSV string with header row and one row per entry
 */
export declare function toCsv(entries: LogEntry[]): string;
/**
 * Parse a CSV string back into log entries
 * Throws an error if the format is invalid
 *
 * @param csv CSV string
 * @returns Array of parsed log entries
 */
export declare function parseLogCsv(csv: string): LogEntry[];
