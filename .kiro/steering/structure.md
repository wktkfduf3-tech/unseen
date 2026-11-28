---
inclusion: always
---

# Structure steering

```
/src/core/bands.ts        WHO reference levels, ratio(), bandFor(), uvCategory()
/src/core/window.ts       quietWindow(hourly, durationHours, from) — best outdoor window
/src/core/clicks.ts       clickRate(band), scheduleClicks(rate, seconds, rng)
/src/core/rng.ts          seeded PRNG (mulberry32)
/src/core/parse.ts        response guards → typed Reading / Forecast
/src/core/log.ts          field-log entries, CSV export (pure)
/src/io/api.ts            URL builders + fetch with 30-min sessionStorage cache
/src/io/place.ts          geolocation + geocoding search
/src/io/store.ts          localStorage for the field log and settings
/src/ui/meter.ts          EMF-style 5-LED hazard meter + needle
/src/ui/clicker.ts        Geiger-style clicker (Web Audio + vibration)
/src/ui/spiritbox.ts      forecast sweep, static, quiet-window lock
/src/ui/bestiary.ts       the five ghosts, WHO levels, sources
/src/ui/fieldlog.ts       encounters list + export
/src/main.ts              boot, routing (#meter #clicker #spiritbox #log #bestiary)
/site/index.html, /site/styles.css, /site/fixtures/*.json
/tools/fixture-mcp/server.mjs   MCP stdio server: record_fixture, list_fixtures
/scripts/check-contracts.mjs, /scripts/check-budget.mjs
/test/**/*.test.ts
```
One commit per task, with the message `task N: <title>`.
