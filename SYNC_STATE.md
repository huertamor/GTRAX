# GTRAX Sync State

Public-safe synchronization ledger between the GTRAX live repository and handoff patches.  
**Classification:** `UNCLASSIFIED // OSINT` · Zero secrets, private Sheet IDs, or personal contact data stored here.

- **Last Synced Commit:** `45aebba` (`chore(data): sync GTRAX 13-tab snapshot`; base for `ARC-075` / `v2.61` overlay)
- **Patch Version:** `GTRAX-v2.61-silvus-emso-patch.zip` (cumulative on top of `v2.60`, `v2.59`, `v2.58`, `v2.57`; `?v=2.61` cache-busters normalized repo-wide across 21 files)
- **Verified Base Commit:** `45aebba` (`chore(data): sync GTRAX 13-tab snapshot`; ahead of `4a577ce` / `842db62` / `78915ef` / `0e2e91b` / `7f547bd` / `6a32839` / `061b11c` / `e5fcdd7`)
- **Latest Archive Revision:** `ARC-075` (`v2.61` `INN-54` Silvus/RFeye EMSO + `SC-M44` MSI↔Rheinmetall Exposure Graph link, on top of `v2.60` Strike Vectors, `v2.59` Timelines, `v2.58` U.S. Bases, Workspace Rework & `z17–19` Insets, `v2.57` Dominance Patch)
- **Data Vintage:** Snapshot `2026-12-31T00:30:36Z` (merged `INN-54` & `SC-M44` `2026-12-30T19:43:00Z`) · Silvus/Rheinmetall `Oct 30 / Nov 3, 2026` · Strike Waves `2026-12-30T17:10:00Z` · Budgets `SIPRI Apr 2026 / NATO 2026 / IISS 2026 / 2026 DoW China Military Power Report`
- **Last Updated (UTC):** `2026-12-31T03:48:00Z` (`310348Z DEC 26`)
- **Live Site:** https://huertamor.github.io/GTRAX/

## Dataset Snapshot Counts
- **Backing Tabs:** `13` (private Google Sheet; `meta.spreadsheetId` strictly redacted as `<YOUR_PRIVATE_SHEET_ID>`)
- **Innovation Portfolio (`innovationPortfolio`):** `54` entries (`INN-01`–`INN-54`; preserved `INN-52`/`INN-53` from `45aebba` sync + added **`INN-54`**: Silvus Technologies / Motorola Solutions `NYSE: MSI` + CRFS/RFeye rebranded Nov 3, 2026; StreamCaster MINI 5200 MANET radio & FASST 6000 / RFeye passive RF sensors, throughput/node counts labeled explicitly as **vendor specs**)
- **Exposure Graph / Supply Chain (`supplyChain`):** `44` nodes (`SC-M01`–`SC-M44`; added **`SC-M44`** MSI – Silvus/RFeye ↔ Rheinmetall Air Defence `Skynex / Skymaster` passive RF REMP integration, Oct 30, 2026 agreement, linked to NATO/EU air-defense & counter-UAS modernization catalysts; `CORRELATION ≠ CAUSATION`)
- **Strike Waves, Vectors & Infra Links (`data/strike_waves.json`):** `4` waves (`Wave 1`, `Wave 2`, `Wave 3`, `Retaliation`) · `6` curved corridor arcs (`SOLID` = `Documented`, `DASHED` = `Corroborated Inference` / `Unverified Claim`) · `2` defender CAP/patrol zones · `4` cascading infra links
- **Structured Dossier Timelines (`data/dossier_timelines.json`):** `4` active dossier timelines totaling `13` verified chronological events
- **Precision Target / Impact Points (`data/impact_points.json` + `js/coords.js`):** `7` unclassified confidence-graded points with interactive `z17–19` Esri Satellite / CARTO Dark inset mini-maps
- **U.S. Military Bases (`data/us_bases.json`):** `81` major unclassified installations (`40` CONUS + `41` OCONUS) across all `7` branches & `6` COCOMs
- **Global Defense Budgets (`defenseBudgets`):** `48` tracked countries (`37` Verified Official + `11` Est. / Opaque or Independent; `0` nulls; **`$2,746.81B USD`**)
- **Weekday Monitor Feed:** `231` alerts · **Unified Hub:** `497` · **Catalysts:** `56` · **Archive:** `68` · **Forecasts:** `14`

