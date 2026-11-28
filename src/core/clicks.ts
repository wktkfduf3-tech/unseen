/**
 * Click scheduling for the Geiger-style clicker
 * Poisson process based on PM2.5 band
 * Property P6: deterministic scheduling with seeded PRNG
 */

import type { Band } from './types';
import { exponential } from './rng';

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
export function clickRate(band: Band): number {
  if (band === null || band === undefined) return 0;
  const rates = [0.5, 2, 6, 15, 30];
  if (band < 0 || band > 4) {
    throw new Error(`Invalid band: ${band}`);
  }
  return rates[band];
}

/**
 * Schedule click events using a Poisson process
 * Returns click times distributed exponentially with the given rate
 *
 * @param rate Clicks per second (Poisson rate parameter)
 * @param seconds Duration to schedule clicks for
 * @param rng Seeded random number generator function
 * @returns Array of click times in seconds, all in [0, seconds), sorted
 */
export function scheduleClicks(
  rate: number,
  seconds: number,
  rng: () => number
): number[] {
  if (rate < 0) {
    throw new Error('rate must be non-negative');
  }
  if (rate === 0) {
    return [];
  }
  if (seconds <= 0) {
    throw new Error('seconds must be positive');
  }

  const clicks: number[] = [];
  let currentTime = 0;

  // Generate clicks using exponential inter-arrival times
  // Lambda is clicks per second, so inter-arrival time = -ln(rand()) / lambda
  const lambda = rate; // Poisson rate parameter
  while (true) {
    const interArrival = exponential(rng, lambda);
    currentTime += interArrival;
    if (currentTime >= seconds) {
      break;
    }
    clicks.push(currentTime);
  }

  return clicks;
}
