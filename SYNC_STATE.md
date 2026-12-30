# GTRAX Sync State

Public-safe synchronization ledger between the GTRAX live repository and handoff patches.  
**Classification:** `UNCLASSIFIED // OSINT` · Zero secrets, private Sheet IDs, or personal contact data stored here.

- **Last Synced Commit:** `061b11c` (`feat(v2.57): 48-country defense budgets chart (Log/Linear + hatched est), SC-M01-43 exposure graph, event-to-asset monitor, threat dossiers, forecast scoreboard & ?v=2.57 cleanup`; base `e5fcdd7`)
- **Patch Version:** `GTRAX-dominance-v2.57-patch.zip` (`?v=2.57` cache-busters normalized repo-wide across 20 files)
- **Verified Base Commit:** `e5fcdd7` (`chore(sync): update SYNC_STATE.md with 2b27960`; two commits ahead of `29be9d3` `chore(data): sync GTRAX 13-tab snapshot`)
- **Latest Archive Revision:** `ARC-071` (`v2.57 Dominance Patch`)
- **Data Vintage:** Snapshot `2026-12-29T21:17:23Z` · Budgets `SIPRI Apr 2026 / NATO 2026 / IISS / 2026 DoW China Military Power Report` · Country Profile Baseline `Public-Domain Archive (Jan 2026) + live institutional overlays`
- **Last Updated (UTC):** `2026-12-30T03:29:00Z` (`300329Z DEC 26`)
- **Live Site:** https://huertamor.github.io/GTRAX/

## Dataset Snapshot Counts
- **Backing Tabs:** `13` (private Google Sheet; `meta.spreadsheetId` strictly redacted as `<YOUR_PRIVATE_SHEET_ID>`)
- **Global Defense Budgets (`defenseBudgets`):** `48` tracked countries totaling `$2,746.81B USD` (`37` Verified Official + `11` Estimated / Opaque or Independent; `0` nulls; low-transparency states `North Korea, Cuba, Belarus, Venezuela, Syria` noted honestly as non-plotted footnotes)
- **Country Profiles (`CP-01`–`CP-55`):** `55/55` enriched (`GTRAX Country Profile Baseline` UI relabeling complete; legacy Factbook JSON keys preserved for backward compatibility)
- **Weekday Monitor Feed:** `195` alerts · **Catalysts:** `48` · **Forecasts:** `14` (truthful `Accuracy & Resolution Scoreboard` showing live `Pending`/`Confirmed`/`Revised`/`Expired` counts — zero fabricated scores)
- **Strategic Chokepoints (`copChokepoints`):** `7` · **Diplomatic Alerts (`copDiplomaticAlerts`):** `6` · **Supply-Chain Geo (`copSupplyChainGeo`):** `43/43` (`SC-M01`–`SC-M43`)
- **Reference Overlays (`copReferenceOverlays`):** `4` opt-in public-domain overlays (`NGA`, `NOAA HMS`, `FAA`, `DoD MIRTA CC BY 4.0`) + `adsb.lol` (`ODbL 1.0`)
- **Macro Baselines (`macroBaselines`):** `37` states

