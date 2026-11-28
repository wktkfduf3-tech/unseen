# UNSEEN — A Ghost-Hunting Kit for Real Air

A static web application that detects the invisible hazards you cannot see: air pollutants and UV radiation. UNSEEN reads live forecasts from the Open-Meteo Copernicus Atmosphere Monitoring Service and presents them through the instruments of a paranormal investigator—a meter, a clicker, a spirit box, and a field log—so you can hear and feel the air, and find the quietest window for outdoor time.

## One Line

A ghost-hunting kit that only detects real ghosts: the air pollutants and UV you cannot see, read live and played back through the instruments of a paranormal investigator.

## Who It Is For

- **Parents** deciding when to take children to the park.
- **Runners and cyclists** picking a time of day.
- **People with asthma** or other conditions who are told to "check the air" but find index numbers abstract.

## The Problem

WHO: "In 2019, 99% of the world's population was living in places where the WHO air quality guidelines levels were not met," and ambient air pollution was estimated to have caused 4.2 million premature deaths worldwide in 2019. Air-quality numbers are published everywhere, but a number such as "AQI 87" does not tell a parent at the door what to do next.

## The Promise

Open the instrument, sweep, and in ten seconds know three things:
1. Which invisible hazard is strongest (as a past-24-hour average against the WHO 24-hour guideline)
2. The best waking window in the next 48 hours for outdoor time you need
3. Ready to drop into your calendar as a `.ics` file

## Five Pillars

1. **Real ghosts only.** Every reading comes from a cited source and a stated threshold. No fake EMF, no randomness presented as data.
2. **Ratios, not indexes.** We show each pollutant as a multiple of its WHO guideline level, e.g. "PM2.5 is 2.7× the WHO 24-hour guideline".
3. **Honest limits.** Values are modelled forecasts for a 11 km grid cell in Europe (45 km elsewhere), not a street sensor.
4. **Useful answer first.** The spirit box's quiet window is the headline feature. The scare serves the decision.
5. **Accessible and calm.** Sound is opt-in. Every reading is in text. Reduced motion is honoured. Colour is never the only signal.

## Architecture

```
place.ts ──coords──▶ api.ts ──JSON──▶ parse.ts ──Reading/Forecast──▶ bands.ts ──bands, ratios──▶ meter / clicker / spiritbox / log
                         ▲                                              │
         fixtures (?fixture=)                                    window.ts (quiet window)
tools/fixture-mcp/server.mjs ── record_fixture ──▶ site/fixtures/*.json ──▶ tests + demo
```

### Core Modules (Pure Functions, No IO)

- **`src/core/types.ts`**: Type definitions
- **`src/core/fields.ts`**: Open-Meteo field-name constants (single source of truth)
- **`src/core/bands.ts`**: WHO reference levels, ratio/band calculations
- **`src/core/parse.ts`**: Response validation guards with ContractError
- **`src/core/window.ts`**: Quiet window search and trailing means
- **`src/core/clicks.ts`**: Poisson process click scheduling for the clicker
- **`src/core/rng.ts`**: Seeded PRNG (mulberry32) for deterministic audio
- **`src/core/log.ts`**: Field log CSV export/import (RFC 4180 compliant)

### IO Modules (Fetch, Geolocation, Cache)

- **`src/io/api.ts`**: URL builders and 30-min sessionStorage cache
- **`src/io/place.ts`**: Geolocation and geocoding search

### UI Modules (DOM, Web Audio, Event Handlers)

- **`src/ui/meter.ts`**: EMF-style 5-LED meter with damped needle
- **`src/ui/clicker.ts`**: Press-and-hold Geiger clicker with Web Audio
- **`src/ui/spiritbox.ts`**: Forecast sweep, static noise, quiet-window lock-on
- **`src/ui/bestiary.ts`**: Ghost list, WHO table, UV categories, honest limits
- **`src/ui/fieldlog.ts`**: Encounter storage in localStorage, CSV export

### Pages

- **`site/index.html`**: Single faceplate with mode dial
- **`site/styles.css`**: Matte field-kit theme (charcoal, brass, phosphor green)

## Data Sources and Attribution

### Air Quality

Open-Meteo Air Quality API (free, non-commercial)
Based on Copernicus Atmosphere Monitoring Service (CAMS) forecasts
Attribution: "Air quality: Open-Meteo.com (CC BY 4.0), based on Copernicus Atmosphere Monitoring Service (CAMS) forecasts."

### WHO Guidelines

WHO 2021 Air Quality Guidelines (data-contracts §3)
- PM2.5: 15 µg/m³ (24-hour), 5 µg/m³ (annual)
- PM10: 45 µg/m³ (24-hour), 15 µg/m³ (annual)
- NO2: 25 µg/m³ (24-hour), 10 µg/m³ (annual)
- O3: 100 µg/m³ (8-hour), 60 µg/m³ (peak season)

### UV Index

WHO Global Solar UV Index: A Practical Guide (2002)

## Honest Limits

- **Grid cell data, not street sensor.** Values are modelled forecasts for an 11 km cell in Europe or 45 km cell elsewhere (CAMS), not measurements from a sensor on your street.
- **Hourly values vs. averaging periods.** Hourly readings are compared to guideline levels defined for longer periods (24-hour, 8-hour, annual) as a reference only.
- **No medical advice.** We report ratios to WHO guidelines. You decide what to do based on your own health and circumstances.
- **No "safe" or "unsafe" verdicts.** UNSEEN shows data, never a diagnosis.

## Running Locally

