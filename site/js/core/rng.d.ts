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
export declare function mulberry32(seed: number): () => number;
/**
 * Generate an exponentially distributed random value
 * Models inter-arrival times for a Poisson process
 *
 * @param rng Random number generator function
 * @param lambda Rate parameter (mean = 1/lambda)
 * @returns Exponentially distributed random value
 */
export declare function exponential(rng: () => number, lambda: number): number;
