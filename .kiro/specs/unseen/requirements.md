# Requirements Document — UNSEEN

## Introduction
UNSEEN is a static web app. It reads live air-quality and UV forecasts for a place and presents them through four ghost-hunting instruments: a hazard meter, a clicker, a spirit box and a field log. The spirit box finds the cleanest window for outdoor time. All thresholds and API fields come from `.kiro/steering/data-contracts.md`.

Glossary: *ratio* = value ÷ WHO reference level. *Band* = 0–4 per data-contracts §5. *Quiet window* = the contiguous block of hours with the lowest worst-hazard band and ratio.

## Requirements

### Requirement 1 — Place
**User Story:** As a user, I want to use my location or search for a city, so that the readings are for where I am going.

#### Acceptance Criteria
1. WHEN the user taps "Use my location" and permission is granted THEN the system SHALL query the Air Quality API with the coordinates rounded to 2 decimals.
2. IF permission is denied or unavailable THEN the system SHALL show the city search and SHALL NOT retry silently.
3. WHEN the user types at least 2 characters in the city search THEN the system SHALL query the Geocoding API (debounced 300 ms) and list up to 5 results as "name, admin1, country".
4. THE system SHALL show the chosen place name and the API grid coordinates returned in the response.

### Requirement 2 — Readings
**User Story:** As a user, I want current readings as multiples of the WHO guideline, so that I understand how strong each invisible hazard is.

#### Acceptance Criteria
1. WHEN a response arrives THEN the system SHALL compute headline ratios from trailing means with matching averaging periods (24-hour for PM2.5, PM10 and NO2; 8-hour for O3) as data-contracts §3 defines, and the UV category for UV. It SHALL fall back to the latest hour, labelled as such, when fewer than 75% of the hours in the window have values.
2. THE system SHALL present each headline as "past 24-hour average ×N.N the WHO 24-hour guideline" (or "past 8-hour average … 8-hour guideline" for ozone), with the mean, the latest hourly value and the unit.
3. IF a value is `null` THEN the system SHALL show "no reading" for that hazard and exclude it from the worst-hazard choice.
4. THE system SHALL name the worst hazard: the highest band, then the highest ratio, with UV compared by band only. Example: "The Soot Wraith is strongest: PM2.5 ×2.7".
5. THE system SHALL show the data time from `current.time` with the place's timezone, and SHALL show "forecast model data for an 11 km grid cell in Europe or a 45 km cell elsewhere (CAMS), not a street sensor".
6. THE system SHALL cache responses for 30 minutes per rounded location and SHALL NOT call the API more often.

### Requirement 2b — One instrument
**User Story:** As a user, I want one handheld instrument, not five pages, so that the kit feels like a single device.
#### Acceptance Criteria
1. THE system SHALL present one faceplate with a mode dial (METER · LISTEN · SWEEP · LOG · BESTIARY). The dial is keyboard operable (arrow keys) and its state is in the URL hash.
2. THE faceplate SHALL follow `.kiro/steering/instrument.md`.

### Requirement 3 — Hazard meter (EMF-style)
**User Story:** As a user, I want a meter that lights up like a ghost detector, so that I can read five hazards at a glance.

#### Acceptance Criteria
1. THE meter SHALL show five labelled LED columns (PM2.5, PM10, NO2, O3, UV). Each lights `band + 1` segments out of 5, with a distinct shape per band as well as colour.
2. THE meter needle SHALL point to the worst band and SHALL settle with a damped motion (static under reduced motion).
3. WHEN the user taps or focuses an LED column THEN the system SHALL open that ghost's card: name, ratio, raw value, guideline level and averaging time, and the source link.

### Requirement 4 — Clicker (Geiger-style)
**User Story:** As a user, I want to hear the fine-particle level, so that the air becomes something I sense, not just read.

#### Acceptance Criteria
1. WHILE the user holds "Listen" (pointer or Space) THE system SHALL play synthesized clicks as a Poisson process at `clickRate(band)` for the current PM2.5 band.
2. THE system SHALL create audio only after a user gesture and SHALL stop all sound within 100 ms of release.
3. WHERE vibration is supported and reduced motion is off THE system SHALL pulse vibration with the clicks, at most 4 pulses per second.
4. THE clicker SHALL show the rate in clicks per second and the band in text while it plays.

