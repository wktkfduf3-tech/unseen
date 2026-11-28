# Implementation Plan — UNSEEN

Sequence: contracts and pure core, then the fixture tool, then the instrument. Close each task with green tests, a ticked box and a commit `task N: <title>`. Hook runs are recorded by `scripts/kiro-hook.mjs` in `.kiro/hooks-fired.log`.

- [ ] 1. Scaffold
  - `package.json` with scripts `build` (`tsc -p .`), `test` (`vitest run`), `serve` (`npx --yes http-server site -c-1 -p 8080`) and `check` (contracts + budget). Add devDependencies typescript, vitest, fast-check and @modelcontextprotocol/sdk.
  - `tsconfig.json` (strict, ES2022 modules, outDir `site/js`) and `site/index.html` with the single faceplate shell (mode dial) and an aria-live region. Add `.github/workflows/pages.yml` for Pages from `site/`.
  - `scripts/kiro-hook.mjs <name> -- <command…>`: a cross-platform hook runner that runs the command, prints the tail of its output and appends one line (`time name exit ms`) to `.kiro/hooks-fired.log`. All hooks call it.
  - _Requirements: 9.x_

- [ ] 2. Contract scripts and types
  - `src/core/types.ts`, and `src/core/fields.ts`, the **only** file allowed to contain Open-Meteo field-name strings. It exports them as constants.
  - `scripts/check-contracts.mjs` checks two things. First, every constant in `fields.ts` appears in the data-contracts.md lists. Second, no other file under `src/` contains any of those raw field-name strings. Add `scripts/check-budget.mjs`.
  - _Requirements: 2.1, 8.3_

- [ ] 3. Bands and ratios — `src/core/bands.ts`
  - `REFERENCE`, `ratio`, `bandForRatio`, `uvCategory`, `assess`, `worst`. Properties P1, P2, P3.
  - _Requirements: 2.1–2.4_

- [ ] 4. Parse — `src/core/parse.ts`
  - Guards and `ContractError`. Property P7 using generated responses (fixtures come in task 6).
  - _Requirements: 2.3, 8.3_

- [ ] 5. URL builders and cache — `src/io/api.ts`, `src/io/place.ts`
  - `airUrl`, `geoUrl` (P9), `getForecast` with the 30-min `sessionStorage` cache, geolocation and geocoding.
  - _Requirements: 1.1–1.4, 2.6, 9.5_

- [x] 6. Build the fixture MCP server, register it, and record real fixtures
  - `tools/fixture-mcp/server.mjs` with `record_fixture` and `list_fixtures`. Enable its entry in `.kiro/settings/mcp.json` (`"disabled": false`). MCP servers load when a session starts, so stop after this sub-step. The next session continues from the recording step.
  - Add a second tool, `diff_contract({latitude, longitude})`. It fetches live and reports fields present in the response but missing from data-contracts.md, and the reverse.
  - **Never write fixture files by hand.** If the MCP tool is unavailable, stop and report it.
  - Then, in the next session, **use the `fixtures` MCP tool** to record at least four places: `seoul-<date>`, `delhi-<date>`, `london-<date>`, `los-angeles-<date>`. Add the integration test that parses every fixture.
  - _Requirements: 8.1, 8.3_

- [x] 7. Quiet window and averages — `src/core/window.ts`
  - `trailingMean`, `quietWindow` with awake hours and UV hours, `windowIcs`. Properties P4 (brute-force oracle), P5, P10.
  - _Requirements: 5.3–5.5_

- [ ] 8. Clicks and rng — `src/core/clicks.ts`, `src/core/rng.ts`
  - `clickRate`, `scheduleClicks`, mulberry32. Property P6.
  - _Requirements: 4.1_

- [ ] 9. Hazard meter UI — `src/ui/meter.ts`
  - Faceplate SVG, LED columns with band shapes, damped needle, ghost cards. Reduced-motion static.
  - _Requirements: 3.1–3.3, 9.2_

- [ ] 10. Clicker UI — `src/ui/clicker.ts`
  - Press-and-hold (pointer and Space), audio after gesture, look-ahead scheduling, vibration rules, live rate text.
  - _Requirements: 4.1–4.4_

- [ ] 11. Spirit box UI — `src/ui/spiritbox.ts`
  - Duration, awake-hours and UV options, the dial sweep with static, the lock tone, the quiet-window sentence with three alternatives, the `.ics` download, the spoken sentence through static (`speechSynthesis`, gesture plus sound on only), A/B tuning between two places, and the no-forecast message.
  - _Requirements: 5.1–5.5_

- [ ] 12. Bestiary and field log — `src/ui/bestiary.ts`, `src/ui/fieldlog.ts`, `src/core/log.ts`
  - Ghost list, WHO table, UV categories, the two WHO facts with link, and honest limits. Field log storage, delete and CSV export. Property P8.
  - _Requirements: 6.1–6.3, 7.1–7.3_

- [ ] 13. Fixture mode and demo
  - `?fixture=<name>` with the recorded badge. A landing state that explains the kit in one sentence, and the attribution footer.
  - _Requirements: 8.2, 2.5_

- [ ] 14. Skeptic pass, accessibility pass, README
  - Run the `skeptic` agent. Fix every UI string it flags.
  - Keyboard paths, focus styles, aria-live summaries, contrast. `README.md`: what it is, how to run and test, data sources and attribution, honest limits, how the fixture MCP server works, and the license.
  - _Requirements: 9.1–9.4_
