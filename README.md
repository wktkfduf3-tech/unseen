# UNSEEN — A Ghost-Hunting Kit for the Air You Cannot See

A tool that detects real ghosts: the air pollutants and UV radiation you cannot see. Using live atmospheric data, WHO air quality guidelines, and the instruments of paranormal investigation, UNSEEN shows you when the air is quiet enough to go outside.

## What it is

Open the instrument, sweep, and in ten seconds know three things: which invisible hazard is strongest (as a 24-hour average against the WHO guideline), and the best hour in the next 48 for the outdoor time you need, ready to drop into your calendar.

## How to run

```bash
npm install
npm run build
npm test
npm run serve
```

Then open `http://localhost:8080` in your browser.

### Fixture mode

Load recorded air quality data for testing:

```
http://localhost:8080/?fixture=london-2026-11-29
http://localhost:8080/?fixture=delhi-2026-11-29
http://localhost:8080/?fixture=seoul-2026-11-29
http://localhost:8080/?fixture=los-angeles-2026-11-29
```

## Data sources and attribution

- **Air quality**: Open-Meteo.com (CC BY 4.0), based on Copernicus Atmosphere Monitoring Service (CAMS) forecasts.
- **WHO 2021 Air Quality Guidelines**: WHO global air quality guidelines (2021).
- **UV index**: WHO Global Solar UV Index: A Practical Guide, 2002.

## Honest limits

- Values are modelled forecasts for a grid cell, not a sensor on your street.
- Hourly values are compared to guideline levels defined for longer averaging periods, as a reference only.
- We show each pollutant as a multiple of its WHO guideline level, so you can decide what matters for you.
- No medical advice: we report ratios to WHO guideline levels and let people decide.

## How the fixture MCP server works

The fixture server records live API responses as test fixtures. This allows:

1. Testing against real data without making repeated API calls
2. Verifying that responses match the data contract
3. Deterministic testing and demos

To record a new fixture:

```bash
# In Kiro CLI:
fixtures record_fixture {name: "place-yyyy-mm-dd", latitude: 51.5, longitude: -0.1}
```

Fixtures are stored in `site/fixtures/` and loaded by the browser in fixture mode.

## Stack

- **TypeScript** (strict) → ES modules
- **Web Audio**: Synthesis only, no audio files
- **Vitest** + **fast-check**: Property-based testing
- **MCP**: Fixture recording tool
- **Static deployment**: GitHub Pages via Actions

## License

This project is provided as-is for educational and research purposes. See LICENSE file for details.

## Why ghosts?

Air pollution is abstract. A number such as "AQI 87" does not tell a parent at the door what to do next. By using the instruments of ghost hunting — the LED meter, the clicker, the spirit box — we make the invisible visible and the data actionable. The scare serves the decision.

---

**Key facts:**

- In 2019, 99% of the world's population was living in places where the WHO air quality guidelines levels were not met.
- Ambient (outdoor) air pollution is estimated to have caused 4.2 million premature deaths worldwide in 2019.

Source: [WHO global air quality guidelines (2021)](https://www.who.int/publications/i/item/9789240016157)
