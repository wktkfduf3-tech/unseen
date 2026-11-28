/**
 * Field log entry handling and CSV export/import
 * Property P8: CSV round-trip fidelity
 */

/**
 * Field log entry — a recorded air quality encounter
 */
export interface LogEntry {
  timestamp: string; // ISO 8601 datetime
  location: string; // Place name
  latitude: number; // Decimal degrees
  longitude: number; // Decimal degrees
  pm2_5: number | null; // µg/m³
  pm10: number | null; // µg/m³
  nitrogen_dioxide: number | null; // µg/m³
  ozone: number | null; // µg/m³
  uv_index: number | null; // unitless
  worstHazard: string; // Ghost name or pollutant name
  pm2_5_ratio: number | null;
  pm10_ratio: number | null;
  nitrogen_dioxide_ratio: number | null;
  ozone_ratio: number | null;
}

/**
 * Escape a CSV field according to RFC 4180
 * Fields containing comma, double-quote, or newline are quoted,
 * and double-quotes inside are escaped as double double-quotes
 */
function escapeCsvField(value: string | number | null): string {
  if (value === null || value === undefined) {
    return '';
  }

  const str = String(value);

  // Check if field needs quoting
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    // Escape quotes by doubling them
    const escaped = str.replace(/"/g, '""');
    return `"${escaped}"`;
  }

  return str;
}

/**
 * Convert an array of log entries to RFC 4180 CSV format
 *
 * @param entries Array of log entries
 * @returns CSV string with header row and one row per entry
 */
export function toCsv(entries: LogEntry[]): string {
  const headers = [
    'timestamp',
    'location',
    'latitude',
    'longitude',
    'pm2_5',
    'pm2_5_ratio',
    'pm10',
    'pm10_ratio',
    'nitrogen_dioxide',
    'nitrogen_dioxide_ratio',
    'ozone',
    'ozone_ratio',
    'uv_index',
    'worstHazard',
  ];

  const rows = entries.map(entry => [
    escapeCsvField(entry.timestamp),
    escapeCsvField(entry.location),
    escapeCsvField(entry.latitude),
    escapeCsvField(entry.longitude),
    escapeCsvField(entry.pm2_5),
    escapeCsvField(entry.pm2_5_ratio),
    escapeCsvField(entry.pm10),
    escapeCsvField(entry.pm10_ratio),
    escapeCsvField(entry.nitrogen_dioxide),
    escapeCsvField(entry.nitrogen_dioxide_ratio),
    escapeCsvField(entry.ozone),
    escapeCsvField(entry.ozone_ratio),
    escapeCsvField(entry.uv_index),
    escapeCsvField(entry.worstHazard),
  ]);

  const headerLine = headers.map(escapeCsvField).join(',');
  const dataLines = rows.map(row => row.join(','));

  return [headerLine, ...dataLines].join('\n');
}

/**
 * Parse a CSV field, handling RFC 4180 quoting
 */
function parseCsvField(field: string): string {
  if (!field.startsWith('"')) {
    return field;
  }

  // Remove surrounding quotes and unescape double-quotes
  const unquoted = field.slice(1, -1);
  return unquoted.replace(/""/g, '"');
}

/**
 * Parse a CSV string back into log entries
 * Throws an error if the format is invalid
 *
 * @param csv CSV string
 * @returns Array of parsed log entries
 */
export function parseLogCsv(csv: string): LogEntry[] {
  const lines = csv.split('\n').filter(line => line.trim() !== '');
  if (lines.length < 1) {
    throw new Error('CSV must have at least a header row');
  }

  // Parse header
  const headers = parseCSVLine(lines[0]);
  const expectedHeaders = [
    'timestamp',
    'location',
    'latitude',
    'longitude',
    'pm2_5',
    'pm2_5_ratio',
    'pm10',
    'pm10_ratio',
    'nitrogen_dioxide',
    'nitrogen_dioxide_ratio',
    'ozone',
    'ozone_ratio',
    'uv_index',
    'worstHazard',
  ];

  if (headers.length !== expectedHeaders.length) {
    throw new Error(`Expected ${expectedHeaders.length} headers, got ${headers.length}`);
  }

  for (let i = 0; i < headers.length; i++) {
    if (headers[i] !== expectedHeaders[i]) {
      throw new Error(`Column ${i}: expected '${expectedHeaders[i]}', got '${headers[i]}'`);
    }
  }

  // Parse data rows
  const entries: LogEntry[] = [];
  for (let i = 1; i < lines.length; i++) {
    const fields = parseCSVLine(lines[i]);
    if (fields.length !== headers.length) {
      throw new Error(`Row ${i}: expected ${headers.length} fields, got ${fields.length}`);
    }

    const entry: LogEntry = {
      timestamp: fields[0],
      location: fields[1],
      latitude: parseFloat(fields[2]),
      longitude: parseFloat(fields[3]),
      pm2_5: fields[4] === '' ? null : parseFloat(fields[4]),
      pm2_5_ratio: fields[5] === '' ? null : parseFloat(fields[5]),
      pm10: fields[6] === '' ? null : parseFloat(fields[6]),
      pm10_ratio: fields[7] === '' ? null : parseFloat(fields[7]),
      nitrogen_dioxide: fields[8] === '' ? null : parseFloat(fields[8]),
      nitrogen_dioxide_ratio: fields[9] === '' ? null : parseFloat(fields[9]),
      ozone: fields[10] === '' ? null : parseFloat(fields[10]),
      ozone_ratio: fields[11] === '' ? null : parseFloat(fields[11]),
      uv_index: fields[12] === '' ? null : parseFloat(fields[12]),
      worstHazard: fields[13],
    };

    if (isNaN(entry.latitude) || isNaN(entry.longitude)) {
      throw new Error(`Row ${i}: invalid latitude or longitude`);
    }

    entries.push(entry);
  }

  return entries;
}

/**
 * Parse a single CSV line, handling RFC 4180 quoting
 */
function parseCSVLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;
  let i = 0;

  while (i < line.length) {
    const char = line[i];

    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        // Double quote: escaped quote
        current += '"';
        i += 2;
      } else {
        // Toggle quote state
        inQuotes = !inQuotes;
        i++;
      }
    } else if (char === ',' && !inQuotes) {
      // End of field
      fields.push(current);
      current = '';
      i++;
    } else {
      current += char;
      i++;
    }
  }

  // Add final field
  fields.push(current);

  return fields;
}
