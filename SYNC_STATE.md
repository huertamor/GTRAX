# GTRAX Sync State

Public-safe synchronization ledger between the GTRAX live repository and handoff patches.  
**Classification:** `UNCLASSIFIED // OSINT` · Zero secrets, private Sheet IDs, or personal contact data stored here.

- **Last Synced Commit:** `5cd7f1d` (`feat(dossier): v3.0-beta.6 SC-03 SAT EVENT INSET, deep sections & Live ADS-B/AIS toggle (ARC-087)`; base for `v3.0-beta.7` merged overlay)
- **Patch Version:** `GTRAX-v3.0-beta.7-sc03-multicity-fiscal-patch.zip` (cumulative, superseding `v2.57`–`v3.0-beta.6`; **SC-03 Full THEATER Multi-City Inset (`39` pins, `7` zones)**, **4-Category Clickable Theater Target Tally**, **Standing Fiscal, Cost & Contracting Layer**, **Clean `Grade B2` Header**; `?v=3.0b7` cache-busters normalized repo-wide)
- **Verified Base Commit:** `5cd7f1d` (ahead of `5ec6f79` / `c54834a` / `6e51a9e` / `66aeeb7` / `6728627` / `7470f4b` / `e3a2eb2` / `77f4014` / `a088aea` / `9d6baf4` / `4b82ab1` / `cfb1d4b` / `8e725ab` / `75e4581` / `37c72c5` / `505266d` / `b13b6eb` / `592b427` / `45aebba` / `4a577ce` / `842db62` / `78915ef` / `0e2e91b` / `7f547bd` / `6a32839` / `061b11c` / `e5fcdd7`)
- **Latest Archive Revision:** `ARC-088` (internal build `v3.0-beta.7`; client-facing header stays clean `v3.0`)
- **Data Vintage:** Snapshot `2027-01-02T04:10:00Z` · `020410Z JAN 27` (`20:10 PT, Jan 1`, merged over `5cd7f1d` / `5ec6f79` / `c54834a` / `6e51a9e` / `66aeeb7` sync) · Budgets `SIPRI Apr 2026 / NATO 2026 / IISS 2026 / 2026 DoW China Military Power Report`
- **Last Updated (UTC):** `2027-01-02T04:13:00Z` (`020413Z JAN 27`)
- **Live Site:** https://huertamor.github.io/GTRAX/

## Changes Shipped in `v3.0-beta.7` (`ARC-088`)
- **Clean Overwrite of `js/dossiers.js` & `js/v2views.js`:** Eliminated any stale `ADM B2` header badge (normalized to `Grade B2` / `Grade`) and any permanent oversized tooltip; defaulted `SC-03` `SAT EVENT INSET` to full **THEATER** multi-city view (`[[23.0, 34.0], [39.0, 61.0]]`) with `SITE` zoom toggle, `LBL` compact single-line city label toggle, MIL-STD solid (Grade A/B) vs. dashed amber (Grade C/D) pins, compact click popups only, and tile-seam mitigation (`fadeAnimation: false`, `updateWhenZooming: false`, `crossOrigin: true`).
- **Expanded `data/dossiers/us-iran.json` (`39` clickable pins, `7` strikeZones) & Theater Target Tally:**
  - **Iran Confirmed (A/B — `19`):** Tehran (`≥21` blasts), Farsi Island (`GBU-43/B MOAB`, CENTCOM confirmed), Mashhad, Isfahan, Karaj, Qom, Tabriz, Khorramabad, Hamadan, Ilam, Qazvin, Marivan, Khomein, Mamuniyeh, Ahvaz, Dezful, Andimeshk, Natanz, Minab.
  - **Nuclear / Hormuz (C Unv. — `3`):** Pickaxe Mountain, Fordow, Strait of Hormuz mine claims (Grade C dashed).
  - **Regional Observed (A/B — `11`):** Baghdad, Karbala, Dubai blasts & shelter alert, Amman airspace breaches, Tel Aviv & Jerusalem 7th+ wave, Saudi/UAE/Kuwait intercepts, Sohar 9nm & 10nm, PSAB.
  - **IRGC Claims (C–D Unv. — `6`):** IRGC Operation Clear Victory claims (Grade C–D dashed).
  - Clickable 4-category **Theater Target Tally** strip beneath the inset map pans & opens the selected site's popup.
