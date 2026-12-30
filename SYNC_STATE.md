# GTRAX Sync State

Public-safe synchronization ledger between the GTRAX live repository and handoff patches.  
**Classification:** `UNCLASSIFIED // OSINT` · Zero secrets, private Sheet IDs, or personal contact data stored here.

- **Last Synced Commit:** `0e2e91b` (`chore(data): sync GTRAX 13-tab snapshot`; base for `ARC-074` / `v2.60` overlay)
- **Patch Version:** `GTRAX-v2.60-strike-vectors-patch.zip` (cumulative on top of `v2.59`, `v2.58`, `v2.57`; `?v=2.60` cache-busters normalized repo-wide across 21 files)
- **Verified Base Commit:** `0e2e91b` (`chore(data): sync GTRAX 13-tab snapshot`; ahead of `53ad997` / `bf0369f` / `7f547bd` / `6a32839` / `061b11c` / `e5fcdd7`)
- **Latest Archive Revision:** `ARC-074` (`v2.60` Multi-Wave Strike Vectors & Cascading Infra Links + `v2.59` Timelines + `v2.58` U.S. Bases, Workspace Rework & `z17–19` Insets + `v2.57` Dominance Patch)
- **Data Vintage:** Snapshot `2026-12-30T10:54:09Z` · Strike Waves & Infra Links `2026-12-30T17:10:00Z` · Budgets `SIPRI Apr 2026 / NATO 2026 / IISS 2026 / 2026 DoW China Military Power Report` · U.S. Bases & Timelines `2026-12-30T05:31:00Z`
- **Last Updated (UTC):** `2026-12-30T17:46:00Z` (`301746Z DEC 26`)
- **Live Site:** https://huertamor.github.io/GTRAX/

## Dataset Snapshot Counts
- **Backing Tabs:** `13` (private Google Sheet; `meta.spreadsheetId` strictly redacted as `<YOUR_PRIVATE_SHEET_ID>`)
- **Strike Waves, Vectors & Infra Links (`data/strike_waves.json` — NEW standalone file):** `4` waves (`Wave 1`, `Wave 2`, `Wave 3`, `Retaliation`) for Dec 29–30 Ukraine Pre-Truce Operation (`55` missiles, `350` drones / `280` jet Shahed, `10` outage regions, `700-for-700` POW swap) · `6` curved origin-to-target corridor arcs (`SOLID` = `Documented`, `DASHED` = `Corroborated Inference` / `Unverified Claim`) · `2` defender CAP/patrol zones · `4` cascading infrastructure links (`DEGRADED` / `SEVERED / OUTAGE` / `UNVERIFIED`, tagged `CORRELATION ≠ CAUSATION`).
- **Structured Dossier Timelines (`data/dossier_timelines.json`):** `4` active dossier timelines (`SC-23` Cuba/Havana, `SC-03` Hormuz/Iran, `SC-04` Ukraine/Kyiv, `DoW / AI & Critical Minerals`) totaling `13` verified chronological events.
- **Precision Target / Impact Points (`data/impact_points.json` + `js/coords.js`):** `7` unclassified confidence-graded points with interactive `z17–19` Esri Satellite / CARTO Dark inset mini-maps.
- **U.S. Military Bases (`data/us_bases.json`):** `81` major unclassified installations (`40` CONUS + `41` OCONUS) across all `7` branches & `6` COCOMs.
- **Global Defense Budgets (`defenseBudgets`):** `48` tracked countries (`37` Verified Official + `11` Est. / Opaque or Independent; `0` nulls; **`$2,746.81B USD`**).
- **Country Profiles (`CP-01`–`CP-55`):** `55/55` enriched (`GTRAX Country Profile Baseline` UI relabeling complete; legacy JSON keys preserved for backward compatibility).
- **Weekday Monitor Feed:** `201` alerts · **Unified Hub:** `497` · **Catalysts:** `50` · **Archive:** `67` · **Forecasts:** `14` (truthful `Accuracy & Resolution Scoreboard`).
- **Strategic Chokepoints (`copChokepoints`):** `7` · **Diplomatic Alerts (`copDiplomaticAlerts`):** `6` · **Supply-Chain Geo (`copSupplyChainGeo`):** `43/43` (`SC-M01`–`SC-M43`).
- **Reference Overlays (`copReferenceOverlays`):** `4` opt-in public-domain overlays (`NGA`, `NOAA HMS`, `FAA`, `DoD MIRTA CC BY 4.0`) + `adsb.lol` (`ODbL 1.0`).
- **Macro Baselines (`macroBaselines`):** `37` states.

