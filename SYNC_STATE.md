# GTRAX Sync State

Public-safe synchronization ledger between the GTRAX live repository and handoff patches.  
**Classification:** `UNCLASSIFIED // OSINT` · Zero secrets, private Sheet IDs, or personal contact data stored here.

- **Last Synced Commit:** `6728627` (`chore(osint): automated sweep update` over `7470f4b` `v3.0-beta.1`; base for `v3.0-beta.2` merged overlay)
- **Patch Version:** `GTRAX-v3.0-beta.2-iran-scenarios-patch.zip` (cumulative, superseding `v2.57`–`v3.0-beta.1`; **U.S.–Iran & Israel–Iran Dossiers**, **Combat Events & Analytic Exposure Zones**, **Statistical & Economic Impact Analysis**, Jan 1 PM sync; `?v=3.0b2` cache-busters normalized repo-wide)
- **Verified Base Commit:** `6728627` (ahead of `7470f4b` / `e3a2eb2` / `77f4014` / `a088aea` / `9d6baf4` / `4b82ab1` / `cfb1d4b` / `8e725ab` / `75e4581` / `37c72c5` / `505266d` / `b13b6eb` / `592b427` / `45aebba` / `4a577ce` / `842db62` / `78915ef` / `0e2e91b` / `7f547bd` / `6a32839` / `061b11c` / `e5fcdd7`)
- **Latest Archive Revision:** `ARC-083` (internal build `v3.0-beta.2`; client-facing header stays clean `v3.0`)
- **Data Vintage:** Snapshot `2027-01-01T22:35:00Z` · `012235Z JAN 27` (merged over `37c72c5`/`45aebba` sync) · Budgets `SIPRI Apr 2026 / NATO 2026 / IISS 2026 / 2026 DoW China Military Power Report`
- **Last Updated (UTC):** `2027-01-01T22:41:00Z` (`012241Z JAN 27`)
- **Live Site:** https://huertamor.github.io/GTRAX/

## Changes Shipped in `v3.0-beta.2` (`ARC-083`)
- **Dedicated Iran Scenario Dossiers (`data/dossiers/us-iran.json`, `data/dossiers/israel-iran.json`, `data/dossiers/index.json`, `data/risk_matrix.json`):**
  - `SC-03` → `us-iran.json`: Historical arc (1953, 1979, Tanker War, 2003, JCPOA/2018, 2020), Axis of Resistance & domestic constraints, 3-year U.S. ops audit (incl. Feb 28, 2026 Operation Epic Fury, Mar 27 PSAB E-3G `81-0005` loss + Jan 1 archival clip, Pickaxe Mountain hardening, CENTCOM `$475M` crypto seizure), and Jan 1 flashpoint (UK Tehran withdrawal, 5-state pressure, 2nd NSC mtg in 3 days, Rezaei warning, Oman/Sohar UKMTO incidents).
  - `SC-13` → `israel-iran.json`: Pre-1979 Periphery Doctrine → shadow war → 2024–2027 exchanges, PM Gadi Eisenkot govt (Dec 10, 2026) & Dec 31 Trump call, Mossad/Aman/8200 vs. MOIS/IRGC-IO CI asymmetry, Jan 1 Handala CCTV debunk (Kibbutz Hatzerim museum), Gaza/UNIFIL wind-down, IMEC/EMGA corridor.
  - Marked `dossierBuilt: true` on `SC-03` and `SC-13` in `data/risk_matrix.json` so `Open Dossier →` launches cleanly from both Risk Calculus Matrix and Scenario Cards.
