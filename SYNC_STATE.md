# GTRAX Sync State

Public-safe synchronization ledger between the GTRAX live repository and handoff patches.  
**Classification:** `UNCLASSIFIED // OSINT` · Zero secrets, private Sheet IDs, or personal contact data stored here.

- **Last Synced Commit:** `75e4581` (`chore(osint): automated sweep update` over `37c72c5` `v2.63`; base for `v3.0-alpha` merged overlay)
- **Patch Version:** `GTRAX-v3.0-alpha-ui-tokens-patch.zip` (cumulative, superseding `v2.57`–`v2.63`; **Phase 1: CSS Tokens & Global Shell Overhaul**; `?v=3.0a` cache-busters normalized repo-wide)
- **Verified Base Commit:** `75e4581` (ahead of `37c72c5` / `505266d` / `b13b6eb` / `592b427` / `45aebba` / `4a577ce` / `842db62` / `78915ef` / `0e2e91b` / `7f547bd` / `6a32839` / `061b11c` / `e5fcdd7`)
- **Latest Archive Revision:** `ARC-077` (`v3.0-alpha` Phase 1 semantic UI tokens, `11px` type floor & clean global shell on top of `v2.63` Congress/Actors/IS-01–36/Africa/Silvus + `6a32839` dossier workspace + `45aebba` 13-tab sync baseline)
- **Data Vintage:** Snapshot `2026-12-31T18:22:00Z` (preserved `37c72c5` / `45aebba` merged sync) · `PDB-2026-12-31` · Budgets `SIPRI Apr 2026 / NATO 2026 / IISS 2026 / 2026 DoW China Military Power Report`
- **Last Updated (UTC):** `2026-12-31T22:58:00Z` (`312258Z DEC 26`)
- **Live Site:** https://huertamor.github.io/GTRAX/

## What Changed in `v3.0-alpha` (`ARC-077`, Phase 1 Only — View Logic Preserved)
- **`css/styles.css` (MERGED):** Preserved `6a32839` resizable scenario dossier workspace & satellite event inset rules, and appended semantic CSS custom properties (`--gt-bg`, `--gt-surface`, `--gt-surface-raised`, `--gt-hairline`, `--gt-hairline-strong`, `--gt-text`, `--gt-text-muted`, `--gt-text-subtle`, `--gt-accent`, `--gt-ok`, `--gt-warn`, `--gt-crit`), restrained primitive utility classes (`.gt-card`, `.gt-card-flat`, `.gt-row`, `.gt-chip`, `.gt-dot`, `.gt-mono-data`, `.gt-section-title`, `.gt-table`), global **`11px` readable type floor** overriding `text-[7px]`–`text-[10.5px]`, and replaced neon cyan nav-directory active states with steel-blue `--gt-accent`.
- **`index.html`:** Removed ` // ` code-breadcrumb chrome from `<title>`, header badge, nav directory, modal labels, and footer; replaced stale hardcoded `GTRAX v2.54 //` with `GTRAX v3.0-alpha · ARC-077`; removed dead `backdrop-blur` and excess shadow classes; consolidated top/footer disclaimers into one understated operational line.
- **Cache-Busters:** All CSS/JS refs bumped to `?v=3.0a` (`0` leftover `?v=2.50`–`2.63` refs).
- **`js/dossiers.js` (MERGED):** Preserved `6a32839` resizable scenario dossier workspace & satellite event inset rework; bumped `?v=2.63` → `?v=3.0a`.
- **View Modules:** Left untouched structurally for Phases 2–5 (`js/v2views.js`, `js/renderers.js`, `js/congress.js`, `js/tactical_map.js`, `js/exposure_graph.js`, etc. only received `?v=3.0a` import bumps).
- **`data/snapshot.json` (PRESERVED):** Kept `37c72c5` / `45aebba` strictly newer merged snapshot (`monitorFeed: 257`, `catalysts: 59`, `innovationPortfolio: 54`, `archive: 68`, `unifiedHub: 497`, `IS-01`–`IS-36`: `36`, `powerPlayers: 242`, `defenseBudgets: 48` / `$2,746.81B USD`, `meta.spreadsheetId` redacted).

