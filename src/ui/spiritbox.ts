/**
 * Spirit box UI — forecast sweep and quiet window finder
 * Requirements: 5.1–5.5
 */

/**
 * Initialize the spirit box interface
 * Shows duration/awake-hours/UV options and a horizontal tuning dial
 */
export function initSpiritBox(): void {
  // TODO: Implement spirit box UI
  // - Duration selector (30, 60, 120, 180 minutes)
  // - Awake hours range picker (default 07:00–21:00)
  // - UV hours toggle (default on, 06:00–18:00)
  // - Horizontal tuning dial with 48 hourly slots
  // - Sweep animation with static noise
  // - Lock-on with station-found tone
  // - Quiet window sentence with 3 alternatives
  // - .ics download button
  // - speechSynthesis output (opt-in, gesture-gated)
  // - A/B comparison mode for two places
  console.log('Spirit box UI not yet implemented');
}

/**
 * Start a sweep animation
 */
export function startSweep(forecast: any, nowIndex: number): void {
  // TODO: Animate dial sweep, play static, find and lock quiet window
  console.log('Start sweep not yet implemented');
}

/**
 * Stop sweep and release audio
 */
export function stopSweep(): void {
  // TODO: Stop animation and all audio
  console.log('Stop sweep not yet implemented');
}
