# GTRAX Sync State

Public-safe synchronization ledger between the GTRAX live repository and handoff patches.  
**Classification:** `UNCLASSIFIED // OSINT` · Zero secrets, private Sheet IDs, or personal contact data stored here.

- **Last Synced Commit:** `e3a2eb2` (`fix(cop): style borderPosture and tactical COP layer toggle pills (ARC-080)`; base for `v3.0-beta.1` merged overlay)
- **Patch Version:** `GTRAX-v3.0-beta.1-executive-patch.zip` (cumulative, superseding `v2.57`–`v3.0-alpha.4`; **Buyer-Ready Executive Brief**, Cross-Sector CI Layer, clean client-facing `v3.0` shell, `@media print` export, Jan 1 data sync; `?v=3.0b1` cache-busters normalized repo-wide)
- **Verified Base Commit:** `e3a2eb2` (ahead of `77f4014` / `a088aea` / `9d6baf4` / `4b82ab1` / `cfb1d4b` / `8e725ab` / `75e4581` / `37c72c5` / `505266d` / `b13b6eb` / `592b427` / `45aebba` / `4a577ce` / `842db62` / `78915ef` / `0e2e91b` / `7f547bd` / `6a32839` / `061b11c` / `e5fcdd7`)
- **Latest Archive Revision:** `ARC-082` (internal build `v3.0-beta.1`; client-facing header displays clean `v3.0`)
- **Data Vintage:** Snapshot `2027-01-01T18:50:00Z` · `011844Z JAN 27` (merged over `37c72c5`/`45aebba` sync) · Budgets `SIPRI Apr 2026 / NATO 2026 / IISS 2026 / 2026 DoW China Military Power Report`
- **Last Updated (UTC):** `2027-01-01T18:55:00Z` (`011855Z JAN 27`)
- **Live Site:** https://huertamor.github.io/GTRAX/

## Changes Shipped in `v3.0-beta.1` (`ARC-082`)
- **Executive Brief / "What Moved" Strip (`index.html`, `js/app.js`, `css/styles.css`):** Crisp top-of-page landing strip showing Top 3 Material Deltas (Cuba IC-briefing gap & severed ties; Refined copper 15%→30% tariff & `$6.09/lb` surge + Dec 31 naval awards `$210.9M` base; U.S.–Canada connected-vehicle advisory + Hormuz 2026 maritime tallies), Next Upcoming Catalysts (Jan 3 crude reopen, Tehran 5-FM summit & HaloPSA `BOD 26-04` deadline; Jan 15 battery comment deadline; Feb 2027 Gripen window), transparent freshness labels (`Snapshot: Jan 1, 2027 · 011844Z`), and one-click **Print / Export Brief** (`window.print()` with clean `@media print` stylesheet and readyState-safe handler).
- **Clean Client-Facing UI & Footer Disclosure (`index.html`, `js/sync.js`, `css/styles.css`):** Header displays clean `v3.0`; release details (`v3.0-beta.1`, `ARC-082`) tucked into `data-*` attributes and a collapsed `<details>` disclosure in `#footer-meta` (preserved across `updateSyncIndicator()` updates).
- **Cross-Sector Counterintelligence (CI) Layer (`data/ci_indicators.json`, `js/tactical_map.js`, `data/risk_matrix.json`, `js/risk_matrix.js`):** Added `25` CI indicators (`CI-01`–`CI-25`, Adversary/Proxy/Ally-Partner Friction separated), default-OFF `CI LAYER` toggle on Tactical Map (with `key -> k` fix on both `borderPosture` and `ciLayer`, `syncAllLayers()` hooks, and styled COP toggle/filter pills), and `ciExposure` (0–5) overlay across all 25 scenarios in the Risk-Calculus Matrix.
- **Jan 1 Data Sync (`data/snapshot.json`, MERGED):** Merged `+4` catalysts (`64` total: `CAT-J01-01`–`03`, `CAT-CI-01`) and `+8` monitor feed items (`266` total: `MF-J01-01`–`06` + archival/CI entries) onto the preserved `45aebba`/`37c72c5` synced baseline; `meta.spreadsheetId` redacted as `<YOUR_PRIVATE_SHEET_ID>`.
- **Preserved `4b82ab1` & `6a32839` UI Work:** Kept `css/styles.css` (sticky first-column fix, uniform `32px` mobile header/pills, `6a32839` `.dossier-*` workspace rules + appended `@media print`), `js/dossiers.js` (`6a32839` resizable dossier workspace), `js/renderers.js` (Power Players 2-col filter grid + `min-w-[145px]` Company header), `js/v2views.js` (Countries 2-col mobile filter grid + Scenarios Risk Matrix on top), and `js/utils.js` (single-line `alignBadge`/`biasBadge`).
- **Cache-Busters:** Normalized all cache-buster refs to `?v=3.0b1` (`0` stale refs).