- **Combat Events & Open-Source Analytic Exposure Zones (`data/combat_events_2026_2027.json` + `js/tactical_map.js`):** Opt-in **`COMBAT & ZONES`** toggle (`combatZones`) separating **10 solid documented event markers** from **11 dashed open-source strategic exposure rings** labeled `"Analytic Exposure Zone — Open-Source Assessment"`; fixed `key -> k` on `borderPosture`, `ciLayer`, and `combatZones`, wired all three into `syncAllLayers()`, and added active/inactive COP pill styles.
- **Statistical & Economic Impact Analysis (`data/iran_econ_stats.json` + `js/risk_matrix.js`):** Responsive panel inside Scenarios tab covering 2026 maritime attrition, defense/equipment loss, macro/commodity baseline, and 3 sensitivity bands (`Baseline`, `Contained Flare`, `Prolonged Hormuz Disruption`) inside `.gt-table-scroll`.
- **Jan 1 PM Sync (`data/snapshot.json`, `index.html`, MERGED):** Synced UK Tehran withdrawal, 2 Sohar UKMTO tanker incidents, Handala CCTV debunk, Cuba 5-page IC letter, DRC ceasefire extended through Jan 31, and CISA `CVE-2026-149358` CAREL `boss` deadline (`monitorFeed: 272`, `catalysts: 64`, `scenarios: 25`, `meta.spreadsheetId` redacted).
- **Preserved `7470f4b` / `4b82ab1` / `6a32839` UI Work:** Kept `css/styles.css` (mobile sticky-column fix, uniform `32px` header/pills, `6a32839` `.dossier-*` rules, `@media print`), `js/sync.js` (collapsed footer `<details>` preservation), `js/app.js` (readyState-safe print bind), `js/dossiers.js`, `js/renderers.js`, `js/v2views.js`, and `js/utils.js`.
- **Cache-Busters:** Normalized all cache-buster refs to `?v=3.0b2` (`0` stale refs).

## Preserved `v2.57`–`v3.0-beta.2` Dataset Snapshot Counts
- **Backing Tabs:** `13` (private Google Sheet; `meta.spreadsheetId` strictly redacted as `<YOUR_PRIVATE_SHEET_ID>`)
- **Scenarios / Risk Matrix:** **`25`** (`SC-01`–`SC-25`, built dossiers: `SC-03`, `SC-13`, `SC-23`, `SC-24`, `SC-25`)
- **Combat Events & Exposure Zones (`data/combat_events_2026_2027.json`):** **`10`** solid documented events + **`11`** dashed Analytic Exposure Zones (`21` total)
- **CI Indicators (`data/ci_indicators.json`):** **`25`** · **Border Posture (`data/border_posture.json`):** **`17`** USBP sectors + **`1`** AK/Yukon seam · **Congress:** **`537`** · **Strategic Islands:** **`36`** · **Actors:** **`242`** · **Monitor Feed:** **`272`** · **Catalysts:** **`64`** · **Country Profiles:** `55` · **Supply Chain:** `45` · **Innovation:** `54` · **Sources:** `258` · **Impact Points:** `9` · **Strike Waves:** `4` · **Dossier Timelines:** `4` · **U.S. Bases:** `81` · **Defense Budgets:** `48` (`$2,746.81B USD`, `0` nulls) · **Unified Hub:** `497` · **Archive:** `68`.

## Untouched Guardrailed Files
- `README.md`, `apps-script/Code.gs`, `.github/workflows/sync-snapshot.yml`

## Active Merge-Conflict Surfaces
- `js/tactical_map.js`, `js/risk_matrix.js`, `data/dossiers/index.json`, `data/snapshot.json`, `index.html`, `css/styles.css`, `js/app.js`, `js/sync.js`, `data/risk_matrix.json`, `js/airspace_monitor.js`, `js/v2views.js`, `js/exposure_graph.js`, `js/renderers.js`, `js/dossiers.js`, `data/impact_points.json`, `SYNC_STATE.md`
- **Conflict-free standalone files:** `data/dossiers/us-iran.json`, `data/dossiers/israel-iran.json`, `data/combat_events_2026_2027.json`, `data/iran_econ_stats.json`, `data/ci_indicators.json`, `data/border_posture.json`, `data/dossiers/border-posture.json`, `data/congress_members.json`, `data/strike_waves.json`, `data/dossier_timelines.json`, `data/us_bases.json`, `js/coords.js`

## Verification Checks Run (Pre-Push)
- **JS Syntax Check:** `node --input-type=module --check` on all `30` `js/*.js` files — **PASSED (`0` errors)**.
- **JSON Validation:** All `20` `data/*.json` & `data/dossiers/*.json` files parsed cleanly (`0` errors); `meta.spreadsheetId` verified as `<YOUR_PRIVATE_SHEET_ID>` — **PASSED**.
- **Cache-Busters:** `0` leftover older refs (all normalized to `?v=3.0b2`) — **PASSED**.
- **OPSEC & Guardrails:** `0` OPSEC hits; `README.md`, `apps-script/Code.gs`, `.github/workflows/sync-snapshot.yml` untouched — **PASSED**.

## Recent Sync Log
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