### Prerequisites

- Node.js 20+ (for ES modules)
- npm 10+

### Setup

```bash
npm ci
npm run build      # Compile TypeScript to site/js/
npm test          # Run vitest suite (91 tests)
npm run serve     # Serve site/ on http://localhost:8080 (-c-1 disables caching)
npm run check     # Run contract and budget checks
```

### Scripts

- **`npm run build`**: TypeScript strict compilation to `site/js/`
- **`npm test`**: vitest + fast-check property tests (91 tests, ~7s)
- **`npm run serve`**: HTTP server on port 8080
- **`npm run check`**: Contract field-name check + budget check (120 KB limit)

## Fixture Mode

For offline demo and testing:

```
http://localhost:8080/?fixture=seoul-2026-11-29
```

Fixtures are recorded with the MCP server:

```bash
node tools/fixture-mcp/server.mjs
```

Then in a Kiro session:

```
fixtures: record_fixture(latitude: 37.57, longitude: 126.98, name: "seoul-2026-11-29")
fixtures: list_fixtures()
```

Fixtures are stored in `site/fixtures/` and loaded instead of calling the API.

## Ghost Names

| Hazard | Ghost | Nature |
|---|---|---|
| PM2.5 | The Soot Wraith | Fine particles from combustion; strongest evidence of health harm. |
| PM10 | The Grit Phantom | Coarser particles such as dust and road wear. |
| NO2 | The Tailpipe Specter | A gas commonly released by fuel combustion in transport and industry. |
| O3 | The Afternoon Banshee | Forms from other gases in sunlight; a main part of photochemical smog. |
| UV | The Noon Ghoul | Solar ultraviolet; WHO advises sun protection from UV index 3. |

## Correctness Properties

Tested with vitest + fast-check:

- **P1 Ratio**: For every non-null value, `ratio = value / WHO_level`, monotonic in value.
- **P2 Bands**: Band function is non-decreasing; band 0 for ratio ≤ 0.5, band 4 for ratio > 4.
- **P3 Nulls**: Null values never become data; null hazard is excluded from "worst".
- **P4 Window optimality**: First returned quiet window has best score over all valid windows (brute-force verified).
- **P5 Window stability**: Raising a value outside the chosen window never changes the choice.
- **P6 Click schedule**: Poisson process times are sorted, inside duration, deterministic for a seed.
- **P7 Parse**: Every fixture parses; removing a required field throws `ContractError`.
- **P8 CSV round-trip**: `parseLogCsv(toCsv(entries))` preserves entries exactly (RFC 4180 compliant).
- **P9 URL contract**: `airUrl` contains exactly the parameter names from data-contracts §1.
- **P10 Trailing means**: Mean equals arithmetic mean of non-null window; null below 75% coverage.

## Tech Stack

- **TypeScript** (strict) → ES modules in `site/js/`
- **vitest** + **fast-check** for property-based testing
- **Web Audio API** for click and static sound
- **Web Vibration API** for haptic feedback
- **speechSynthesis** for spirit-box voice (opt-in, gesture-gated)
- **SVG** for meter graphics
- **localStorage** for field log and cache
- **sessionStorage** for 30-min API cache per location
- **iCalendar** (RFC 5545) for quiet-window export

### No Runtime Dependencies in the Browser

The browser bundle has zero npm dependencies. The MCP fixture server uses `@modelcontextprotocol/sdk` (devDependency only).

## Accessibility

- **WCAG 2.2 AA** contrast (all text legible on matte body)
- **Keyboard-operable**: arrow keys for dial, Space for hold button
- **Shapes + colour**: band is signalled by shape (circle, square, triangle, diamond, cross) and colour
- **aria-live**: each new reading is announced to screen readers
- **Reduced motion**: needle swing and dial animation disabled; vibration off
- **Text-only**: every reading is in text; no data conveyed by sound alone

## Privacy

- **No tracking.** Location is used only to query the API and is stored temporarily in `sessionStorage` as a cache key.
- **No backend.** All computation happens in the browser.
- **No accounts.** No sign-up, no sign-in, no personal data storage.
- **Field log stays local.** Encounters are stored in `localStorage` only. Never sent anywhere.

## License

TBD (to be chosen by the project).

## Development

### Hook System

The `.kiro/hooks/` directory contains post-save hooks:

- **`scripts/kiro-hook.mjs`**: Cross-platform hook runner
- **`scripts/check-contracts.mjs`** (Stop hook): Verifies no raw field names are used outside `fields.ts`
- **`scripts/check-budget.mjs`** (Stop hook): Ensures `site/js/` ≤ 120 KB

### Testing Strategy

- **Core modules** use deterministic vitest + fast-check properties
- **Fixtures** are real API responses recorded once and version-controlled
- **Parsing** is validated on every fixture with an integration test
- **No mocks**: all tests use real data or generated data

### Build Process

1. TypeScript compiles to ES modules in `site/js/`
2. GitHub Actions workflow (`.github/workflows/pages.yml`) runs `npm ci && npm run build` and deploys to Pages

## Future Work

- UI implementation (meter, clicker, spirit box, bestiary, field log)
- Polish and refinement
- Accessibility audit and fixes
- Performance optimization
- Internationalization

## Questions?

Refer to the design doc (`.kiro/specs/unseen/design.md`), requirements (`.kiro/specs/unseen/requirements.md`), and data contracts (`.kiro/steering/data-contracts.md`) for detailed specifications.

---

**UNSEEN**: the air made real. By listening and feeling the forecast, you know when it's safe to go out.
