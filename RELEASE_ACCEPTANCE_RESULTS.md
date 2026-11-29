# CITY EMERGENCY ALERTS V6.1 — Stabilization Release Acceptance Results

Audit date: 29 November 2026  
Candidate branch: `stabilization/operational-reliability-2026-11-29`  
Baseline commit: `81c15e53`  
Deployment commit SHA: `747e51409b0acbebb0fb0894aa1087f89483e056`
Decision: **FAIL (deployed for monitored stabilization; production acceptance withheld)**

The candidate is not production-ready. Repository checks pass and the corrected collectors produced live intelligence. Production-origin Journey tests now pass, but geolocation permission paths, remaining mandatory device interactions and the required seven-day live-source observation are incomplete.

## Audit defects and corrections

| ID | Expected | Actual result and evidence | Status |
|---|---|---|---|
| REL-01 | Explain the intelligence build age and prevent misleading freshness | The 29 November audit found a successful build at 01:55 UTC that was about 4 h 47 min old. Workflow history identified delayed/omitted GitHub scheduled dispatches, not a halted collector. Staggered cron and non-cancelling concurrency did not restore the intended cadence: no scheduled run appeared for more than 2.5 hours after deployment. The hourly observation watchdog detected the stale build and recovery run `46265703527` completed collect → commit → deploy successfully. UI freshness remained truthful, but autonomous GitHub scheduling is not yet reliable enough for acceptance. | FAIL |
| REL-02 | Explain the four Google discoveries that produced no incidents | All four were materialized into raw events, then expired by category lifecycle: three road accidents (48 h policy) and one public-safety report (36 h policy). Titles/times: fatal students/unsafe road (27 Nov 01:35 UTC), Koyta gangs (27 Nov 10:26 UTC), Rajgurunagar fatal accident (26 Nov 03:32 UTC), and Chinchwad crash (26 Nov 02:39 UTC). Discovery output now records `finalDecision` and `rejectionReason`; accident lifecycle is aligned to the 72 h discovery window. A live rebuild materialized the first item as an active incident. | PASS |
| REL-03 | Replace Indian Express 403 without bypassing restrictions | Direct publisher RSS was removed. Collection now uses the authorized Google News RSS index restricted to `site:indianexpress.com/article/cities/pune Pune`; publisher controls are not bypassed. Live production check reported the collector healthy. | PASS |
| REL-04 | Diagnose RTDAS staleness and Pravah failure | RTDAS responds but all configured readings are older than the freshness threshold; these remain explicitly stale. Pravah received a certificate-validating system-curl fallback for network fetch failures and succeeded in the live production check, providing seven current-day readings. | PASS |
| REL-05 | Make aggregate river/dam health consistent | Aggregate health is now stale/unavailable whenever the river build carries an error; preserved failed-source readings are explicitly stale. Live output shows RTDAS stale, Pravah healthy and aggregate current with no aggregate error. | PASS |
| REL-06 | Correct Journey freshness on request failure | Traffic and route-weather errors now produce explicit unavailable/failure messages instead of fresh wording. Browser evidence showed: “Road-closure information is unavailable. This is not confirmation that roads are clear.” | PASS |
| REL-07 | Prevent favourable JSI from missing/stale inputs | If live traffic/closure or route-weather refresh is unavailable, every JSI is `null`, status is `insufficient_data`, and no route is recommended. Unit coverage: `tests/test-tomtom-journey.js`. | PASS |
| REL-08 | Distinguish unknown closures from zero closures | The Journey panel has separate unavailable and verified-zero states. Browser test observed the unavailable state during TomTom HTTP 403. | PASS |
| REL-09 | Invalidate routes after any input change | Start, destination, departure and custom date/time changes clear previously analysed routes. In the deployed PWA, editing the destination removed the three analysed routes and displayed “Journey inputs changed. Select a suggestion and analyse again.” Regression coverage: `tests/test-journey-layout.js`. | PASS |
| REL-10 | Remove autocomplete races | Start and destination have independent debounce timers, abort controllers and request sequence guards. A deployed rapid-change test replaced `Pune` immediately with `Lonavala`; all six returned options belonged to the final Lonavala/Maval request, with no obsolete Pune response. | PASS |
| REL-11 | Disclose TomTom/Google recalculation limitation | Navigation handoff states that Google recalculates from origin, destination and guide points and may differ from the analysed TomTom path. | PASS |
| REL-12 | Revalidate supporting features | Six-tab rendering, Situation order, no duplicate Snapshot card, Since Your Last Visit empty state, Official source grouping and Emergency content render were checked. Full interaction matrix remains incomplete; see grouped results below. | NOT TESTED |

