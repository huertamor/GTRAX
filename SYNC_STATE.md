# GTRAX Sync State

Public-safe synchronization ledger between the GTRAX live repository and handoff patches.  
**Classification:** `UNCLASSIFIED // OSINT` · Zero secrets, private Sheet IDs, or personal contact data stored here.

- **Last Synced Commit:** `3419499` (`fix(dossier): use keyless OSM dark-filtered basemap in SC-03 inset` over `90d1481` `v3.0-beta.7`; base for `v3.0-beta.8` merged overlay)
- **Patch Version:** `GTRAX-v3.0-beta.8-ia-sitemap-patch.zip` (cumulative, superseding `v2.57`–`v3.0-beta.7`; **Adds Footer `Sitemap` Button + Interactive Clickable Sitemap Modal (`Cmd/Ctrl+K`)**, **Power Players Jump Pills (`All Actors` / `Congress 537`)**, **1-Click Dossiers Strip (5)**, **Mobile Secondary Clock TZ**; preserves ALL `v3.0-beta.7` fixes & `ARC-088` content; `?v=3.0b8` cache-busters normalized repo-wide)
- **Verified Base Commit:** `3419499` (ahead of `90d1481` / `5cd7f1d` / `5ec6f79` / `c54834a` / `6e51a9e` / `66aeeb7` / `6728627` / `7470f4b` / `e3a2eb2` / `77f4014` / `a088aea` / `9d6baf4` / `4b82ab1` / `cfb1d4b` / `8e725ab` / `75e4581` / `37c72c5` / `505266d` / `b13b6eb` / `592b427` / `45aebba` / `4a577ce` / `842db62` / `78915ef` / `0e2e91b` / `7f547bd` / `6a32839` / `061b11c` / `e5fcdd7`)
- **Latest Archive Revision:** `ARC-089` (internal build `v3.0-beta.8`; client-facing header stays clean `v3.0`)
- **Data Vintage:** Snapshot `2027-01-02T04:18:00Z` · `020418Z JAN 27` (`20:18 PT, Jan 1`, merged over `3419499` / `90d1481` / `5cd7f1d` sync) · Budgets `SIPRI Apr 2026 / NATO 2026 / IISS 2026 / 2026 DoW China Military Power Report`
- **Last Updated (UTC):** `2027-01-02T04:19:00Z` (`020419Z JAN 27`)
- **Live Site:** https://huertamor.github.io/GTRAX/

## Changes Shipped in `v3.0-beta.8` (`ARC-089`)
- **Footer `Sitemap` Button + Clickable Sitemap Modal (`js/sitemap.js`, `css/styles.css`, `index.html`, `js/app.js`):** Visible on desktop and `390×844` mobile at bottom right of footer (outside `<details>`). Opens full searchable modal (`Esc`, `×`, and **`Cmd/Ctrl+K`**) with direct jump links across: 21 core tabs + Google Sheet crosswalk, 5 dedicated dossiers, 7 GeoMap layers/datasets, 8 researcher sub-panels/tools (incl. direct scroll to `#congress-registry-panel`), and active data architecture reference (documenting `data/api_manifest.json`).
- **Tier 1 Discoverability Quick Wins:**
  - **`Power Players` Jump Pills (`js/renderers.js`):** Added `All Actors (242)` and `Congress Registry (537) ↓` pills at the top of `Power Players` with smooth scroll handlers.
  - **1-Click Dossiers Strip (`index.html`):** Compact quick-access row (`SC-03`, `SC-13`, `IRAN-NUC`, `Border Posture`, `SC-23`) inside `#executive-brief-strip`.
  - **Mobile Clock TZ (`index.html`):** Removed `hidden md:` on `#header-clock-wrap` so `#header-tz-select` stays usable on `390px` mobile.
- **All `v3.0-beta.7` Fixes Preserved:** Multi-city `THEATER` default on `SC-03` (`39` pins, `7` strike zones, Farsi Island GBU-43/B MOAB), compact popups (no permanent tooltip), `Theater Target Tally`, `Grade B2` headers (cleanly overwriting `js/dossiers.js` and `js/v2views.js` while keeping keyless OSM dark-filtered basemap tiles), and Standing Fiscal / Cost / Contracts Layer (`fiscalLayer`).
- **Cache-Busters:** Normalized all `99` cache-buster refs to `?v=3.0b8` across `index.html` and `js/*.js` (`0` stale refs).

