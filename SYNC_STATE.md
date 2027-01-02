# GTRAX Sync State

Public-safe synchronization ledger between the GTRAX live repository and handoff patches.  
**Classification:** `UNCLASSIFIED // OSINT` · Zero secrets, private Sheet IDs, or personal contact data stored here.

- **Last Synced Commit:** `6e51a9e` (`feat(flash): v3.0-beta.3 Operation True Alliance update & regional proxy flanks (ARC-084)`; base for `v3.0-beta.4` merged overlay)
- **Patch Version:** `GTRAX-v3.0-beta.4-predictive-model-patch.zip` (cumulative, superseding `v2.57`–`v3.0-beta.3`; **72-Hour Pre-Kinetic Indicator Engine**, **Rhetorical Decoupling Flag**, **2-Case Retrospective Calibration**, Jan 1 PM Rows 420–422 sync; `?v=3.0b4` cache-busters normalized repo-wide)
- **Verified Base Commit:** `6e51a9e` (ahead of `66aeeb7` / `6728627` / `7470f4b` / `e3a2eb2` / `77f4014` / `a088aea` / `9d6baf4` / `4b82ab1` / `cfb1d4b` / `8e725ab` / `75e4581` / `37c72c5` / `505266d` / `b13b6eb` / `592b427` / `45aebba` / `4a577ce` / `842db62` / `78915ef` / `0e2e91b` / `7f547bd` / `6a32839` / `061b11c` / `e5fcdd7`)
- **Latest Archive Revision:** `ARC-085` (internal build `v3.0-beta.4`; client-facing header stays clean `v3.0`)
- **Data Vintage:** Snapshot `2027-01-02T01:40:00Z` · `020140Z JAN 27` (`17:40 PT, Jan 1`, merged over `6e51a9e` / `66aeeb7` / `37c72c5` / `45aebba` sync) · Budgets `SIPRI Apr 2026 / NATO 2026 / IISS 2026 / 2026 DoW China Military Power Report`
- **Last Updated (UTC):** `2027-01-02T01:52:00Z` (`020152Z JAN 27`)
- **Live Site:** https://huertamor.github.io/GTRAX/

## Changes Shipped in `v3.0-beta.4` (`ARC-085`)
- **72-Hour Pre-Kinetic Indicator Engine (`data/risk_matrix.json`, `js/risk_matrix.js`):**
  - Deterministic, inspectable `kineticLeadScore` (`0–100`) across all `25` scenarios (`SC-01`–`SC-25`) weighted as: **40%** Hard Physical Signals, **25%** Executive & Command Tempo, **15%** Legislative/Calendar Compression, **10%** Proxy/Cross-Scenario Coupling, **10%** CI/Anomalous Signal Overlay (bounded, Grade-separated).
  - **Rhetorical Decoupling Flag (`⚑`):** Highlights calming statements (e.g., `"nothing imminent"`, `"no imminent attack"`) when paired with high hard physical signals (`SC-03`, `SC-23`) without ever downgrading the score; preserved `dossierBuilt: true` on all built dossiers (`SC-03`, `SC-13`, `SC-23`, `SC-24`, `SC-25`).