## Modified / Added Files in `v2.57`
- `data/snapshot.json` (populated all 13 previously-null defense budgets + added 18 new countries (Ukraine, Italy, Spain, Canada, Netherlands, UAE, Norway, Sweden, Denmark, Belgium, Romania, Greece, Kuwait, Finland, Switzerland, Czechia, Iraq, Kazakhstan) → 48 numeric rows with `isEstimate`, `alignment`, `officialBudgetB`, `estimateLowB`, `estimateHighB`, `evidenceTier`, `sourceLabel`, verified public URLs + honest non-plotted footnote; all enriched COP keys preserved)
- `js/exposure_graph.js` (**NEW** — Interactive 4-column Critical-Mineral & Export-Control Exposure Graph linking `SC-M01`–`SC-M43` → export controls/deadlines → defense platforms → correlated tickers/FX tagged `CORRELATION ≠ CAUSATION`)
- `js/v2views.js` (overhauled Global Defense Budgets chart with hatched amber bars for Estimated/Opaque, `Linear / Log` toggle defaulting to `Log`, `All / Top 15 / Adversaries / Allies / Verified / Est. / Opaque` filters, official-vs-range tooltips; mounted `exposure_graph.js`; added truthful Forecast `Accuracy & Resolution Scoreboard`; added CISA KEV/`BOD 26-04` Threat & Vulnerability Dossiers + Defense Contracts cards; relabeled Factbook macro baseline UI header & drawer)
- `js/markets_directory.js` (added `Cross-Linked Event-to-Asset Monitor` linking discrete `monitorFeed` events to correlated equities/energy/freight/FX/vol with `CORRELATION ≠ CAUSATION` tags & catalyst dates)
- `js/tactical_map.js` (relabeled legacy `"CIA World Factbook"` UI badges to `GTRAX Country Profile Baseline`; normalized `?v=2.57`)
- `index.html` & remaining `js/*.js` modules (normalized ALL `?v=2.54 / 2.55 / 2.56` cache-busters to `?v=2.57`)
- `SYNC_STATE.md` (updated with live base commit `e5fcdd7`, counts, and verification checks)

## Untouched Guardrailed Files
- `README.md` (canonical creator attribution preserved)
- `apps-script/Code.gs` (untouched)
- `.github/workflows/sync-snapshot.yml` (untouched)

## Active Merge-Conflict Surfaces
- `data/snapshot.json` (GitHub Actions hourly sync commits here — preserve enriched `defenseBudgets` & COP keys)
- `index.html` (cache-buster bump to `?v=2.57`)
- `js/tactical_map.js` (UI baseline relabeling + `?v=2.57`)
- `SYNC_STATE.md` (updated ledger)
- `js/v2views.js` & `js/markets_directory.js` (feature additions)

## Verification Checks Run (Pre-Push)
- **JS Syntax Check:** `node --input-type=module --check` on all `28` `js/*.js` files (incl. new `js/exposure_graph.js`) — **PASSED (0 errors)**.
- **Snapshot Validation:** Valid JSON, all enriched COP keys preserved (`55` `countryProfiles` w/ `factbook` & `keyPowerPlayers`, `7` `copChokepoints`, `6` `copDiplomaticAlerts`, `43` `copSupplyChainGeo`, `4` `copReferenceOverlays`, `37` `macroBaselines`, `restrictionsOverlay`), `48` `defenseBudgets` rows totaling `$2,746.81B` with `0` nulls, `meta.spreadsheetId` redacted — **PASSED**.
- **Cache-Buster Check:** `20/20` cache-buster-updated files use `?v=2.57` (`0` stale `?v=2.54`–`2.56` refs) — **PASSED**.
- **OPSEC Regex Scan:** `0` hits across all `23` modified/new files for private identifiers, personal emails, credentials, or internal non-export markers — **PASSED**.
- **Guardrailed Files Check:** `README.md`, `apps-script/Code.gs`, and `.github/workflows/sync-snapshot.yml` untouched — **PASSED**.

## Recent Sync Log
- `061b11c` (2026-12-30) — `feat(v2.57): 48-country defense budgets chart (Log/Linear + hatched est), SC-M01-43 exposure graph, event-to-asset monitor, threat dossiers, forecast scoreboard & ?v=2.57 cleanup`
- `e5fcdd7` (2026-12-30) — `chore(sync): update SYNC_STATE.md with 2b27960`
- `2b27960` (2026-12-30) — `fix(ui): eliminate Defense Budgets empty-space overflow, split 37 Factbook macro baselines & optimize table density`
- `29be9d3` (2026-12-30) — `chore(data): sync GTRAX 13-tab snapshot`
- `ff1b946` (2026-12-30) — `chore(sync): update SYNC_STATE.md with 6983cc6`
- `6983cc6` (2026-12-30) — `feat(cop): expand GeoMap with Factbook dossiers, COP toggles, evidence cards & public-domain overlays`
