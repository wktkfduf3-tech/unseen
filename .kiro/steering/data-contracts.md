---
inclusion: always
---

# Data contracts — the only facts the code may use

This file prevents invented API fields and invented thresholds. If something is not listed here, the code must not depend on it. To add a field, first record a real response with the `fixtures` MCP tool and add it here.

## 1. Open-Meteo Air Quality API
`GET https://air-quality-api.open-meteo.com/v1/air-quality`

Query parameters we use (exact names):
- `latitude`, `longitude` (decimal degrees)
- `current=pm2_5,pm10,nitrogen_dioxide,ozone,uv_index,european_aqi`
- `hourly=pm2_5,pm10,nitrogen_dioxide,ozone,uv_index`
- `past_days=1` (the 24 hours before today, for trailing averages)
- `forecast_days=3` (so that 48 hours from *now* always fit, even late in the day)
- `timezone=auto`

Response fields we read (exact names). All numeric values may be `null`:
- `latitude`, `longitude`, `timezone`, `utc_offset_seconds`
- `current.time` (ISO local time, no offset, e.g. `"2026-11-28T16:00"`), `current.interval` (seconds)
- `current.pm2_5`, `current.pm10`, `current.nitrogen_dioxide`, `current.ozone` (all µg/m³), `current.uv_index` (unitless), `current.european_aqi` (EAQI, shown only as a secondary label)
- `hourly.time[]` (96 ISO local times: yesterday + 3 forecast days) and `hourly.<same five variables>[]`, aligned by index. `nowIndex` = the index of `current.time` truncated to the hour.
- `current_units`, `hourly_units`: we display units from here, but we compute in µg/m³ as listed.

Response fields in the envelope (may be ignored by code):
- `generationtime_ms` (generation time in milliseconds)
- `timezone_abbreviation` (e.g., "KST")
- `elevation` (location elevation in meters)

CORS: the API responds with `access-control-allow-origin: *`, so we call it straight from the browser.
Attribution (shown in the footer and the about panel): "Air quality: Open-Meteo.com (CC BY 4.0), based on Copernicus Atmosphere Monitoring Service (CAMS) forecasts."
Use: free for non-commercial use. Cache responses for 30 minutes per rounded location (2 decimals) in `sessionStorage`. Never poll faster.

## 2. Open-Meteo Geocoding API
`GET https://geocoding-api.open-meteo.com/v1/search?name=<text>&count=5&language=en&format=json`

Fields we read: `results[].name`, `results[].latitude`, `results[].longitude`, `results[].country`, `results[].country_code`, `results[].admin1`, `results[].timezone`. A missing `results` means no match.

## 3. WHO 2021 Air Quality Guideline levels (µg/m³)
Source: WHO global air quality guidelines (2021). The table is also summarised in the WHO fact sheet "Ambient (outdoor) air pollution".

| Pollutant | Averaging time | AQG level |
|---|---|---|
| PM2.5 | 24-hour | 15 |
| PM2.5 | annual | 5 |
| PM10 | 24-hour | 45 |
| PM10 | annual | 15 |
| NO2 | 24-hour | 25 |
| NO2 | annual | 10 |
| O3 | 8-hour | 100 |
| O3 | peak season | 60 |

**Headline ratios use matching averaging periods.** PM2.5, PM10 and NO2: the mean of the 24 hourly values ending at `nowIndex`, compared with the 24-hour level (15, 45, 25). O3: the mean of the 8 hourly values ending at `nowIndex`, compared with the 8-hour level (100). A mean needs at least 75% non-null hours (18 of 24, 6 of 8). Otherwise the headline uses the latest hour and says "latest hour, not a 24-hour average". Label: "past 24-hour average = ×N.N the WHO 24-hour guideline".
**Sweep and quiet window use hourly values** with the same reference levels, labelled "hourly forecast, compared with the WHO level for reference".

## 4. UV index (WHO, Global Solar UV Index: A Practical Guide, 2002)
Categories: 0–2 low · 3–5 moderate · 6–7 high · 8–10 very high · 11+ extreme. Sun protection is recommended from 3. For the meter, UV uses the **category** directly, not a ratio. Its LED band is the category index from 0 (low) to 4 (extreme).

## 5. Bands (shared by meter, clicker and spirit box)
Ratio bands for particles and gases: `≤ 0.5` band 0 · `≤ 1` band 1 · `≤ 2` band 2 · `≤ 4` band 3 · `> 4` band 4. A `null` value gives band `null`, drawn as an unlit "no reading" LED with a text label.

## 6. Facts the UI may state (verbatim or near-verbatim, with the WHO link)
- "In 2019, 99% of the world's population was living in places where the WHO air quality guidelines levels were not met."
- "Ambient (outdoor) air pollution is estimated to have caused 4.2 million premature deaths worldwide in 2019."
No other statistics.
