# GTRAX Sync State

Public-safe synchronization ledger between the GTRAX live repository and handoff patches.  
**Classification:** `UNCLASSIFIED // OSINT` · Zero secrets, private Sheet IDs, or personal contact data stored here.

- **Last Synced Commit:** `7f547bd` (`feat(v2.59): add structured dossier event timelines (DTG/location/assets/confidence/jump) and cumulative v2.58+v2.57 patches`; applied on `6a32839`, cumulative over base `e5fcdd7`)
- **Patch Version:** `GTRAX-v2.59-dossier-timeline-patch.zip` (cumulative on top of `GTRAX-v2.58-us-bases-patch.zip` & `GTRAX-dominance-v2.57-patch.zip`; `?v=2.59` cache-busters normalized repo-wide across 21 files)
- **Verified Base Commit:** `6a32839` (`feat(ui): rework scenario dossier workspace & satellite event inset (v2.58)`; ahead of `ed006ef` / `061b11c` / `e5fcdd7`)
- **Latest Archive Revision:** `ARC-073` (`v2.59` Structured Dossier Event Timelines + `v2.58` U.S. Bases & `z17–19` Insets + `v2.57` Dominance Patch)
- **Data Vintage:** Snapshot `2026-12-29T21:17:23Z` · Budgets `SIPRI Apr 2026 / NATO 2026 / IISS 2026 / 2026 DoW China Military Power Report` · U.S. Bases & Timelines `2026-12-30T05:31:00Z`
- **Last Updated (UTC):** `2026-12-30T05:36:00Z` (`300536Z DEC 26`)
- **Live Site:** https://huertamor.github.io/GTRAX/

## Dataset Snapshot Counts
- **Backing Tabs:** `13` (private Google Sheet; `meta.spreadsheetId` strictly redacted as `<YOUR_PRIVATE_SHEET_ID>`)
- **Structured Dossier Timelines (`data/dossier_timelines.json` — NEW standalone file):** `4` active dossier timelines (`SC-23` Cuba/Havana, `SC-03` Hormuz/Iran, `SC-04` Ukraine/Kyiv, `DoW / AI & Critical Minerals`) totaling `13` verified chronological events with DTG, location + `Jump ⌖` links, assets/agencies/branch chips, BDA/status, confidence tags (`Documented` / `Corroborated Inference` / `Unverified Claim`), and primary/corroborated source URLs.
- **Precision Target / Impact Points (`data/impact_points.json` + `js/coords.js` — NEW standalone files):** `7` unclassified confidence-graded points with interactive building-level `z17–19` Leaflet inset mini-maps (Esri World Imagery + CARTO Dark toggle, metric scale bar, crosshair reticle, copyable DD/DMS/MGRS, uncertainty circles, `Zoom COP ⌖`).
- **U.S. Military Bases (`data/us_bases.json` — NEW standalone file):** `81` major unclassified installations (`40` CONUS + `41` OCONUS) across all `7` branches & `6` COCOMs.
- **Global Defense Budgets (`defenseBudgets`):** `48` tracked countries (`37` Verified Official + `11` Est. / Opaque or Independent; `0` nulls; **`$2,746.81B USD`**).
- **Country Profiles (`CP-01`–`CP-55`):** `55/55` enriched (`GTRAX Country Profile Baseline` UI relabeling complete; legacy JSON keys preserved for backward compatibility).
- **Weekday Monitor Feed:** `195` alerts · **Catalysts:** `48` · **Forecasts:** `14` (truthful `Accuracy & Resolution Scoreboard`).
- **Strategic Chokepoints (`copChokepoints`):** `7` · **Diplomatic Alerts (`copDiplomaticAlerts`):** `6` · **Supply-Chain Geo (`copSupplyChainGeo`):** `43/43` (`SC-M01`–`SC-M43`).
- **Reference Overlays (`copReferenceOverlays`):** `4` opt-in public-domain overlays (`NGA`, `NOAA HMS`, `FAA`, `DoD MIRTA CC BY 4.0`) + `adsb.lol` (`ODbL 1.0`).
- **Macro Baselines (`macroBaselines`):** `37` states.

