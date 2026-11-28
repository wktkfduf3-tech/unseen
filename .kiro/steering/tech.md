---
inclusion: always
---

# Tech steering — hard rules

## Stack
- **TypeScript** (strict) compiled by `tsc` to ES modules in `site/js/`. No bundler and no framework. `site/` is a static folder that GitHub Pages serves through the Actions workflow `.github/workflows/pages.yml`, which runs `npm ci && npm run build` and uploads `site/`.
- Tests: **vitest** + **fast-check**. `npm test` runs `vitest run`.
- Runtime dependencies: none in the browser. `@modelcontextprotocol/sdk` is a devDependency used only by `tools/fixture-mcp/`.

## Boundaries
- `src/core/**` is pure: no DOM, no `fetch`, no timers, no `Math.random`. It holds bands, ratios, window search, click scheduling and parsing. Everything there is property-tested.
- `src/io/**` holds `fetch`, geolocation, storage and the cache. It talks to the network only through `src/io/api.ts`, which builds URLs exactly as `data-contracts.md` lists.
- `src/ui/**` holds DOM and Web Audio. It never computes a ratio itself.
- Randomness in sound (static, click jitter) must come from a seeded PRNG in `src/core/rng.ts`, so audio scheduling is testable.

## Contract enforcement
- `scripts/check-contracts.mjs` greps `src/**` for Open-Meteo field names and fails if a name is used that is not listed in `data-contracts.md`. It runs in the Stop hook.
- Parsing (`src/core/parse.ts`) validates responses with hand-written guards. Arrays must align with `hourly.time`, and `null` values are kept as `null`, never coerced to 0.

## Audio
- Web Audio only and synthesized: noise buffers, oscillators, envelopes. No audio files. The `AudioContext` is created on the first user gesture.
- The clicker is a Poisson process whose rate is `clickRate(band)` from `src/core/clicks.ts`: band 0 → 0.5/s, 1 → 2/s, 2 → 6/s, 3 → 15/s, 4 → 30/s, capped at 30/s.
- Vibration mirrors clicks at most 4/s and only while the user holds the button. It is never used at all under reduced motion.

## Quality bars
- First load ≤ 120 KB (`scripts/check-budget.mjs`). No web fonts.
- WCAG 2.2 AA contrast. Every control works by keyboard. `aria-live` announces each new reading.
- No request goes to any origin except the two Open-Meteo hosts above.
- Offline/demo: `?fixture=<name>` loads `site/fixtures/<name>.json` instead of calling the API. The fixture files are recorded with the MCP tool, never typed by hand.