## Mandatory acceptance matrix

| Test IDs | Expected | Actual / evidence | Status |
|---|---|---|---|
| APP-01, APP-03, APP-04 | Desktop shell, six tabs and refresh work | Local production build loaded; all six navigation buttons activated their correct panels. Repository tests passed. | PASS |
| APP-02 | Mobile layout is responsive | Browser viewport test at 390 × 844 found all six tabs visible and no document horizontal overflow. | PASS |
| APP-05 | Cached shell opens offline with honest state | Real browser test stopped the origin server and reloaded. The cached shell and all six tabs opened, and the app displayed “You are offline. Showing the last safely cached intelligence.” An origin-reachability probe was added because `navigator.onLine` alone incorrectly remained true. | PASS |
| APP-06 | No functional uncaught console errors | No warning or error entries were recorded during the completed local browser flows. | PASS |
| LOC-01–LOC-08 | Selector, core Pune City localities, Taluka changes and persistence work | Browser test expanded the collapsed selector, confirmed Kalas, Vishrantwadi, Sadashiv Peth and Deccan Gymkhana, selected Deccan Gymkhana, verified it persisted after reload, changed to Maval and confirmed Lonavala appeared while Deccan was removed. | PASS |
| LOC-09 | Alias spellings resolve consistently | Automated locality hierarchy tests cover Hinjawadi/Hinjewadi and Sinhgad/Sinhagad aliases. | PASS |
| SIT-01–SIT-05 | Correct order, rainfall wording and honest water freshness | Browser showed Weather → Water → Since Last Visit → Updated; current 24 h rainfall and highest hourly probability are distinct; current-day Pravah data displayed. Fixture and stale-state tests passed. | PASS |
| SIT-06 | Selected locality changes relevance correctly | Not yet completed in real browser. | NOT TESTED |
| VIS-01–VIS-06 | Baseline, changes, click-through and persistence work | Empty-state rendering was observed; complete lifecycle interaction was not executed. | NOT TESTED |
| FRS-01–FRS-06 | Poll, failure, expiry and timestamps remain truthful | Automated lifecycle/freshness checks passed; live partial failure showed honest RTDAS staleness. Seven-day evidence is incomplete. | NOT TESTED |
| ALT-01–ALT-09 | Official/media alerts classify, merge, filter and expire | Automated tests passed. No suitable current official alert existed for a complete live browser scenario. | NOT TESTED |
| INC-01–INC-07 | Current incidents classify, merge, filter and link correctly | Live rebuild materialized the qualifying Times of India accident; browser displayed a district incident fallback. Link and all locality variants were not exercised. | NOT TESTED |
| JRN-01–JRN-02 | Geolocation allow/deny paths work | Browser permission paths not completed. | NOT TESTED |
| JRN-03–JRN-05 | Autocomplete and real route request succeed | Production-origin browser tests returned Pune-area suggestions and successfully analysed real routes. Sanitized API probes proved the key intentionally rejects missing/localhost referrers with `InvalidReferer`, while the exact GitHub Pages production referrer returns HTTP 200 for Search, Routing and Traffic. | PASS |
| JRN-06–JRN-15, JRN-18 | Alternatives, scoring, recommendation and navigation work across route pairs | All six prescribed route pairs returned three separately scored routes with fresh traffic incidents and route weather. Live results included route-specific times, delays, incident counts, recommendations and Google Maps URLs with guide points. Automated coverage verifies route-specific weather, flood/environmental penalty inputs, blocked-route JSI 0, separate scoring and recommendation ordering. | PASS |
| JRN-16–JRN-17 | Invalid input and API failure are honest | Empty deployed inputs produced “Select both locations from the suggestions before analysing the journey.” Failure state was explicit; closure was unavailable and no clear-road claim was made. Null-JSI/no-recommendation behavior passed automated tests. | PASS |
| OFF-01–OFF-05, OFF-07 | Official groups/order and trust explanation are correct | Official tab rendered; Pravah was added to river/dam official sources. Full link/order assertions passed repository checks. | PASS |
| OFF-06 | Required links are reachable | Complete live link check was not run. | NOT TESTED |
| EMR-01–EMR-05 | Calls, map actions and location sharing work | Emergency tab, correct core numbers and correctly formed nearby-service links rendered. Device dial/share/geolocation actions were not fully exercised. | NOT TESTED |
| EMR-06–EMR-08 | Required safety sections render and checklist state persists | Browser validation found three missing sections; Heatwave, Earthquake and Family Check were added. All eight required categories now render. A checked Flood action remained checked with `1/5 completed` after reload. | PASS |
| SRC-01–SRC-06 | Real official/media collection and failure isolation work | Live production check: Open-Meteo and Pravah current; Google discovery materialized one incident; RTDAS remained honestly stale; collector failures do not fabricate freshness. | PASS |
| PER-01–PER-02 | Load time and non-blocking responsiveness are acceptable | The deployed UI remained responsive during live data and Journey requests, but a controlled mobile-network timing profile has not been completed. | NOT TESTED |
| PER-06 | Keyboard navigation and labels work for major controls | Deployed keyboard testing traversed all six tabs, source links, disclosure controls and the disclaimer in logical order. Pressing Enter on the focused Official tab activated it and rendered its heading. Major controls exposed accessible roles/names. | PASS |
| PER-03 | Scheduled workflow runs and commits generated data | Controlled run `46252593384` passed the complete collect → validate → commit → package → deploy chain after deployment jobs were separated to eliminate an artifact-visibility race. | PASS |
| PER-04 | Schedule delay displays actual source freshness | During a greater-than-two-hour dispatch gap, the UI and observation data continued to expose actual timestamps and stale source state rather than the promised cron interval. | PASS |
| PER-05 | PWA update activates cleanly | A real browser installed the pre-stabilization build and service worker, the served files were replaced with the stabilization build, and reload activated the new cache/content automatically. All eight new checklist categories rendered and the browser recorded no console errors. Cache name: `city-emergency-alerts-v6-1-20261129-stabilization-2`. | PASS |