## Preserved `v2.57`–`v3.0-beta.1` Dataset Snapshot Counts
- **Backing Tabs:** `13` (private Google Sheet; `meta.spreadsheetId` strictly redacted as `<YOUR_PRIVATE_SHEET_ID>`)
- **Scenarios / Risk Matrix:** **`25`** (`SC-01`–`SC-25`, incl. built `SC-23`, `SC-24`, `SC-25` + `ciExposure` 0–5 overlay)
- **CI Indicators (`data/ci_indicators.json`):** **`25`** (`CI-01`–`CI-25`, Adversary/Proxy/Ally-Partner Friction separated)
- **Border Posture (`data/border_posture.json`):** **`17`** USBP sectors (`9` South, `8` North) + **`1`** AK/Yukon seam · **`6`** chokepoints · **`7`** infrastructure segments
- **Sitting U.S. Congress Registry:** **`537`** · **Strategic Islands:** **`36`** (`IS-01`–`IS-36`) · **Actors / Power Players:** **`242`** · **Monitor Feed:** **`266`** · **Catalysts:** **`64`** · **Country Profiles:** `55` · **Supply Chain:** `45` (`SC-M44`, `SC-M45`) · **Innovation Portfolio:** `54` (`INN-54`) · **Sources:** `258` · **Impact Points:** `9` · **Strike Waves:** `4` · **Dossier Timelines:** `4` · **U.S. Bases:** `81` · **Defense Budgets:** `48` (`$2,746.81B USD`, `0` nulls) · **Unified Hub:** `497` · **Archive:** `68`.

## Untouched Guardrailed Files
- `README.md`, `apps-script/Code.gs`, `.github/workflows/sync-snapshot.yml`

## Active Merge-Conflict Surfaces
- `index.html`, `css/styles.css`, `js/app.js`, `js/sync.js`, `data/snapshot.json`, `js/tactical_map.js`, `js/risk_matrix.js`, `data/risk_matrix.json`, `js/airspace_monitor.js`, `data/dossiers/index.json`, `js/v2views.js`, `js/exposure_graph.js`, `js/renderers.js`, `js/dossiers.js`, `data/impact_points.json`, `SYNC_STATE.md`
- **Conflict-free standalone files:** `data/ci_indicators.json`, `data/border_posture.json`, `data/dossiers/border-posture.json`, `data/congress_members.json`, `data/strike_waves.json`, `data/dossier_timelines.json`, `data/us_bases.json`, `js/coords.js`

## Verification Checks Run (Pre-Push)
- **JS Syntax Check:** `node --input-type=module --check` on all `30` `js/*.js` files — **PASSED (`0` errors)**.
- **JSON Validation:** All `16` `data/*.json` & `data/dossiers/*.json` files parsed cleanly (`0` errors); `meta.spreadsheetId` verified as `<YOUR_PRIVATE_SHEET_ID>` — **PASSED**.
- **Cache-Busters:** `0` leftover `?v=2.50`–`3.0a4` refs (all normalized to `?v=3.0b1`) — **PASSED**.
- **OPSEC & Guardrails:** `0` OPSEC hits; `README.md`, `apps-script/Code.gs`, `.github/workflows/sync-snapshot.yml` untouched — **PASSED**.

## Recent Sync Log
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
