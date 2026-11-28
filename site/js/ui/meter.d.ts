/**
 * Hazard meter UI — EMF-style 5-LED indicator
 * Requirements: 3.1–3.3, 9.2
 */
import type { Assessment } from '../core/types';
/**
 * Initialize and render the meter UI
 */
export declare function initMeter(): void;
/**
 * Update meter display with new assessment
 */
export declare function updateMeter(assessment: Assessment): void;