## Automated and live validation executed

- `pnpm test`: PASS.
- `node scripts/validation/validate-build.js`: PASS, including operational observation schema.
- `pnpm run production-check`: PASS as a build/collector check; this is not release acceptance.
- `git diff --check`: PASS.
- Live collector evidence: Open-Meteo current; Pravah current-day data available; RTDAS stale and labelled; authorized Indian Express alternative healthy; one Google discovery qualified and materialized.
- Real browser evidence: six tabs render; mobile 390 × 844 has no horizontal overflow; closure failure is disclosed; production TomTom autocomplete, traffic and three-alternative routing work across all six prescribed route pairs.

## Seven-day observation

The rolling evidence file is `data/operational-observations.json`; each successful intelligence workflow appends observations using `scripts/monitor-operational-health.js`. Required duration is 168 hours. The window began 29 November 2026 and currently contains five observations across 6.4 hours. Watchdog recovery run `46265703527` found Open-Meteo and all event feeds healthy, RTDAS honestly stale, and Pravah still stale after a compactly reported timeout (`Pravah daily report request timed out.`); the prior Pravah success was preserved without being presented as current. Production acceptance must remain FAIL until the entire window is observed, scheduler reliability is resolved, and the remaining mandatory live/browser checks are closed.

## Release blockers

1. Complete geolocation allow/deny, emergency dial/share/map device actions and controlled mobile-network performance testing.
2. Restore dependable autonomous intelligence dispatch; GitHub scheduled events are still being omitted/delayed despite the valid staggered cron.
3. Complete the 168-hour observation and attach workflow/source-health evidence.
