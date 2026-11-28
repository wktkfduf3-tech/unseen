---
inclusion: always
---

# UNSEEN — product steering

## One line
A ghost-hunting kit that only detects real ghosts: the air pollutants and UV you cannot see, read live and played back through the instruments of a paranormal investigator.

## Category: Frankenstein
We stitch together parts that were never meant to meet:
- the **props of ghost hunting**: an EMF-style LED meter, a Geiger-style clicker, a spirit box that sweeps through static, and a field log;
- **live atmospheric chemistry**: Open-Meteo air-quality and UV forecasts, built on Copernicus Atmosphere Monitoring Service data;
- **public health thresholds**: the WHO 2021 Air Quality Guidelines;
- **browser hardware**: Web Audio synthesis, speech synthesis (the spirit box "speaks" its answer through static), the Vibration API and Geolocation;
- **the calendar**: the quiet window is exported as an `.ics` event;
- **a tool Kiro built for itself**: a small MCP server that records live API responses as test fixtures and diffs live responses against the data contract.

Each part is ordinary on its own. Stitched together, the toy becomes a tool: you can *hear* the air, and the spirit box answers a real question, "when is it quiet enough to go outside?"

## Who it is for
- Parents deciding when to take children to the park.
- Runners and cyclists picking a time of day.
- People with asthma or other conditions who are told to "check the air" but find index numbers abstract.

## The problem
WHO: "In 2019, 99% of the world's population was living in places where the WHO air quality guidelines levels were not met," and ambient air pollution was estimated to have caused 4.2 million premature deaths worldwide in 2019. Air-quality numbers are published everywhere, but a number such as "AQI 87" does not tell a parent at the door what to do next.

## The promise
Open the instrument, sweep, and in ten seconds know three things: which invisible hazard is strongest (as a past-24-hour average against the WHO 24-hour guideline), and the best waking window in the next 48 hours for the outdoor time you need, ready to drop into your calendar.

## Pillars
1. **Real ghosts only.** Every reading comes from a cited source and a stated threshold. No fake EMF, no randomness presented as data. Randomness may only shape sound texture, never a value.
2. **Ratios, not indexes.** We show each pollutant as a multiple of its WHO guideline level, for example "PM2.5 is 2.7× the WHO 24-hour guideline". The guideline values and their averaging periods are always one tap away.
3. **Honest limits.** Values are modelled forecasts for a grid cell, not a sensor on your street. Hourly values are compared to guideline levels defined for longer averaging periods, as a reference only. The UI says so plainly.
4. **Useful answer first.** The spirit box's "quiet window" is the headline feature. The scare serves the decision.
5. **Accessible and calm.** Sound is opt-in. Every reading is in text. Reduced motion is honoured. Colour is never the only signal.
6. **Private.** Location is used only to query the API and is never stored remotely. The field log stays in `localStorage`.

## Non-goals
- No medical advice and no "safe" or "unsafe" verdicts. We report ratios to WHO guideline levels and let people decide.
- No custom sensor hardware and no microphone. Uncalibrated phone microphones cannot give honest noise levels, so noise is out of scope.
- No accounts and no backend.

## Ghost names (use exactly)
| Hazard | Ghost | One-line nature (paraphrasing WHO) |
|---|---|---|
| PM2.5 | The Soot Wraith | Fine particles from combustion and other sources; the pollutant with the strongest evidence of health harm. |
| PM10 | The Grit Phantom | Coarser particles such as dust and road wear. |
| NO2 | The Tailpipe Specter | A gas commonly released by fuel combustion in transport and industry. |
| O3 (ground level) | The Afternoon Banshee | Forms from other gases in sunlight; a main part of photochemical smog. |
| UV index | The Noon Ghoul | Solar ultraviolet; WHO advises sun protection from UV index 3. |
