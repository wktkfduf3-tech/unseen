/**
 * Clicker UI — Geiger-style press-and-hold button
 * Requirements: 4.1–4.4
 */
import type { Band } from '../core/types';
/**
 * Initialize the clicker button and audio system
 */
export declare function initClicker(): void;
/**
 * Update clicker with current band
 */
export declare function updateClicker(band: Band | null): void;
/**
 * Stop all audio (for cleanup)
 */
export declare function stopClicker(): void;
