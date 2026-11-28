/**
 * Click scheduling for the Geiger-style clicker
 * Poisson process based on PM2.5 band
 * Property P6: deterministic scheduling with seeded PRNG
 */
import type { Band } from './types';
/**
 * Click rate (clicks per second) for each band
 * Band 0: 0.5 cps (quietest)
 * Band 1: 2 cps
 * Band 2: 6 cps
 * Band 3: 15 cps
 * Band 4: 30 cps (loudest)
 * null: 0 cps (no reading)
 *
 * @param band The PM2.5 band (0-4 or null)
 * @returns Click rate in clicks per second
 */
export declare function clickRate(band: Band): number;
/**
 * Schedule click events using a Poisson process
 * Returns click times distributed exponentially with the given rate
 *
 * @param rate Clicks per second (Poisson rate parameter)
 * @param seconds Duration to schedule clicks for
 * @param rng Seeded random number generator function
 * @returns Array of click times in seconds, all in [0, seconds), sorted
 */
export declare function scheduleClicks(rate: number, seconds: number, rng: () => number): number[];