## Added / Modified Files in `v2.61` (`ARC-075`)
- `data/snapshot.json` (**MERGED** — preserved newer `45aebba` 13-tab sync snapshot from `2026-12-31T00:30:36Z` incl. `INN-52`/`INN-53`, `archive=68`, `monitorFeed=231`, `catalysts=56`, and `48` `defenseBudgets`; merged `INN-54` into `innovationPortfolio` [`54` total] and `SC-M44` into `supplyChain` [`44` total]; `meta.spreadsheetId` redacted)
- `js/exposure_graph.js` (added `EMSO / C-UAS` filter pill, `SC-M44` rule tag, `Trace SC-M44 ⌖` jump, vendor-spec note & verified source links, and MSI – Silvus/RFeye ↔ Rheinmetall Air Defence callout strip; `?v=2.61`)
- `js/dossiers.js` (**MERGED** — preserved `6a32839` resizable scenario dossier workspace & satellite event inset rework; bumped `?v=2.60` → `?v=2.61`)
- `data/strike_waves.json`, `data/dossier_timelines.json`, `data/us_bases.json`, `data/impact_points.json`, `js/coords.js` (**preserved from `v2.58`–`v2.60`**)
- `index.html`, `js/tactical_map.js`, `js/v2views.js`, `js/markets_directory.js`, and all remaining `js/*.js` modules (cache-busters normalized to `?v=2.61`)
- `SYNC_STATE.md` (updated ledger for `v2.61` / `ARC-075`)

## Untouched Guardrailed Files
- `README.md` (canonical creator attribution preserved)
- `apps-script/Code.gs` (untouched)
- `.github/workflows/sync-snapshot.yml` (untouched)

## Active Merge-Conflict Surfaces
- `data/snapshot.json` (preserve enriched `48` `defenseBudgets`, `INN-54`, `SC-M44`, & COP keys during hourly sync)
- `js/exposure_graph.js` (`EMSO / C-UAS` filter + `SC-M44` callout)
- `js/tactical_map.js` (Strike Vectors + Infra Links + U.S. Bases + Impact Points)
- `js/v2views.js` (Strike Sequencing + Event Timelines + `z17–19` insets + `v2.57` features)
- `js/dossiers.js` & `css/styles.css` (Scenario dossier workspace rework from `6a32839`)
- `index.html` (`?v=2.61` bump) & `SYNC_STATE.md`
- **Conflict-free standalone files:** `data/strike_waves.json`, `data/dossier_timelines.json`, `data/us_bases.json`, `data/impact_points.json`, `js/coords.js`

## Verification Checks Run (Pre-Push)
- **JS Syntax Check:** `node --input-type=module --check` on all `29` `js/*.js` files — **PASSED (`0` errors)**.
- **JSON Validation:** `data/snapshot.json` (`INN-54` present in `innovationPortfolio` [`54` total: `INN-01`–`INN-54`], `SC-M44` present in `supplyChain` [`44` total: `SC-M01`–`SC-M44`], `defenseBudgets: 48`, `0` nulls, `meta.spreadsheetId` redacted) — **PASSED**.
- **Cache-Busters:** `0` leftover `?v=2.50`–`2.60` refs across `index.html`, `js/`, and `css/` (`89` refs bumped to `?v=2.61`) — **PASSED**.
- **OPSEC Regex Scan:** `0` hits for secrets, private Sheet IDs, or personal emails in `git diff` — **PASSED**.
- **Canonical Guardrails:** `README.md`, `apps-script/Code.gs`, `.github/workflows/sync-snapshot.yml` untouched — **PASSED**.

## Recent Sync Log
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
