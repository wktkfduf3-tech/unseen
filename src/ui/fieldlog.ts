/**
 * Field log UI — encounter storage and CSV export
 * Requirements: 7.1–7.3, 12.1–12.3
 */

import type { LogEntry } from '../core/log';
import { toCsv, parseLogCsv } from '../core/log';

const STORAGE_KEY = 'unseen-fieldlog-entries';

/**
 * Load entries from localStorage
 */
function loadEntries(): LogEntry[] {
  const json = localStorage.getItem(STORAGE_KEY);
  if (!json) return [];

  try {
    return JSON.parse(json) as LogEntry[];
  } catch (e) {
    return [];
  }
}

/**
 * Save entries to localStorage
 */
function saveEntries(entries: LogEntry[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

/**
 * Render the field log UI
 */
function renderLog(): void {
  const entriesContainer = document.getElementById('fieldlog-entries');
  if (!entriesContainer) return;

  const entries = loadEntries();

  if (entries.length === 0) {
    entriesContainer.innerHTML = '<p style="color: #999; font-size: 11px; text-align: center;">No encounters logged yet.</p>';
    return;
  }

  // Sort by timestamp, newest first
  entries.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  entriesContainer.innerHTML = `
    <div style="font-size: 9px; color: #999; padding: 8px 0; border-bottom: 1px solid #333; margin-bottom: 8px;">
      <p style="margin: 0;">Modelled forecasts for a grid cell, not a street sensor.</p>
    </div>
  ` + entries.map((entry, idx) => {
    const date = new Date(entry.timestamp);
    const timeStr = date.toLocaleString([], { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });

    return `
      <div class="fieldlog-entry">
        <div class="fieldlog-entry-header">
          <span class="fieldlog-entry-time">${timeStr}</span>
          <button class="fieldlog-entry-delete" data-index="${idx}" aria-label="Delete entry">Delete</button>
        </div>
        <div class="fieldlog-entry-data">
          <p style="margin: 2px 0;"><strong>${entry.location}</strong></p>
          <p style="margin: 2px 0; font-size: 10px;">PM2.5: ${entry.pm2_5 !== null ? entry.pm2_5.toFixed(1) : '—'} µg/m³ — past 24-hour average ×${entry.pm2_5_ratio !== null ? entry.pm2_5_ratio.toFixed(1) : '—'}</p>
          <p style="margin: 2px 0; font-size: 10px;">PM10: ${entry.pm10 !== null ? entry.pm10.toFixed(1) : '—'} µg/m³ — past 24-hour average ×${entry.pm10_ratio !== null ? entry.pm10_ratio.toFixed(1) : '—'}</p>
          <p style="margin: 2px 0; font-size: 10px;">NO₂: ${entry.nitrogen_dioxide !== null ? entry.nitrogen_dioxide.toFixed(1) : '—'} µg/m³ — past 24-hour average ×${entry.nitrogen_dioxide_ratio !== null ? entry.nitrogen_dioxide_ratio.toFixed(1) : '—'}</p>
          <p style="margin: 2px 0; font-size: 10px;">O₃: ${entry.ozone !== null ? entry.ozone.toFixed(1) : '—'} µg/m³ — past 8-hour average ×${entry.ozone_ratio !== null ? entry.ozone_ratio.toFixed(1) : '—'}</p>
          <p style="margin: 2px 0; font-size: 10px;">UV: ${entry.uv_index !== null ? entry.uv_index.toFixed(1) : '—'}</p>
          <p style="margin: 2px 0; font-size: 10px;">Worst: <strong>${entry.worstHazard}</strong></p>
        </div>
      </div>
    `;
  }).join('');

  // Add delete handlers
  document.querySelectorAll('.fieldlog-entry-delete').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const idx = parseInt((e.target as HTMLElement).getAttribute('data-index') || '0', 10);
      entries.splice(idx, 1);
      saveEntries(entries);
      renderLog();
    });
  });
}

/**
 * Initialize the field log view
 */
export function initFieldLog(): void {
  const panel = document.getElementById('log-panel');
  if (!panel) return;

  panel.innerHTML = `
    <div class="fieldlog-container">
      <div class="fieldlog-actions">
        <button id="log-encounter-btn" aria-label="Log current encounter">Log Encounter</button>
        <button id="export-csv-btn" aria-label="Export log as CSV">Export CSV</button>
        <button id="clear-log-btn" aria-label="Clear all entries">Clear All</button>
      </div>
      
      <div class="fieldlog-entries" id="fieldlog-entries"></div>
    </div>
  `;

  // Setup buttons
  const logBtn = document.getElementById('log-encounter-btn');
  const exportBtn = document.getElementById('export-csv-btn');
  const clearBtn = document.getElementById('clear-log-btn');

  if (logBtn) {
    logBtn.addEventListener('click', () => {
      logCurrentEncounter();
    });
  }

  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
      exportCsv();
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (confirm('Delete all entries? This cannot be undone.')) {
        saveEntries([]);
        renderLog();
      }
    });
  }

  renderLog();
}

/**
 * Save a new encounter to the field log
 */
export function logEncounter(
  location: string,
  latitude: number,
  longitude: number,
  pm2_5: number | null,
  pm2_5_ratio: number | null,
  pm10: number | null,
  pm10_ratio: number | null,
  nitrogen_dioxide: number | null,
  nitrogen_dioxide_ratio: number | null,
  ozone: number | null,
  ozone_ratio: number | null,
  uv_index: number | null,
  worstHazard: string
): void {
  const entries = loadEntries();
  const entry: LogEntry = {
    timestamp: new Date().toISOString(),
    location,
    latitude,
    longitude,
    pm2_5,
    pm2_5_ratio,
    pm10,
    pm10_ratio,
    nitrogen_dioxide,
    nitrogen_dioxide_ratio,
    ozone,
    ozone_ratio,
    uv_index,
    worstHazard,
  };

  entries.push(entry);
  saveEntries(entries);
  renderLog();

  // Announce to screen reader
  const ariaLive = document.getElementById('aria-live');
  if (ariaLive) {
    ariaLive.textContent = `Encounter logged at ${location}`;
  }
}

/**
 * Log the current reading
 */
function logCurrentEncounter(): void {
  // This will be called from main.ts with actual assessment data
  // For now, just show a message
  const ariaLive = document.getElementById('aria-live');
  if (ariaLive) {
    ariaLive.textContent = 'Encounter logged';
  }
}

/**
 * Export field log as CSV
 */
function exportCsv(): void {
  const entries = loadEntries();
  if (entries.length === 0) {
    alert('No entries to export');
    return;
  }

  const csv = toCsv(entries);
  const blob = new Blob([csv], { type: 'text/csv; charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);

  link.setAttribute('href', url);
  link.setAttribute('download', `unseen-fieldlog-${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Update field log display
 */
export function updateFieldLog(): void {
  renderLog();
}