### Requirement 5 — Spirit box (forecast sweep and quiet window)
**User Story:** As a parent or runner, I want the spirit box to sweep the next two days and stop on the quietest hours, so that I know when to go out.

#### Acceptance Criteria
1. THE user SHALL choose a duration of 30, 60, 120 or 180 minutes, the **awake hours** a window may use (default 07:00–21:00 local, adjustable), and whether UV counts (default on between 06:00 and 18:00 local).
2. WHEN the user starts a sweep THEN the system SHALL animate a dial through the hourly forecast with radio-static noise whose loudness follows each hour's worst band (silent if sound is off), and SHALL then lock onto the quiet window.
3. THE system SHALL compute the quiet window with `quietWindow()` over the 48 hours starting at `nowIndex`. Among windows that start at or after the current hour, fit the duration, and lie entirely inside awake hours, it SHALL minimise the worst band over the window, then the maximum ratio, then the start time.
4. WHEN locked THEN the system SHALL say, for example, "The spirits are quiet 14:00–16:00 tomorrow: worst is O3 ×0.6", list the three next-best windows, offer an `.ics` download of the chosen window, and (only after a user gesture, and only if sound is on) speak the sentence through the static with `speechSynthesis`, like a voice coming through the spirit box.
6. WHEN the user tunes to a second place THEN the system SHALL sweep both places side by side (A/B), and SHALL name which place is quieter in each awake window.
5. IF every window has a missing value for all hazards THEN the system SHALL say "no forecast for this place" and not pick a window.

### Requirement 6 — Bestiary
**User Story:** As a curious user, I want to know what each ghost really is, so that I learn what the numbers mean.

#### Acceptance Criteria
1. THE bestiary SHALL list the five ghosts with the names and one-line natures in product.md, the WHO levels table and the UV categories.
2. THE bestiary SHALL show the two WHO facts from data-contracts §6 with the WHO link, and no other statistics.
3. THE bestiary SHALL state the honest limits: modelled grid data, hourly versus averaging periods, and "not medical advice".

### Requirement 7 — Field log
**User Story:** As a user, I want to keep encounters, so that I can see patterns in my own places.

#### Acceptance Criteria
1. WHEN the user taps "Log encounter" THEN the system SHALL store place, time, the five values, ratios and worst hazard in `localStorage`.
2. THE log SHALL list entries newest first and allow deleting one or all.
3. WHEN the user exports THEN the system SHALL download a CSV with a header row and one row per entry. Values SHALL round-trip through `parseLogCsv`.

### Requirement 8 — Fixtures and offline demo
**User Story:** As a developer or presenter, I want recorded real responses, so that tests and demos run without the network.

#### Acceptance Criteria
1. THE repository SHALL include an MCP stdio server `tools/fixture-mcp/server.mjs` exposing `record_fixture(name, latitude, longitude)` and `list_fixtures()`. `record_fixture` fetches both the current and hourly variables exactly as in data-contracts §1, and saves the raw JSON plus `{recordedAt, url}` to `site/fixtures/<name>.json`.
2. WHEN the URL has `?fixture=<name>` THEN the system SHALL load that file instead of calling the API, and SHALL show a "recorded <date>" badge.
3. THE test suite SHALL parse every fixture in `site/fixtures/` with `parse.ts` without error.

### Requirement 9 — Accessibility, motion, privacy
**User Story:** As any user, I want the kit to be usable without sound, motion or sight of colour, so that the data always reaches me.

#### Acceptance Criteria
1. THE system SHALL announce each new reading summary in an `aria-live="polite"` region.
2. WHEN `prefers-reduced-motion: reduce` is set THEN the system SHALL disable needle swing, dial animation and vibration.
3. THE system SHALL make every instrument operable by keyboard, with visible focus.
4. THE system SHALL pass WCAG 2.2 AA text contrast.
5. THE system SHALL store location only in `sessionStorage` (cache key) and the field log, and SHALL send it nowhere except the Open-Meteo hosts.
