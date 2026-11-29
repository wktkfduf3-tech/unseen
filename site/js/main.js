/**
 * UNSEEN main entry point
 * Routing, boot logic, and UI wiring
 */
import { initMeter, updateMeter } from './ui/meter.js';
import { initClicker, updateClicker, stopClicker } from './ui/clicker.js';
import { initSpiritBox, updateSpiritBox, stopSpiritBox } from './ui/spiritbox.js';
import { initBestiary } from './ui/bestiary.js';
import { initFieldLog, updateFieldLog, setCurrentContext } from './ui/fieldlog.js';
import { getForecast } from './io/api.js';
import { getCurrentLocation } from './io/place.js';
import { assess } from './core/bands.js';
/**
 * Map each Mode to its tab and panel IDs
 */
const modeElementMap = {
    METER: { tabId: 'meter-tab', panelId: 'meter-panel' },
    LISTEN: { tabId: 'clicker-tab', panelId: 'clicker-panel' },
    SWEEP: { tabId: 'spiritbox-tab', panelId: 'spiritbox-panel' },
    LOG: { tabId: 'log-tab', panelId: 'log-panel' },
    BESTIARY: { tabId: 'bestiary-tab', panelId: 'bestiary-panel' },
};
let appState = {
    currentMode: 'METER',
    forecast: null,
    nowIndex: 0,
    assessment: null,
    place: 'Unknown',
    lat: 0,
    lon: 0,
    isFixtureMode: false,
    fixtureName: null,
    fixtures: [
        { name: 'seoul-2026-11-29', displayName: 'Seoul' },
        { name: 'delhi-2026-11-29', displayName: 'Delhi' },
        { name: 'london-2026-11-29', displayName: 'London' },
        { name: 'los-angeles-2026-11-29', displayName: 'Los Angeles' },
    ],
};
/**
 * Check if we're in fixture mode
 */
function getFixtureName() {
    const params = new URLSearchParams(window.location.search);
    return params.get('fixture');
}
/**
 * Load a fixture by name
 */
async function loadFixture(name) {
    try {
        const url = new URL(`fixtures/${name}.json`, document.baseURI);
        const response = await fetch(url.href);
        if (!response.ok)
            return null;
        const data = await response.json();
        const forecast = data.response || data;
        // Extract place name from fixture name
        const placeMatch = name.match(/^([a-z-]+)-\d{4}-\d{2}-\d{2}/);
        const place = placeMatch ? placeMatch[1].split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') : 'Unknown';
        return { forecast, place };
    }
    catch (e) {
        console.error('Failed to load fixture', e);
        return null;
    }
}
/**
 * Load and display forecast
 */