- **Retrospective Calibration Card (`js/risk_matrix.js`):** Compact 2-case backtest table (`Cuba Dec 28` & `Iran Jan 1 Op True Alliance`) inside `.gt-table-scroll` comparing Legacy Static Score vs. Lead 72h Score at `T-72h / T-24h / T-0h`, explicitly labeled **`Retrospective Calibration (not live alpha / guaranteed prediction)`**.
- **Fresh Signal Sync (Rows 420–422 in `data/snapshot.json`, `index.html`, MERGED):** Prepended `MF-R420`–`MF-R422` (`12+` Iranian cities incl. Tabriz/Khorramabad/Hamadan, Jamaran `>=21` Tehran blasts, State Dept Saudi advisory alongside Qatar/UAE, Iran airspace closed to `04:30 GMT` Jan 2, Starlink ban, Clalit 14 hospitals underground, CENTCOM ORBAT `>20` warships / `2` carriers / `~250` fighters / `~50,000` troops, Jan 12 Senate Armed Services hearing summoning SecDef Hegseth, Ukraine New Year truce expired `21:01Z`) and `CAT-R422` (`monitorFeed: 279`, `catalysts: 65`, `meta.spreadsheetId` redacted).
- **Preserved `6e51a9e` / `66aeeb7` / `7470f4b` / `e3a2eb2` / `77f4014` / `4b82ab1` / `6a32839` UI & COP Fixes:** Kept `js/tactical_map.js`, `css/styles.css`, `js/dossiers.js`, `js/app.js`, `js/renderers.js`, `js/v2views.js`, `js/sync.js`, and `js/utils.js`.
- **Cache-Busters:** Normalized all cache-buster refs to `?v=3.0b4` (`0` stale refs).

## Preserved `v2.57`–`v3.0-beta.4` Dataset Snapshot Counts
- **Backing Tabs:** `13` (private Google Sheet; `meta.spreadsheetId` strictly redacted as `<YOUR_PRIVATE_SHEET_ID>`)
- **Scenarios / Risk Matrix:** **`25`** (`SC-01`–`SC-25`, built dossiers: `SC-03`, `SC-13`, `SC-23`, `SC-24`, `SC-25`)
- **Combat Events & Exposure Zones (`data/combat_events_2026_2027.json`):** **`17`** solid documented events + **`11`** dashed Analytic Exposure Zones (`28` total)
- **CI Indicators (`data/ci_indicators.json`):** **`25`** · **Border Posture (`data/border_posture.json`):** **`17`** USBP sectors + **`1`** AK/Yukon seam · **Congress:** **`537`** · **Strategic Islands:** **`36`** · **Actors:** **`242`** · **Monitor Feed:** **`279`** · **Catalysts:** **`65`** · **Country Profiles:** `55` · **Supply Chain:** `45` · **Innovation:** `54` · **Sources:** `258` · **Impact Points:** `9` · **Strike Waves:** `4` · **Dossier Timelines:** `4` · **U.S. Bases:** `81` · **Defense Budgets:** `48` (`$2,746.81B USD`, `0` nulls) · **Unified Hub:** `497` · **Archive:** `68`.

## Untouched Guardrailed Files
- `README.md`, `apps-script/Code.gs`, `.github/workflows/sync-snapshot.yml`

## Active Merge-Conflict Surfaces
- `data/risk_matrix.json`, `js/risk_matrix.js`, `data/snapshot.json`, `index.html`, `data/combat_events_2026_2027.json`, `data/dossiers/us-iran.json`, `data/dossiers/israel-iran.json`, `js/tactical_map.js`, `data/dossiers/index.json`, `css/styles.css`, `js/app.js`, `js/airspace_monitor.js`, `js/v2views.js`, `js/exposure_graph.js`, `js/renderers.js`, `data/impact_points.json`, `SYNC_STATE.md`
- **Conflict-free standalone files:** `data/iran_econ_stats.json`, `data/ci_indicators.json`, `data/border_posture.json`, `data/dossiers/border-posture.json`, `data/congress_members.json`, `js/congress.js`, `data/strike_waves.json`, `data/dossier_timelines.json`, `data/us_bases.json`, `js/coords.js`

## Verification Checks Run (Pre-Push)
- **JS Syntax Check:** `node --input-type=module --check` on all `30` `js/*.js` files — **PASSED (`0` errors)**.
- **JSON Validation:** All `20` `data/*.json` & `data/dossiers/*.json` files parsed cleanly (`0` errors); `meta.spreadsheetId` verified as `<YOUR_PRIVATE_SHEET_ID>` — **PASSED**.
- **Cache-Busters:** `0` leftover older refs (all normalized to `?v=3.0b4`) — **PASSED**.
- **OPSEC & Guardrails:** `0` OPSEC hits; `README.md`, `apps-script/Code.gs`, `.github/workflows/sync-snapshot.yml` untouched — **PASSED**.