## Added / Modified Files in `v2.60` (`ARC-074`)
- `data/strike_waves.json` (**NEW** — multi-wave sequencing, staging-to-target corridor arcs, CAP patrol zones, and cascading infra links with `ARC-050`/`ARC-051` sourcing separation)
- `js/tactical_map.js` (added toggleable `STRIKE VECTORS 6` & `INFRA LINKS 4` layers defaulted OFF, curved Bézier arcs, solid vs. dashed evidence styling, CAP zones, `window.__gtraxSetStrikeWaveFilter`, plus `US BASES 81` & `IMPACT PTS 7` layers; `?v=2.60`)
- `js/v2views.js` (added **Multi-Wave Strike Sequencing** panel & filter bar `All Waves | Wave 1 | Wave 2 | Wave 3 | Retaliation` w/ `Plot Vectors on COP ⌖` and unverified Russian MoD counter-claim callout boxes, plus Event Timelines, `z17–19` insets, 48-country budgets, exposure graph, threat dossiers, and forecast scoreboard; `?v=2.60`)
- `js/dossiers.js` (**MERGED** — preserved `6a32839` resizable scenario dossier workspace & satellite event inset rework; bumped `?v=2.59` → `?v=2.60`)
- `data/snapshot.json` (**PRESERVED** — kept newer `0e2e91b` 13-tab sync snapshot from `2026-12-30T10:54:09Z` with `48` `defenseBudgets` totaling `$2,746.81B USD`, `0` nulls, `ARC-072`, `monitorFeed=201`, `unifiedHub=497`, `catalysts=50`, redacted `spreadsheetId`, and all enriched COP keys)
- `index.html` and remaining `js/*.js` modules (all cache-busters normalized to `?v=2.60`)
- `SYNC_STATE.md` (updated ledger for `v2.60` / `ARC-074`)

## Untouched Guardrailed Files
- `README.md` (canonical creator attribution preserved)
- `apps-script/Code.gs` (untouched)
- `.github/workflows/sync-snapshot.yml` (untouched)

## Active Merge-Conflict Surfaces
- `js/tactical_map.js` (Strike Vectors + Infra Links + U.S. Bases + Impact Points + zoom helpers)
- `js/v2views.js` (Strike Sequencing + Event Timelines + `z17–19` insets + `v2.57` features)
- `js/dossiers.js` & `css/styles.css` (Scenario dossier workspace rework from `6a32839`)
- `data/snapshot.json` (preserve enriched `48` `defenseBudgets` & COP keys during hourly sync)
- `index.html` (`?v=2.60` bump) & `SYNC_STATE.md`
- **Conflict-free standalone files:** `data/strike_waves.json`, `data/dossier_timelines.json`, `data/us_bases.json`, `data/impact_points.json`, `js/coords.js`, `js/exposure_graph.js`

## Verification Checks Run (Pre-Push)
- **JS Syntax Check:** `node --input-type=module --check` on all `js/*.js` files — **PASSED (`0` errors)**.
- **JSON Validation:** `data/strike_waves.json` (`4` waves, `6` vectors, `2` CAP zones, `4` infra links), `data/dossier_timelines.json`, `data/us_bases.json`, `data/impact_points.json`, `data/snapshot.json` — **PASSED**.
- **Layer Defaults & Styling:** `strikeVectors: false`, `infraLinks: false` (default OFF); solid (`dashArray: undefined`) for `Documented` vs dashed (`7 5` / `6 5`) for Inference/Unverified — **PASSED**.
- **Cache-Busters:** `0` leftover `?v=2.54`–`2.59` refs across `index.html`, `js/`, and `css/` — **PASSED**.
- **OPSEC Regex Scan:** `0` hits for secrets, private Sheet IDs, or personal emails in `git diff` and tracked files — **PASSED**.
- **Canonical Guardrails:** `README.md`, `apps-script/Code.gs`, `.github/workflows/sync-snapshot.yml` untouched — **PASSED**.

## Recent Sync Log
- `0e2e91b` (2026-12-30) — `chore(data): sync GTRAX 13-tab snapshot`
- `53ad997` (2026-12-30) — `chore(osint): automated sweep update`
- `bf0369f` (2026-12-30) — `chore(sync): update SYNC_STATE.md with 7f547bd`
- `7f547bd` (2026-12-30) — `feat(v2.59): add structured dossier event timelines (DTG/location/assets/confidence/jump) and cumulative v2.58+v2.57 patches`
- `6a32839` (2026-12-30) — `feat(ui): rework scenario dossier workspace & satellite event inset (v2.58)`
- `ed006ef` (2026-12-30) — `chore(sync): update SYNC_STATE.md with 061b11c`
- `061b11c` (2026-12-30) — `feat(v2.57): 48-country defense budgets chart (Log/Linear + hatched est), SC-M01-43 exposure graph, event-to-asset monitor, threat dossiers, forecast scoreboard & ?v=2.57 cleanup`
- `e5fcdd7` (2026-12-30) — `chore(sync): update SYNC_STATE.md with 2b27960`