## Preserved `v2.57`–`v3.0-beta.8` Dataset Snapshot Counts
- **Backing Tabs:** `13` (private Google Sheet; `meta.spreadsheetId` strictly redacted as `<YOUR_PRIVATE_SHEET_ID>`)
- **Scenarios / Risk Matrix:** **`25`** (`SC-01`–`SC-25`, built dossiers: `SC-03`, `SC-13`, `SC-23`, `SC-24`, `SC-25` + standalone `IRAN-NUC`)
- **Dossier Inset Geo Coverage:** `us-iran.json` (`39` pins / `7` strikeZones / `4` tally groups / `fiscalLayer`), `israel-iran.json` (`7` pins / `1` strikeZone), `iran-nuclear.json` (`10` pins / `1` strikeZone)
- **Iran Nuclear Sites (`data/iran_nuclear_sites.json`):** **`10`** (`7` documented/IAEA-known solid + `3` unverified-interior/reported-only dashed incl. Pickaxe Mountain Grade C)
- **Combat Events & Exposure Zones (`data/combat_events_2026_2027.json`):** **`28`** solid documented events + **`11`** dashed Analytic Exposure Zones (`39` total)
- **CI Indicators (`data/ci_indicators.json`):** **`25`** · **Border Posture (`data/border_posture.json`):** **`17`** USBP sectors + **`1`** AK/Yukon seam · **Congress:** **`537`** · **Strategic Islands:** **`36`** · **Actors:** **`242`** · **Monitor Feed:** **`284`** · **Catalysts:** **`66`** · **Country Profiles:** `55` · **Supply Chain:** `45` · **Innovation:** `54` · **Sources:** `258` · **Impact Points:** `9` · **Strike Waves:** `4` · **Dossier Timelines:** `4` · **U.S. Bases:** `81` · **Defense Budgets:** `48` (`$2,746.81B USD`, `0` nulls) · **Unified Hub:** `497` · **Archive:** `68`.

## Untouched Guardrailed Files
- `README.md`, `apps-script/Code.gs`, `.github/workflows/sync-snapshot.yml`

## Active Merge-Conflict Surfaces
- `js/sitemap.js`, `index.html`, `js/app.js`, `js/renderers.js`, `css/styles.css`, `js/dossiers.js`, `js/v2views.js`, `data/dossiers/us-iran.json`, `data/combat_events_2026_2027.json`, `data/snapshot.json`, `js/tactical_map.js`, `data/dossiers/index.json`, `data/dossiers/israel-iran.json`, `data/dossiers/iran-nuclear.json`, `data/risk_matrix.json`, `js/risk_matrix.js`, `js/airspace_monitor.js`, `js/exposure_graph.js`, `data/impact_points.json`, `SYNC_STATE.md`

## Verification Checks Run (Pre-Push)
- **JS Syntax Check:** `node --input-type=module --check` on all `31` `js/*.js` files (incl. `js/sitemap.js`) — **PASSED (`0` errors)**.
- **JSON Validation:** All `22` `data/*.json` & `data/dossiers/*.json` files parsed cleanly (`0` errors); `meta.spreadsheetId` verified as `<YOUR_PRIVATE_SHEET_ID>` — **PASSED**.
- **Cache-Busters:** `0` leftover older refs (all `99` normalized to `?v=3.0b8`) — **PASSED**.
- **OPSEC & Guardrails:** `0` OPSEC hits; `README.md`, `apps-script/Code.gs`, `.github/workflows/sync-snapshot.yml` untouched — **PASSED**.

## Recent Sync Log
- `3419499` (2027-01-01) — `fix(dossier): use keyless OSM dark-filtered basemap in SC-03 inset (replace CARTO API-key tiles)`
- `90d1481` (2027-01-01) — `feat(dossier): v3.0-beta.7 SC-03 multi-city THEATER inset, Theater Target Tally & Standing Fiscal Layer (ARC-088)`
- `5cd7f1d` (2027-01-01) — `feat(dossier): v3.0-beta.6 SC-03 SAT EVENT INSET, deep sections & Live ADS-B/AIS toggle (ARC-087)`
- `5ec6f79` (2027-01-01) — `feat(nuclear): v3.0-beta.5 Iranian nuclear sites layer, IRAN-NUC dossier & Pickaxe Mtn watch (ARC-086)`
- `c54834a` (2027-01-01) — `feat(model): v3.0-beta.4 72-hr pre-kinetic lead indicator engine & backtest (ARC-085)`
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
