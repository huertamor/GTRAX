# GTRAX Sync State

Public-safe synchronization ledger between the GTRAX live repository and handoff patches.  
**Classification:** `UNCLASSIFIED // OSINT` · Zero secrets, private Sheet IDs, or personal contact data stored here.

- **Last Synced Commit:** `9d6baf4` (`chore(osint): automated sweep update` over `4b82ab1` `v3.0-alpha.2`; base for `v3.0-alpha.3` merged overlay)
- **Patch Version:** `GTRAX-v3.0-alpha.3-border-posture-patch.zip` (cumulative, superseding `v2.57`–`v3.0-alpha.2`; **Layer 1 Homeland Border Posture** + **SC-24/SC-25** + **Configurable Secondary Clock TZ**; `?v=3.0a3` cache-busters normalized repo-wide)
- **Verified Base Commit:** `9d6baf4` (ahead of `4b82ab1` / `cfb1d4b` / `8e725ab` / `75e4581` / `37c72c5` / `505266d` / `b13b6eb` / `592b427` / `45aebba` / `4a577ce` / `842db62` / `78915ef` / `0e2e91b` / `7f547bd` / `6a32839` / `061b11c` / `e5fcdd7`)
- **Latest Archive Revision:** `ARC-080` (`v3.0-alpha.3` Border Posture Layer & Dossier + SC-24/SC-25 + Secondary Clock TZ on top of `v3.0-alpha.2` mobile sizing & Scenarios reorder, `v3.0-alpha.1` mobile hotfix, `v3.0-alpha` Phase 1 tokens, `6a32839` dossier workspace & `45aebba`/`37c72c5` 13-tab sync baseline)
- **Data Vintage:** Snapshot `2027-01-01T16:05:00Z` (merged over `37c72c5`/`45aebba` sync) · `PDB-2026-12-31` · Budgets `SIPRI Apr 2026 / NATO 2026 / IISS 2026 / 2026 DoW China Military Power Report`
- **Last Updated (UTC):** `2027-01-01T16:10:00Z` (`011610Z JAN 27`)
- **Live Site:** https://huertamor.github.io/GTRAX/

