/**
 * Seeded pseudo-random number generator (mulberry32)
 * Property P6: deterministic click scheduling
 */

/**
 * Mulberry32 — a simple, fast seeded PRNG
 * Returns a function that generates random values in [0, 1)
 *
 * @param seed Initial seed value (should be non-zero)
 * @returns Function that returns random values in [0, 1)
 */
export function mulberry32(seed: number): () => number {
  return function () {
    seed |= 0; // Ensure integer
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generate an exponentially distributed random value
 * Models inter-arrival times for a Poisson process
 *
 * @param rng Random number generator function
 * @param lambda Rate parameter (mean = 1/lambda)
 * @returns Exponentially distributed random value
 */
export function exponential(rng: () => number, lambda: number): number {
  if (lambda <= 0) {
    throw new Error('lambda must be positive');
  }
  return -Math.log(rng()) / lambda;
}
