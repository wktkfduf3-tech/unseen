/**
 * Spirit box UI — forecast sweep and quiet window finder
 * Requirements: 5.1–5.5
 */
import type { Forecast } from '../core/types';
/**
 * Start a sweep animation
 */
export declare function startSweep(forecast: Forecast, nowIndex: number): void;
/**
 * Initialize the spirit box interface
 */
export declare function initSpiritBox(): void;
/**
 * Update spirit box with forecast
 */
export declare function updateSpiritBox(forecast: Forecast, nowIndex: number): void;
/**
 * Stop sweep and release audio
 */
export declare function stopSpiritBox(): void;
