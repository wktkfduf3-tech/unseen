/**
 * Spirit box UI — forecast sweep and quiet window finder
 * Requirements: 5.1–5.5
 */
/**
 * Initialize the spirit box interface
 * Shows duration/awake-hours/UV options and a horizontal tuning dial
 */
export declare function initSpiritBox(): void;
/**
 * Start a sweep animation
 */
export declare function startSweep(forecast: any, nowIndex: number): void;
/**
 * Stop sweep and release audio
 */
export declare function stopSweep(): void;