## Preserved `v2.57`–`v2.63` Dataset Snapshot Counts
- **Backing Tabs:** `13` (private Google Sheet; `meta.spreadsheetId` strictly redacted as `<YOUR_PRIVATE_SHEET_ID>`)
- **Sitting U.S. Congress Registry (`data/congress_members.json` + `js/congress.js`):** **`537`** members (`100` Senators, `431` voting Representatives, `6` non-voting Del/RC; `272R / 262D / 3I`; `4` House vacancies; `536/537` FEC ID; `537/537` public clear-net bio)
- **Strategic Islands & Offshore Nodes (`geoTaxonomy.strategicIslandsAndOutliers`):** **`36`** nodes (**`IS-01`–`IS-36`**)
- **Actors / Power Players (`powerPlayers`):** **`242`** (incl. Stephen Feinberg)
- **Monitor Feed (`monitorFeed`):** **`257`** (preserved `45aebba` sync + Dec 31 `WMF!R280:R299` deduped entries)
- **Catalysts & Forecasts (`catalysts`):** **`59`** (preserved `45aebba` sync + `CF-R99`, `CF-R100`, `CF-R102`)
- **Country Profiles (`countryProfiles`):** `55` (Continent → Subregion taxonomy)
- **Supply Chain / Exposure Graph (`supplyChain`):** `45` (`SC-M01`–`SC-M45`, incl. `SC-M44` & `SC-M45`)
- **Innovation Portfolio (`innovationPortfolio`):** `54` (`INN-01`–`INN-54`, incl. `INN-54` Silvus/RFeye)
- **Precision Impact Points (`data/impact_points.json`):** `9` pts · **Strike Waves (`data/strike_waves.json`):** `4` waves, `6` vectors, `2` CAP zones, `4` infra links · **Dossier Timelines (`data/dossier_timelines.json`):** `4` timelines · **U.S. Bases (`data/us_bases.json`):** `81` bases · **Defense Budgets (`defenseBudgets`):** `48` (`$2,746.81B USD`, `0` nulls) · **Unified Hub:** `497` · **Archive:** `68` · **Sources:** `258`

## Untouched Guardrailed Files
- `README.md`, `apps-script/Code.gs`, `.github/workflows/sync-snapshot.yml`

## Active Merge-Conflict Surfaces
- `css/styles.css`, `index.html`, `data/snapshot.json`, `js/renderers.js`, `js/v2views.js`, `js/exposure_graph.js`, `js/tactical_map.js`, `js/dossiers.js`, `data/impact_points.json`, `SYNC_STATE.md`
- **Conflict-free standalone files:** `data/congress_members.json`, `js/congress.js`, `data/strike_waves.json`, `data/dossier_timelines.json`, `data/us_bases.json`, `js/coords.js`

## Verification Checks Run (Pre-Push)
- **JS Syntax Check:** `node --input-type=module --check` on all `30` `js/*.js` files — **PASSED (`0` errors)**.
- **Cache-Busters:** `0` leftover `?v=2.50`–`2.63` refs across `index.html`, `js/`, and `css/` (all `?v=3.0a`) — **PASSED**.
- **Shell Hygiene (`index.html`):** `0` `'//'` breadcrumbs, `0` `'v2.54'`, `0` `'backdrop-blur'` — **PASSED**.
- **Design Tokens (`css/styles.css`):** `--gt-*` semantic tokens, `.gt-*` primitives, `11px` type floor, and preserved `6a32839` `.dossier-*` rules — **PASSED**.
- **JSON & Data Integrity:** `data/congress_members.json` (`537`), `IS-01`–`IS-36` (`36`), `meta.spreadsheetId` redacted (`<YOUR_PRIVATE_SHEET_ID>`), `0` OPSEC hits — **PASSED**.
- **Canonical Guardrails:** `README.md`, `apps-script/Code.gs`, `.github/workflows/sync-snapshot.yml` untouched — **PASSED**.

## Recent Sync Log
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
