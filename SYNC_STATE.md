# GTRAX Sync State

Public-safe synchronization ledger between the GTRAX live repository and handoff patches.  
**Classification:** `UNCLASSIFIED // OSINT` · Zero secrets, private Sheet IDs, or personal contact data stored here.

- **Last Synced Commit:** `8e725ab` (`feat(ui): Phase 1 v3.0-alpha semantic tokens, 11px floor & clean shell (ARC-077)`; base for `v3.0-alpha.1` merged overlay)
- **Patch Version:** `GTRAX-v3.0-alpha.1-mobile-patch.zip` (cumulative, superseding `v2.57`–`v3.0-alpha`; **Mobile Responsiveness Hotfix** for `360px`–`430px` portrait phones; `?v=3.0a1` cache-busters normalized repo-wide)
- **Verified Base Commit:** `8e725ab` (ahead of `75e4581` / `37c72c5` / `505266d` / `b13b6eb` / `592b427` / `45aebba` / `4a577ce` / `842db62` / `78915ef` / `0e2e91b` / `7f547bd` / `6a32839` / `061b11c` / `e5fcdd7`)
- **Latest Archive Revision:** `ARC-078` (`v3.0-alpha.1` Mobile Hotfix on top of `v3.0-alpha` Phase 1 tokens & `v2.63` Congress/Actors/IS-01–36/Africa/Silvus + `6a32839` dossier workspace + `45aebba` 13-tab sync baseline)
- **Data Vintage:** Snapshot `2026-12-31T18:22:00Z` (preserved `37c72c5` / `45aebba` merged sync) · `PDB-2026-12-31` · Budgets `SIPRI Apr 2026 / NATO 2026 / IISS 2026 / 2026 DoW China Military Power Report`
- **Last Updated (UTC):** `2026-12-31T23:34:00Z` (`312334Z DEC 26`)
- **Live Site:** https://huertamor.github.io/GTRAX/

## Mobile Fixes Shipped in `v3.0-alpha.1` (`ARC-078`)
- **`css/styles.css` (MERGED):** Preserved `6a32839` `.dossier-*` workspace rules & `v3.0-alpha` Phase 1 tokens, and appended `.gt-table-scroll` (`overflow-x: auto; -webkit-overflow-scrolling: touch; max-width: 100%; overscroll-behavior-x: contain`), `.gt-scroll-strip`, `html, body { overflow-x: clip; max-width: 100%; }` preserving sticky headers, plus `@media (max-width: 640px)` rules for safe-area insets (`env(safe-area-inset-*)`), `min-height: 40px` touch targets on buttons/tabs/pills, single-row horizontal scroll strips for pill bars (`#v2-cp-continent-pills`, `#v2-cp-region-pills`, `#f-pp-super-pills`, `#lens-switcher`), `font-size: 16px` on inputs/selects/textareas (preventing iOS auto-zoom), full-width drawers (`#detail-drawer`, `#gtrax-dossier-drawer-root aside`, `#sync-modal > div`), and `60vh` / `min-height: 360px` mobile map sizing.
- **`js/exposure_graph.js`:** Fixed `min-w-[820px] grid-cols-4` blowout → **`grid-cols-1 md:grid-cols-4 md:min-w-[820px]`** so the 4-column Exposure Graph stacks vertically on phones `<768px`.
- **`js/congress.js`:** Fixed hardcoded `w-64` on `#cg-search` → `w-full sm:w-64`, added `flex-wrap` to search bar wrapper, and wrapped the 537-member table in `.gt-table-scroll`.
- **`js/v2views.js` & `js/renderers.js`:** Made `#v2-cp-search` & `#f-pp-search` `w-full sm:w-56` and wrapped wide tables (Country Profiles, Strategic Islands `IS-01`–`IS-36`, Power Players, Registries, Contracts/Catalysts, Forecast Audit, etc.) in `.gt-table-scroll`.
- **`js/dossiers.js` (MERGED):** Preserved `6a32839` resizable scenario dossier workspace & satellite event inset rework; bumped `?v=3.0a` → `?v=3.0a1`.
- **`index.html`:** Updated version label to `v3.0-alpha.1 · ARC-078` and bumped all CSS/JS refs to `?v=3.0a1`.

## Preserved `v2.57`–`v3.0-alpha` Dataset Snapshot Counts
- **Backing Tabs:** `13` (private Google Sheet; `meta.spreadsheetId` strictly redacted as `<YOUR_PRIVATE_SHEET_ID>`)
- **Sitting U.S. Congress Registry (`data/congress_members.json` + `js/congress.js`):** **`537`** members (`100` Sen, `431` voting Rep, `6` Del/RC; `272R / 262D / 3I`; `4` House vacancies; `536/537` FEC ID; `537/537` public bio)
- **Strategic Islands & Offshore Nodes (`geoTaxonomy.strategicIslandsAndOutliers`):** **`36`** (`IS-01`–`IS-36`) · **Actors / Power Players:** **`242`** (incl. Stephen Feinberg) · **Monitor Feed:** **`257`** · **Catalysts:** **`59`** · **Country Profiles:** `55` · **Supply Chain:** `45` (`SC-M44`, `SC-M45`) · **Innovation Portfolio:** `54` (`INN-54`) · **Impact Points:** `9` · **Strike Waves:** `4` (`6` vectors, `2` CAP zones, `4` infra links) · **Dossier Timelines:** `4` · **U.S. Bases:** `81` · **Defense Budgets:** `48` (`$2,746.81B USD`, `0` nulls) · **Unified Hub:** `497` · **Archive:** `68` · **Sources:** `258`.

## Untouched Guardrailed Files
- `README.md`, `apps-script/Code.gs`, `.github/workflows/sync-snapshot.yml`

## Active Merge-Conflict Surfaces
- `css/styles.css`, `index.html`, `js/exposure_graph.js`, `js/congress.js`, `js/v2views.js`, `js/renderers.js`, `js/dossiers.js`, `data/snapshot.json`, `js/tactical_map.js`, `data/impact_points.json`, `SYNC_STATE.md`
- **Conflict-free standalone files:** `data/congress_members.json`, `data/strike_waves.json`, `data/dossier_timelines.json`, `data/us_bases.json`, `js/coords.js`

## Verification Checks Run (Pre-Push)
- **JS Syntax Check:** `node --input-type=module --check` on all `30` `js/*.js` files — **PASSED (`0` errors)**.
- **Cache-Busters:** `0` leftover `?v=2.50`–`2.63` / `?v=3.0a` refs (`92` refs normalized to `?v=3.0a1`) — **PASSED**.
- **Mobile Fixes:** Exposure Graph stacks on `<768px` (`grid-cols-1 md:grid-cols-4 md:min-w-[820px]`), `#cg-search` is `w-full sm:w-64`, `.gt-table-scroll` wraps wide tables, `16px` input font-size & `40px` touch targets at `<=640px`, `.dossier-*` rules preserved — **PASSED**.
- **OPSEC & Guardrails:** `meta.spreadsheetId` = `<YOUR_PRIVATE_SHEET_ID>`, `0` OPSEC hits, `README.md`, `apps-script/Code.gs`, `.github/workflows/sync-snapshot.yml` untouched — **PASSED**.

## Recent Sync Log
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