- **Standing Fiscal, Cost & Contracting Layer (`fiscalLayer` in `us-iran.json` + `js/dossiers.js`):** Tracks `$0` FY26/27 dedicated appropriation (`CR P.L. 119-103`), `$87.6B` White House supplemental (`$67.1B` DoW), `$40B` Hegseth munitions ask, CBO `$38B` / Lead IG `$46.6B` / Pentagon `$48.3B`, interceptor unit costs (`$4M`/`$12M`/`$28M`), F-47 cost-plus shift, `Operation Epic Fury (Resumed)` naming, WSJ Cuba contingency note, and Jan 3 Hill push.
- **Updated Datasets (`data/combat_events_2026_2027.json`, `data/snapshot.json`, `index.html`):** Expanded `combat_events_2026_2027.json` to **`28`** documented events + **`11`** dashed exposure zones; merged `MF-ARC088-MOAB`, `MF-ARC088-SPILL`, `MF-ARC088-FISC`, `MF-ARC088-CUBA` (`monitorFeed: 284`) and `CAT-HILL-0103` (`catalysts: 66`) into `data/snapshot.json` (`meta.spreadsheetId` redacted); updated `index.html` (`v3.0-beta.7` / `ARC-088`) and normalized all `97` cache-buster refs to `?v=3.0b7` (`0` stale refs).

## Preserved `v2.57`–`v3.0-beta.7` Dataset Snapshot Counts
- **Backing Tabs:** `13` (private Google Sheet; `meta.spreadsheetId` strictly redacted as `<YOUR_PRIVATE_SHEET_ID>`)
- **Scenarios / Risk Matrix:** **`25`** (`SC-01`–`SC-25`, built dossiers: `SC-03`, `SC-13`, `SC-23`, `SC-24`, `SC-25` + standalone `IRAN-NUC`)
- **Dossier Inset Geo Coverage:** `us-iran.json` (`39` pins / `7` strikeZones / `4` tally groups / `fiscalLayer`), `israel-iran.json` (`7` pins / `1` strikeZone), `iran-nuclear.json` (`10` pins / `1` strikeZone)
- **Iran Nuclear Sites (`data/iran_nuclear_sites.json`):** **`10`** (`7` documented/IAEA-known solid + `3` unverified-interior/reported-only dashed incl. Pickaxe Mountain Grade C)
- **Combat Events & Exposure Zones (`data/combat_events_2026_2027.json`):** **`28`** solid documented events + **`11`** dashed Analytic Exposure Zones (`39` total)
- **CI Indicators (`data/ci_indicators.json`):** **`25`** · **Border Posture (`data/border_posture.json`):** **`17`** USBP sectors + **`1`** AK/Yukon seam · **Congress:** **`537`** · **Strategic Islands:** **`36`** · **Actors:** **`242`** · **Monitor Feed:** **`284`** · **Catalysts:** **`66`** · **Country Profiles:** `55` · **Supply Chain:** `45` · **Innovation:** `54` · **Sources:** `258` · **Impact Points:** `9` · **Strike Waves:** `4` · **Dossier Timelines:** `4` · **U.S. Bases:** `81` · **Defense Budgets:** `48` (`$2,746.81B USD`, `0` nulls) · **Unified Hub:** `497` · **Archive:** `68`.

## Untouched Guardrailed Files
- `README.md`, `apps-script/Code.gs`, `.github/workflows/sync-snapshot.yml`

## Active Merge-Conflict Surfaces
- `js/dossiers.js`, `js/v2views.js`, `data/dossiers/us-iran.json`, `data/combat_events_2026_2027.json`, `data/snapshot.json`, `index.html`, `js/tactical_map.js`, `data/dossiers/index.json`, `data/dossiers/israel-iran.json`, `data/dossiers/iran-nuclear.json`, `data/risk_matrix.json`, `js/risk_matrix.js`, `css/styles.css`, `js/app.js`, `js/airspace_monitor.js`, `js/exposure_graph.js`, `js/renderers.js`, `data/impact_points.json`, `SYNC_STATE.md`
- **Conflict-free standalone files:** `data/iran_nuclear_sites.json`, `data/iran_econ_stats.json`, `data/ci_indicators.json`, `data/border_posture.json`, `data/dossiers/border-posture.json`, `data/congress_members.json`, `js/congress.js`, `data/strike_waves.json`, `data/dossier_timelines.json`, `data/us_bases.json`, `js/coords.js`

## Verification Checks Run (Pre-Push)
- **Inset & Fiscal Schema Check:** Confirmed `us-iran.json` (`39` pins / `7` strikeZones / `aoBounds [[23.0, 34.0], [39.0, 61.0]]` / `defaultView: "theater"` / `fiscalLayer`), `combat_events_2026_2027.json` (`28` events / `11` zones).
- **JS Syntax Check:** `node --input-type=module --check` on all `30` `js/*.js` files — **PASSED (`0` errors)**.
- **JSON Validation:** All `22` `data/*.json` & `data/dossiers/*.json` files parsed cleanly (`0` errors); `meta.spreadsheetId` verified as `<YOUR_PRIVATE_SHEET_ID>` — **PASSED**.
- **Cache-Busters:** `0` leftover older refs (all `97` normalized to `?v=3.0b7`) — **PASSED**.
- **OPSEC & Guardrails:** `0` OPSEC hits; `README.md`, `apps-script/Code.gs`, `.github/workflows/sync-snapshot.yml` untouched — **PASSED**.

## Recent Sync Log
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
