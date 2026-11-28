/**
 * Field log UI — encounter storage and CSV export
 * Requirements: 7.1–7.3
 */

/**
 * Initialize the field log view
 * Shows stored encounters, newest first
 */
export function initFieldLog(): void {
  // TODO: Implement field log UI
  // - Load entries from localStorage
  // - Display entries newest first
  // - Add "Log encounter" button (stores place, time, values, ratios, worst hazard)
  // - Delete single entry
  // - Delete all entries
  // - CSV export button
  console.log('Field log UI not yet implemented');
}

/**
 * Save a new encounter to the field log
 */
export function logEncounter(
  location: string,
  latitude: number,
  longitude: number,
  reading: any,
  ratios: any,
  worstHazard: string
): void {
  // TODO: Save to localStorage and update UI
  console.log('Log encounter not yet implemented');
}

/**
 * Export field log as CSV
 */
export function exportCsv(): void {
  // TODO: Use toCsv() from log.ts and trigger download
  console.log('Export CSV not yet implemented');
}