## Added / Modified Files in `v2.59` (`7f547bd`)
- `data/dossier_timelines.json` (**NEW** — 4 chronological dossier timelines, 13 verified unclassified events)
- `data/us_bases.json` (**NEW from `v2.58`** — 81 major unclassified CONUS/OCONUS U.S. military bases: 40 CONUS / 41 OCONUS)
- `data/impact_points.json` (**NEW from `v2.58`** — 7 unclassified confidence-graded target/impact points)
- `js/coords.js` (**NEW from `v2.58`** — pure ESM WGS84 DD/DMS/MGRS coordinate converter)
- `js/exposure_graph.js` (present from `061b11c` `v2.57`, cache-busters bumped to `?v=2.59`)
- `js/v2views.js` (added chronological **Structured Dossier Event Timelines** panel with dossier filter pills, `Newest First ↓ / Oldest First ↑` toggle, and `Jump ⌖` links alongside the `z17–19` dossier inset mini-maps, plus all `v2.57` views)
- `js/tactical_map.js` (`US BASES 81` layer w/ MIL-STD-2525D/E symbology & CONUS/OCONUS/branch/COCOM filters, `IMPACT PTS 7` layer, `window.__gtraxZoomToImpactPoint` / `__gtraxZoomToCoord` helpers, `GTRAX Country Profile Baseline` relabeling, `?v=2.59`)
- `js/dossiers.js` (**MERGED** — preserved `6a32839` resizable scenario dossier workspace & satellite event inset rework; bumped `?v=2.58` → `?v=2.59`)
- `data/snapshot.json` (**PRESERVED** — kept `HEAD` snapshot with all `48` `defenseBudgets` totaling `$2,746.81B USD`, `0` nulls, accurate `meta` totals `48` / `2746.81`, redacted `spreadsheetId`, and all enriched COP keys)
- `index.html` and remaining `js/*.js` modules (all cache-busters normalized to `?v=2.59`)
- `SYNC_STATE.md` (updated ledger with commit `7f547bd`)

## Untouched Guardrailed Files
- `README.md` (canonical creator attribution preserved)
- `apps-script/Code.gs` (untouched)
- `.github/workflows/sync-snapshot.yml` (untouched)

## Active Merge-Conflict Surfaces
- `js/v2views.js` (Event Timelines + `z17–19` insets + `v2.57` features)
- `js/tactical_map.js` (U.S. Bases + Impact Points + zoom helpers)
- `js/dossiers.js` & `css/styles.css` (Scenario dossier workspace rework from `6a32839`)
- `data/snapshot.json` (preserve enriched `48` `defenseBudgets` & COP keys during hourly sync)
- `index.html` (`?v=2.59` bump) & `SYNC_STATE.md`
- **Conflict-free standalone files:** `data/dossier_timelines.json`, `data/us_bases.json`, `data/impact_points.json`, `js/coords.js`, `js/exposure_graph.js`

## Verification Checks Run (Pre-Push)
- **JS Syntax Check:** `node --input-type=module --check` on all `29` `js/*.js` files — **PASSED (`0` errors)**.
- **JSON Validation:** `data/dossier_timelines.json` (`4` timelines, `13` events), `data/us_bases.json` (`81` bases: `40` CONUS / `41` OCONUS, `0` duplicate IDs), `data/impact_points.json` (`7` points, `0` duplicate IDs), `data/snapshot.json` (`48` `defenseBudgets`, `$2,746.81B`, `0` nulls, `meta.spreadsheetId` redacted, all enriched COP keys preserved) — **PASSED**.
- **Cache-Busters:** `0` leftover `?v=2.50`–`2.58` refs across `index.html`, `js/`, and `css/` — **PASSED**.
- **OPSEC Regex Scan:** `0` hits across all `26` added/modified/verified files — **PASSED**.
- **Canonical Guardrails:** `README.md`, `apps-script/Code.gs`, `.github/workflows/sync-snapshot.yml` untouched — **PASSED**.

## Recent Sync Log
- `7f547bd` (2026-12-30) — `feat(v2.59): add structured dossier event timelines (DTG/location/assets/confidence/jump) and cumulative v2.58+v2.57 patches`
- `6a32839` (2026-12-30) — `feat(ui): rework scenario dossier workspace & satellite event inset (v2.58)`
- `ed006ef` (2026-12-30) — `chore(sync): update SYNC_STATE.md with 061b11c`
- `061b11c` (2026-12-30) — `feat(v2.57): 48-country defense budgets chart (Log/Linear + hatched est), SC-M01-43 exposure graph, event-to-asset monitor, threat dossiers, forecast scoreboard & ?v=2.57 cleanup`
- `e5fcdd7` (2026-12-30) — `chore(sync): update SYNC_STATE.md with 2b27960`
- `2b27960` (2026-12-30) — `fix(ui): eliminate Defense Budgets empty-space overflow, split 37 Factbook macro baselines & optimize table density`
- `29be9d3` (2026-12-30) — `chore(data): sync GTRAX 13-tab snapshot`
