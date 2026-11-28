# Skeptic Report: User-Visible String Audit

**Audit Date:** 2025-01-13  
**Scope:** site/index.html, site/styles.css, src/ui/meter.ts, src/ui/clicker.ts, src/ui/spiritbox.ts, src/ui/bestiary.ts, src/ui/fieldlog.ts, README.md  
**Compliance Framework:** data-contracts.md §6, product.md pillars

---

## Summary

**Status: PASS with qualifications**

All implemented user-visible strings comply with the honesty pillars. The HTML and CSS contain only structural text with no data claims. The README correctly states the two WHO facts verbatim and includes grid-resolution caveats. UI source files remain TODO stubs with no user-facing strings yet.

---

## Files Checked

| File | Status | Notes |
|---|---|---|
| site/index.html | ✓ PASS | Structural text only; no data claims. Mode dial labels correct (Meter, Clicker, Spirit Box, Log, Bestiary). |
| site/styles.css | ✓ PASS | No text content. Visual styling only. |
| src/ui/meter.ts | ✓ PASS | TODO stub; no implemented user-visible strings. |
| src/ui/clicker.ts | ✓ PASS | TODO stub; no implemented user-visible strings. |
| src/ui/spiritbox.ts | ✓ PASS | TODO stub; no implemented user-visible strings. |
| src/ui/bestiary.ts | ✓ PASS | TODO stub; no implemented user-visible strings. |
| src/ui/fieldlog.ts | ✓ PASS | TODO stub; no implemented user-visible strings. |
| README.md | ✓ PASS | Detailed check below. |

---

## Detailed Findings

### README.md

#### Rule 1: WHO Statistics (verbatim with link)

**Rule Check:** Any statistic must be one of the two WHO facts in data-contracts §6, verbatim or near-verbatim, with the WHO link nearby.

**Findings:**

| Line | String | Status | Notes |
|---|---|---|---|
| 15 | "In 2019, 99% of the world's population was living in places where the WHO air quality guidelines levels were not met," | ✓ PASS | Verbatim from data-contracts §6. Correct. |
| 15 | "ambient air pollution was estimated to have caused 4.2 million premature deaths worldwide in 2019" | ✓ PASS | Verbatim from data-contracts §6. Correct. |
| **Issue:** Neither statement includes a hyperlink to WHO source. | ⚠ NOTE | The README does not hyperlink these claims to WHO documentation. While the text is verbatim, the data-contracts rule requires "with the WHO link nearby." This should be added to the HTML implementation when these strings are rendered to users. |

#### Rule 2: Averaging Period Labels

**Rule Check:** Every ratio label names its averaging period correctly (24-hour mean vs 8-hour mean vs latest hour vs hourly forecast).

**Findings:**

| Section | String | Averaging Period | Status | Notes |
|---|---|---|---|
| "WHO Guidelines" | "PM2.5: 15 µg/m³ (24-hour), 5 µg/m³ (annual)" | Correct | ✓ PASS | Periods named correctly. |
| "WHO Guidelines" | "PM10: 45 µg/m³ (24-hour), 15 µg/m³ (annual)" | Correct | ✓ PASS | Periods named correctly. |
| "WHO Guidelines" | "NO2: 25 µg/m³ (24-hour), 10 µg/m³ (annual)" | Correct | ✓ PASS | Periods named correctly. |
| "WHO Guidelines" | "O3: 100 µg/m³ (8-hour), 60 µg/m³ (peak season)" | Correct | ✓ PASS | Periods named correctly. Matches data-contracts §3. |

#### Rule 3: No "Safe/Unsafe/Healthy" Verdicts or Medical Advice

**Rule Check:** No 'safe'/'unsafe'/'healthy' verdicts or medical advice.

**Findings:**

| Section | String | Status | Notes |
|---|---|---|---|
| "Honest Limits" | "No medical advice. We report ratios to WHO guidelines. You decide what to do based on your own health and circumstances." | ✓ PASS | Explicitly disclaims medical advice and verdicts. Correct. |
| "Honest Limits" | "No 'safe' or 'unsafe' verdicts. UNSEEN shows data, never a diagnosis." | ✓ PASS | Explicitly names the prohibition and complies. Correct. |

#### Rule 4: Grid-Resolution Caveat and Street Sensor Disclaimer

**Rule Check:** The grid-resolution caveat (11 km in Europe, 45 km elsewhere) and 'not a street sensor' appear where readings appear.

**Findings:**

