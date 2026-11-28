# Design Document — UNSEEN

## Overview
```
place.ts ──coords──▶ api.ts ──JSON──▶ parse.ts ──Reading/Forecast──▶ bands.ts ──bands, ratios──▶ meter / clicker / spiritbox / log
                         ▲                                              │
         fixtures (?fixture=)                                    window.ts (quiet window)
tools/fixture-mcp/server.mjs ── record_fixture ──▶ site/fixtures/*.json ──▶ tests + demo
```

## Types (`src/core/types.ts`)
```ts
type Hazard = "pm2_5" | "pm10" | "nitrogen_dioxide" | "ozone" | "uv_index";
type Band = 0 | 1 | 2 | 3 | 4;
interface Reading { time: string; values: Record<Hazard, number | null>; }
interface Forecast { timezone: string; utcOffsetSeconds: number; lat: number; lon: number;
                     current: Reading; hourly: Reading[]; /* aligned with hourly.time */ }
interface Assessed { hazard: Hazard; value: number | null; ratio: number | null; band: Band | null; }
interface Window { startIndex: number; hours: number; worstBand: Band; maxRatio: number; worstHazard: Hazard; }
```

## Core functions
- `bands.ts`
  - `REFERENCE = { pm2_5: 15, pm10: 45, nitrogen_dioxide: 25, ozone: 100 }` (µg/m³). Values come from data-contracts §3 and nowhere else.
  - `ratio(h, v)`: `v === null ? null : v / REFERENCE[h]`. UV has no ratio.
  - `bandForRatio(r)` follows data-contracts §5. `uvCategory(u)`: 0–2 → 0, 3–5 → 1, 6–7 → 2, 8–10 → 3, ≥ 11 → 4. The UV index is rounded half-up to an integer first.
  - `assess(reading, {includeUv}) → Assessed[]` and `worst(assessed) → Assessed | null`, ordered by band, then ratio (UV ratio counts as 0), then a fixed hazard order.
- `window.ts`
  - `trailingMean(series, endIndex, hours, minShare=0.75) → number | null` is the mean of non-null values in `(endIndex−hours, endIndex]`, or null below the share.
  - `quietWindow(forecast, minutes, nowIndex, {awake:[7,21], uvHours:[6,18], horizon:48}) → Window[]` returns all candidate windows sorted best-first. `hours = ceil(minutes/60)`. A window is valid if it starts in `[nowIndex, nowIndex+horizon−hours]`, every hour in it is inside the awake range (local hour h with awake[0] ≤ h and h+1 ≤ awake[1]), and every hour has at least one non-null assessed hazard. Window score = (max band over hours, max ratio over hours, startIndex). UV is included only for hours inside `uvHours`.
  - `windowIcs(window, place) → string` gives a single-event iCalendar for the chosen window (DTSTART/DTEND in local floating time, SUMMARY "Quiet air window — <place>").
- `clicks.ts`
  - `clickRate(band) → number` = `[0.5, 2, 6, 15, 30][band]`, or 0 for `null`.
  - `scheduleClicks(rate, seconds, rng) → number[]` gives event times from exponential inter-arrivals using the seeded rng, all inside `[0, seconds)`.
- `parse.ts`: `parseForecast(json) → Forecast` throws a `ContractError` naming the missing field. It keeps `null`s. `hourly` length must equal `hourly.time` length for every variable.
- `log.ts`: `toCsv(entries)` and `parseLogCsv(text)`, with RFC 4180 quoting.

## IO
- `api.ts`: `airUrl(lat, lon)` and `geoUrl(name)` build exactly the URLs in data-contracts. `getForecast(lat, lon)` reads the 30-min cache in `sessionStorage` under the key `aq:<lat2>,<lon2>`.
- `place.ts`: wraps `navigator.geolocation.getCurrentPosition` (8 s timeout, `maximumAge` 10 min) and the geocoding search.

## UI
- `meter.ts`: an SVG device faceplate (matte black, brass bezel) with 5 LED columns × 5 segments and band shapes (circle, square, triangle, diamond, cross). The needle uses a critically damped spring.
- `clicker.ts`: a "Listen" press-and-hold button. On press, one `AudioContext` and a click voice (8 ms noise burst through a band-pass at 3.2 kHz with a decaying envelope) are scheduled from `scheduleClicks` in 250 ms look-ahead chunks.
- `spiritbox.ts`: a horizontal tuning dial of the 48 hourly slots. While sweeping, a noise buffer feeds a band-pass whose frequency follows the dial, with gain = worst band / 4 × 0.3. It locks with a "station found" tone and highlights the window.
- `bestiary.ts`, `fieldlog.ts`: plain accessible HTML.
- Theme: dark field-kit look (charcoal, brass, phosphor green #7dff9b for "quiet", amber #ffb547 band 2, red #ff4d4d band 3–4). Shapes always duplicate colour.

## MCP fixture server (`tools/fixture-mcp/server.mjs`)
- Uses `@modelcontextprotocol/sdk` with the stdio transport. Tools:
  - `record_fixture({name, latitude, longitude})` builds the URL with the same parameter list as `api.ts`, imported from the compiled `site/js/io/api.js`. It fetches, writes `site/fixtures/<name>.json` as `{recordedAt, url, response}` and returns the path and byte size.
  - `list_fixtures()` returns the names, dates and sizes.
- Registered in `.kiro/settings/mcp.json` as server `fixtures`. Fixture names are kebab-case, place plus date, e.g. `seoul-2026-12-01`.

## Correctness properties
- **P1 Ratio.** For every non-null `v ≥ 0`, `ratio(h,v) = v / REFERENCE[h]`, and it is monotonic in `v`.
- **P2 Bands monotonic.** `bandForRatio` is non-decreasing. `bandForRatio(r) = 0` for `r ≤ 0.5`, and `4` for `r > 4`. `uvCategory` is non-decreasing.
- **P3 Nulls never become data.** For any reading containing nulls, the assessed band of a null hazard is `null`, and `worst` never returns a null-valued hazard while a non-null one exists.
- **P4 Quiet window optimality.** For any generated forecast and awake range, the first returned window has a score ≤ every other valid window (brute force over all starts). Every window starts at ≥ `nowIndex`, ends within 48 hours, and lies entirely inside awake hours, so 03:00 is never proposed with the default range.
- **P10 Trailing means.** `trailingMean` equals the arithmetic mean of the non-null values in the window, returns null below 75% coverage, and is invariant to values outside the window.
- **P5 Window stability.** Raising any single value outside the chosen window never changes the chosen window.
- **P6 Click schedule.** Times are sorted, inside `[0, seconds)`, deterministic for a seed, and the mean count over many seeds is within 15% of `rate × seconds` (statistical property with a fixed seed set).
- **P7 Parse.** Every recorded fixture parses. Removing any required field throws a `ContractError` naming it. Array misalignment throws.
- **P8 CSV round-trip.** `parseLogCsv(toCsv(entries))` deep-equals `entries` for arbitrary entries (including commas, quotes and newlines in place names).
- **P9 URL contract.** `airUrl` contains exactly the parameter names listed in data-contracts §1, no more and no fewer.

## Testing
- vitest + fast-check for P1–P9. An integration test runs `parseForecast` on each fixture.
- The Stop hook runs `scripts/check-contracts.mjs` (field names used in `src/` ⊆ the contract list) and `scripts/check-budget.mjs`.