## Recent Sync Log
- `6e51a9e` (2027-01-01) — `feat(flash): v3.0-beta.3 Operation True Alliance update & regional proxy flanks (ARC-084)`
- `66aeeb7` (2027-01-01) — `feat(iran): v3.0-beta.2 Iran/Israel dossiers, combat exposure zones & econ stats (ARC-083)`
- `6728627` (2027-01-01) — `chore(osint): automated sweep update`
- `7470f4b` (2027-01-01) — `feat(release): v3.0-beta.1 executive brief strip, print CSS & Jan 1 sync (ARC-082)`
- `e3a2eb2` (2027-01-01) — `fix(cop): style borderPosture and tactical COP layer toggle pills (ARC-080)`
- `77f4014` (2027-01-01) — `fix(cop): fix borderPosture toggle ReferenceError (key->k) and syncAllLayers hook (ARC-080)`
- `a088aea` (2027-01-01) — `feat(homeland): v3.0-alpha.3 border posture layer, SC-24/SC-25, dossier & clock TZ (ARC-080)`
- `9d6baf4` (2027-01-01) — `chore(osint): automated sweep update`
- `4b82ab1` (2026-12-31) — `fix(mobile): fix sticky first-column collapse, badge wrapping, 2-col filter grids & balanced mobile control sizing (v3.0-alpha.2)`
- `cfb1d4b` (2026-12-31) — `fix(mobile): v3.0-alpha.1 responsive tables, Exposure Graph stack, touch targets & drawer widths (ARC-078)`
- `8e725ab` (2026-12-31) — `feat(ui): Phase 1 v3.0-alpha semantic tokens, 11px floor & clean shell (ARC-077)`
- `75e4581` (2026-12-31) — `chore(osint): automated sweep update`
- `37c72c5` (2026-12-31) — `feat(actors): add 537-member U.S. Congress registry, IS-01..IS-36 & Dec 31 sync (v2.63, ARC-076)`
- `505266d` (2026-12-31) — `feat(geo): add Continent->Subregion taxonomy, 29 tagged strategic islands, Africa theater & PDB-2026-12-31 (v2.62, ARC-076)`
- `b13b6eb` (2026-12-31) — `chore(osint): automated sweep update`
- `592b427` (2026-12-31) — `feat(emso): add INN-54 Silvus/RFeye & SC-M44 Rheinmetall Skynex exposure (v2.61, ARC-075)`
- `45aebba` (2026-12-31) — `chore(data): sync GTRAX 13-tab snapshot`
- `4a577ce` (2026-12-30) — `chore(osint): automated sweep update`
- `842db62` (2026-12-30) — `chore(data): sync GTRAX 13-tab snapshot`
- `78915ef` (2026-12-30) — `feat(cop): ship GTRAX v2.60 strike vectors, wave sequencing & infra links (ARC-074)`
- `0e2e91b` (2026-12-30) — `chore(data): sync GTRAX 13-tab snapshot`
- `53ad997` (2026-12-30) — `chore(osint): automated sweep update`
- `bf0369f` (2026-12-30) — `chore(sync): update SYNC_STATE.md with 7f547bd`
- `7f547bd` (2026-12-30) — `feat(v2.59): add structured dossier event timelines (DTG/location/assets/confidence/jump) and cumulative v2.58+v2.57 patches`
- `6a32839` (2026-12-30) — `feat(ui): rework scenario dossier workspace & satellite event inset (v2.58)`
- `061b11c` (2026-12-30) — `feat(v2.57): 48-country defense budgets chart (Log/Linear + hatched est), SC-M01-43 exposure graph, event-to-asset monitor, threat dossiers, forecast scoreboard & ?v=2.57 cleanup`
- `e5fcdd7` (2026-12-30) — `chore(sync): update SYNC_STATE.md with 2b27960`