## Changes Shipped in `v3.0-alpha.3` (`ARC-080`)
- **`data/border_posture.json` (New Standalone Layer):** Exhaustive Layer 1 Homeland dataset covering all **9 Southern Border USBP sectors**, **8 Northern Border USBP sectors**, **1 Alaska/Yukon NORAD seam**, **6 energy/rail/pipeline chokepoints** (Enbridge Line 5, Keystone/Mainline, Eagle Pass Rail Bridge, Laredo International Rail Bridge, Ambassador/Gordie Howe, Alcan/Yukon), **7 documented Smart Wall / AST / RVSS / NII / seam corridor segments** (solid = documented, dashed = approximate corridor), **8 cross-linked `us_bases.json` nodes** (zero duplicate pins), **5 DHS/CBP procurement frameworks** (`$1.5B` C-UAS IDIQ, `$440.7M` Biometric Capture Device GWAC, Smart Wall, AST/RVSS, NII), and **6 public live feed definitions**. Aggregate staffing only; zero individual personnel telemetry.
- **`js/tactical_map.js`:** Added opt-in **`BORDER POSTURE`** toggle layer (`borderPosture`), filter bar (`ALL | SOUTH | NORTH | ALASKA | CHOKEPOINTS`), unclassified MIL-STD-2525D/E markers, solid vs. dashed corridor polylines, CBP BWT / FAA TFR popup links, and direct **`Dossier →`** trigger.
- **`js/airspace_monitor.js`:** Added **`BORDER_GOV_PREFIX_RE = /^(CBP|OMA|TROY|DHS)/i`** and included it in `MIL_GOV_PREFIX_RE` so broadcasting DHS/CBP AMO transponders highlight in live `adsb.lol` sweeps.
- **`data/dossiers/border-posture.json` & `data/dossiers/index.json`:** Dedicated Border Posture Dossier linked to both **`SC-24`** and **`SC-25`** (North vs. South comparison, all 17 USBP sectors + Alaska seam, live feed controls/OPSEC, aggregate force posture, and procurement tracker).
- **`data/risk_matrix.json` & `data/snapshot.json` (MERGED):** Added **`SC-24` — U.S. Southern Border Security, Cartel / C-UAS & Fentanyl Posture** (`76/100`) and **`SC-25` — U.S. Northern Border Asymmetric, Infrastructure & Tariff Friction** (`64/100`), bringing total scenarios to **`25`**, plus Dec 31 `latestShift` updates on 7 core scenarios and IMEC catalyst/monitor entries while preserving all `45aebba`/`37c72c5` synced counts.
- **`js/v2views.js` & `js/risk_matrix.js` (MERGED):** Risk Calculus Matrix placed on **TOP** of Scenarios tab with Scenario Cards underneath (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3`, `.gt-table-scroll`), while preserving `4b82ab1` Countries 2-column mobile filter grid.
- **`index.html` & `js/app.js` (Additional Clock Time Zone):** Kept `UTC` + `PT` readout and added compact user-configurable secondary theater timezone selector (`#header-tz-select`, persisted in `localStorage` under `gtrax_secondary_tz`).
- **Preserved `4b82ab1` & `6a32839` UI Work:** Kept `css/styles.css` (sticky first-column fix, uniform `32px` mobile header/pills, `6a32839` `.dossier-*` workspace rules), `js/dossiers.js` (`6a32839` resizable dossier workspace), `js/renderers.js` (Power Players 2-col filter grid + `min-w-[145px]` Company header), and `js/utils.js` (single-line `alignBadge`/`biasBadge`).
- **Cache-Busters & Version:** Updated header/footer label to `v3.0-alpha.3 · ARC-080` and normalized all cache-buster refs to `?v=3.0a3`.

## Preserved `v2.57`–`v3.0-alpha.3` Dataset Snapshot Counts
- **Backing Tabs:** `13` (private Google Sheet; `meta.spreadsheetId` strictly redacted as `<YOUR_PRIVATE_SHEET_ID>`)
- **Scenarios / Risk Matrix:** **`25`** (`SC-01`–`SC-25`, incl. built `SC-23`, `SC-24`, `SC-25`)
- **Border Posture Layer (`data/border_posture.json`):** **`17`** USBP sectors (`9` South, `8` North) + **`1`** AK/Yukon NORAD seam + **`6`** chokepoints + **`7`** corridor segments
- **Sitting U.S. Congress Registry:** **`537`** members · **Strategic Islands:** **`36`** (`IS-01`–`IS-36`) · **Actors / Power Players:** **`242`** (incl. Stephen Feinberg) · **Monitor Feed:** **`258`** · **Catalysts:** **`60`** · **Country Profiles:** `55` · **Supply Chain:** `45` (`SC-M44`, `SC-M45`) · **Innovation Portfolio:** `54` (`INN-54`) · **Sources:** `258` · **Impact Points:** `9` · **Strike Waves:** `4` · **Dossier Timelines:** `4` · **U.S. Bases:** `81` · **Defense Budgets:** `48` (`$2,746.81B USD`, `0` nulls) · **Unified Hub:** `497` · **Archive:** `68`.

## Untouched Guardrailed Files
- `README.md`, `apps-script/Code.gs`, `.github/workflows/sync-snapshot.yml`

## Active Merge-Conflict Surfaces
- `js/tactical_map.js`, `js/airspace_monitor.js`, `js/app.js`, `index.html`, `data/risk_matrix.json`, `data/snapshot.json`, `data/dossiers/index.json`, `js/risk_matrix.js`, `js/v2views.js`, `css/styles.css`, `js/exposure_graph.js`, `js/renderers.js`, `js/dossiers.js`, `data/impact_points.json`, `SYNC_STATE.md`
- **Conflict-free standalone files:** `data/border_posture.json`, `data/dossiers/border-posture.json`, `data/congress_members.json`, `data/strike_waves.json`, `data/dossier_timelines.json`, `data/us_bases.json`, `js/coords.js`

## Verification Checks Run (Pre-Push)
- **JS Syntax Check:** `node --input-type=module --check` on all `30` `js/*.js` files — **PASSED (`0` errors)**.
- **JSON Validation:** All `data/*.json` & `data/dossiers/*.json` files parsed cleanly (`0` errors); `meta.spreadsheetId` verified as `<YOUR_PRIVATE_SHEET_ID>` — **PASSED**.
- **Cache-Busters:** `0` leftover `?v=2.50`–`3.0a2` refs (all normalized to `?v=3.0a3`) — **PASSED**.
- **OPSEC & Guardrails:** `0` OPSEC hits; `README.md`, `apps-script/Code.gs`, `.github/workflows/sync-snapshot.yml` untouched — **PASSED**.

## Recent Sync Log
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