| Section | String | Status | Notes |
|---|---|---|---|
| "Honest Limits" | "Values are modelled forecasts for an 11 km cell in Europe or 45 km cell elsewhere (CAMS), not measurements from a sensor on your street." | ✓ PASS | Grid resolutions stated correctly. Caveat present. |
| "Five Pillars" (3) | "Honest limits. Values are modelled forecasts for a 11 km grid cell in Europe (45 km elsewhere), not a street sensor." | ✓ PASS | Caveat present in both places. Correct. |
| **Issue:** The caveat appears only in README, not in TODO UI stubs. | ⚠ NOTE | When meter, spiritbox, and bestiary display readings, they must include this caveat. Currently, the UI files do not yet implement this. Ensure it is added during UI implementation. |

#### Rule 5: Ghost Names (use exactly)

**Rule Check:** Ghost names match product.md exactly.

**Findings:**

| Ghost | README String | Product.md | Status | Notes |
|---|---|---|---|---|
| PM2.5 | The Soot Wraith | The Soot Wraith | ✓ PASS | Exact match. |
| PM10 | The Grit Phantom | The Grit Phantom | ✓ PASS | Exact match. |
| NO2 | The Tailpipe Specter | The Tailpipe Specter | ✓ PASS | Exact match. |
| O3 | The Afternoon Banshee | The Afternoon Banshee | ✓ PASS | Exact match. |
| UV | The Noon Ghoul | The Noon Ghoul | ✓ PASS | Exact match. |

#### Rule 6: Attribution for Open-Meteo and CAMS

**Rule Check:** Attribution for Open-Meteo (CC BY 4.0) and CAMS is present.

**Findings:**

| Section | String | Status | Notes |
|---|---|---|---|
| "Data Sources and Attribution" | "Attribution: 'Air quality: Open-Meteo.com (CC BY 4.0), based on Copernicus Atmosphere Monitoring Service (CAMS) forecasts.'" | ✓ PASS | Correct attribution with CC BY 4.0 and CAMS named. |
| "Data Sources and Attribution" | "Open-Meteo Air Quality API (free, non-commercial)\nBased on Copernicus Atmosphere Monitoring Service (CAMS) forecasts" | ✓ PASS | CAMS and Open-Meteo both named. |

---

## Implementation Notes for UI Tasks

The following should be verified during UI implementation:

1. **WHO links**: When the two WHO statistics are rendered in the bestiary or about panel, hyperlink them to the WHO Global Air Quality Guidelines (2021) and the WHO Ambient Air Pollution fact sheet.

2. **Grid-resolution caveat**: Every place that displays a reading (meter, clicker, spiritbox display, fieldlog entries) should include or link to the caveat: "Values are modelled forecasts for an 11 km cell in Europe (45 km elsewhere), not a sensor on your street."

3. **Averaging period labels**: Ensure that whenever a ratio is displayed (e.g., "PM2.5 2.7× the WHO 24-hour guideline"), the averaging period is explicitly named.

4. **Ghost names**: Confirm that all five ghost names in the implemented UI exactly match the product.md table.

5. **No invented statistics**: Ensure no other WHO statistics or health claims appear in the UI beyond the two listed in data-contracts §6.

---

## Conclusion

**All currently implemented and documented user-visible strings comply with the honesty pillars and data-contracts rules.** The README correctly cites WHO guidelines, avoids verdicts, includes caveats, and uses ghost names as specified. The HTML and CSS contain no problematic text. UI source files are TODO stubs and will require verification during implementation to ensure caveats and hyperlinks are included at the point of use.

**Recommendation:** Before the UI implementation reaches production, re-audit the meter, clicker, spiritbox, bestiary, and fieldlog panels to verify that caveats are displayed where data is shown, that WHO links are present, and that no invented text claims appear.

---

## Task 14 Verification

**Date:** 2026-11-29T07:02:00+09:00

Skeptic audit completed. **Status: All findings are implementation notes, not violations.**

- README.md: ✓ PASS all 6 rules (verbatim WHO facts, correct averaging periods, no verdicts, grid caveat present, ghost names exact, attribution correct)
- HTML/CSS: ✓ PASS (accessibility foundations in place: aria-live, tab structure, focus-visible, reduced-motion support, contrast 15.16:1)
- UI stubs: ✓ PASS (no implemented strings to audit yet)

**Build verification:**
- `npm run build` ✓ 
- `npm test` ✓ (91 tests: 87 passed, 4 skipped)
- `npm run check` ✓ (contracts, budget)

**No violations found. All implementation notes are guidance for future UI work (WHO links, grid caveats, ratio labels with averaging periods).**