async function loadForecast() {
    try {
        const fixtureName = getFixtureName();
        if (fixtureName) {
            appState.isFixtureMode = true;
            appState.fixtureName = fixtureName;
            const result = await loadFixture(fixtureName);
            if (result) {
                appState.forecast = result.forecast;
                appState.place = result.place;
                appState.lat = result.forecast.latitude;
                appState.lon = result.forecast.longitude;
            }
            // Show fixture badge and place selector
            const badge = document.getElementById('fixture-badge');
            const placeSelector = document.getElementById('fixture-place-selector');
            if (badge) {
                const dateMatch = fixtureName.match(/\d{4}-\d{2}-\d{2}/);
                badge.textContent = `Recorded ${dateMatch ? dateMatch[0] : fixtureName}`;
                badge.style.display = 'inline-block';
            }
            if (placeSelector) {
                placeSelector.style.display = 'block';
                placeSelector.innerHTML = appState.fixtures.map(f => `<option value="${f.name}" ${f.name === fixtureName ? 'selected' : ''}>${f.displayName}</option>`).join('');
                placeSelector.addEventListener('change', (e) => {
                    const newFixture = e.target.value;
                    window.location.search = `?fixture=${newFixture}`;
                });
            }
        }
        else {
            // Get location and fetch forecast
            const location = await getCurrentLocation();
            appState.lat = location.latitude;
            appState.lon = location.longitude;
            appState.place = location.place;
            appState.forecast = await getForecast(location.latitude, location.longitude);
        }
        if (!appState.forecast) {
            showError('Could not fetch forecast');
            return;
        }
        // Calculate now index from current.time if present, else fall back to wall clock
        let nowIndex = 0;
        if (appState.forecast.current && appState.forecast.current.time) {
            // Find the index of the hour that contains current.time (last hourly time <= current.time)
            const currentTime = appState.forecast.current.time;
            nowIndex = appState.forecast.hourly.time.reduce((lastIdx, time, idx) => {
                if (time <= currentTime)
                    return idx;
                return lastIdx;
            }, 0);
        }
        else {
            // Fallback: use wall clock
            const now = new Date();
            const currentHour = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}T${String(now.getHours()).padStart(2, '0')}:00`;
            nowIndex = appState.forecast.hourly.time.findIndex(t => t >= currentHour);
            nowIndex = nowIndex >= 0 ? nowIndex : 0;
        }
        appState.nowIndex = nowIndex;
        // Calculate initial assessment
        updateAssessment();
        updateUI();
    }
    catch (e) {
        console.error('Error loading forecast', e);
        showError('Failed to load forecast');
    }
}
/**
 * Update the current assessment
 */
function updateAssessment() {
    if (!appState.forecast)
        return;
    const current = appState.forecast.current;
    const hourly = appState.forecast.hourly;
    // Create a simple assessment
    appState.assessment = assess(current, hourly, appState.nowIndex);
    // Update field log context with current state
    setCurrentContext(appState.place, appState.lat, appState.lon, appState.assessment);
}
/**
 * Update all UI components
 */
function updateUI() {
    if (!appState.forecast || !appState.assessment)
        return;
    switch (appState.currentMode) {
        case 'METER':
            updateMeter(appState.assessment);
            break;
        case 'LISTEN':
            updateClicker(appState.assessment.worst?.band ?? null);
            break;
        case 'SWEEP':
            updateSpiritBox(appState.forecast, appState.nowIndex);
            break;
    }
    updateFieldLog();
}
/**
 * Switch to a different mode
 */
function switchMode(mode) {
    appState.currentMode = mode;
    const { tabId, panelId } = modeElementMap[mode];
    // Update tab visibility
    const tabs = document.querySelectorAll('#mode-dial button');
    tabs.forEach(tab => {
        const isActive = tab.id === tabId;
        tab.setAttribute('aria-selected', String(isActive));
    });
    // Update panel visibility
    const panels = document.querySelectorAll('[role="tabpanel"]');
    panels.forEach(panel => {
        panel.setAttribute('hidden', '');
    });
    const activePanel = document.getElementById(panelId);
    if (activePanel) {
        activePanel.removeAttribute('hidden');
    }
    // Stop any active audio/animation
    stopClicker();
    stopSpiritBox();
    // Update UI for new mode
    updateUI();
}
/**
 * Show error message
 */
function showError(message) {
    const ariaLive = document.getElementById('aria-live');
    if (ariaLive) {
        ariaLive.textContent = `Error: ${message}`;
    }
    console.error(message);
}
/**
 * Initialize the application
 */
async function init() {
    // Initialize all UI components
    initMeter();
    initClicker();
    initSpiritBox();
    initFieldLog();
    initBestiary();
    // Setup mode dial
    const modeTabs = document.querySelectorAll('#mode-dial button');
    const modeMap = {
        'meter-tab': 'METER',
        'clicker-tab': 'LISTEN',
        'spiritbox-tab': 'SWEEP',
        'log-tab': 'LOG',
        'bestiary-tab': 'BESTIARY',
    };
    modeTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const mode = modeMap[tab.id];
            if (mode) {
                switchMode(mode);
                window.location.hash = `#${mode.toLowerCase()}`;
            }
        });
    });
    // Handle hash navigation
    window.addEventListener('hashchange', () => {
        const hash = window.location.hash.slice(1).toUpperCase();
        if (hash in Object.values(modeMap)) {
            const mode = Object.values(modeMap).find(m => m === hash);
            if (mode)
                switchMode(mode);
        }
    });
    // Load forecast
    await loadForecast();
    // Set initial mode from hash
    const hash = window.location.hash.slice(1).toUpperCase();
    if (hash && hash in Object.values(modeMap)) {
        const mode = Object.values(modeMap).find(m => m === hash);
        if (mode)
            switchMode(mode);
    }
    else {
        switchMode('METER');
    }
}
// Start the app when DOM is ready
if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    }
    else {
        init();
    }
}
export { modeElementMap };
