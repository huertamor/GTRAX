# GTRAX Sync State

Public-safe synchronization ledger between the GTRAX live repository and handoff patches.  
**Classification:** `UNCLASSIFIED // OSINT` · Zero secrets, private Sheet IDs, or personal contact data stored here.

- **Last Synced Commit:** `66aeeb7` (`feat(iran): v3.0-beta.2 Iran/Israel dossiers, combat exposure zones & econ stats (ARC-083)`; base for `v3.0-beta.3` merged overlay)
- **Patch Version:** `GTRAX-v3.0-beta.3-true-alliance-patch.zip` (cumulative, superseding `v2.57`–`v3.0-beta.2`; **Operation True Alliance Flash Update**, **5 Iranian-linked regional proxy/militia flanks**, **17 documented combat events**; `?v=3.0b3` cache-busters normalized repo-wide)
- **Verified Base Commit:** `66aeeb7` (ahead of `6728627` / `7470f4b` / `e3a2eb2` / `77f4014` / `a088aea` / `9d6baf4` / `4b82ab1` / `cfb1d4b` / `8e725ab` / `75e4581` / `37c72c5` / `505266d` / `b13b6eb` / `592b427` / `45aebba` / `4a577ce` / `842db62` / `78915ef` / `0e2e91b` / `7f547bd` / `6a32839` / `061b11c` / `e5fcdd7`)
- **Latest Archive Revision:** `ARC-084` (internal build `v3.0-beta.3`; client-facing header stays clean `v3.0`)
- **Data Vintage:** Snapshot `2027-01-02T00:08:00Z` · `020008Z JAN 27` (`16:06 PT, Jan 1`, merged over `66aeeb7` / `37c72c5` / `45aebba` sync) · Budgets `SIPRI Apr 2026 / NATO 2026 / IISS 2026 / 2026 DoW China Military Power Report`
- **Last Updated (UTC):** `2027-01-02T00:23:00Z` (`020023Z JAN 27`)
- **Live Site:** https://huertamor.github.io/GTRAX/

## Changes Shipped in `v3.0-beta.3` (`ARC-084`)
- **Confirmed `Operation True Alliance` Flash Update (Jan 1, 2027, 16:06 PT):**
  - Updated Executive Brief / "What Moved" strip (`index.html`), `data/snapshot.json` (MERGED: prepended `MF-OTA-01`–`MF-OTA-04` over `66aeeb7` for `monitorFeed: 276`; updated `SC-03` & `SC-13` to Critical `96`/`92` active conflict status), and `data/risk_matrix.json` (`SC-03: 96/100`, `SC-13: 92/100` — `BUILT — ACTIVE CONFLICT`, preserving `dossierBuilt: true`).
  - Added 7 solid documented event markers to `data/combat_events_2026_2027.json` (`17` documented events + `11` dashed exposure zones = `28` total): Tehran (`CE-11`), Mashhad / Mojtaba Khamenei reported targeted — condition **unknown** (`CE-12`), Karaj (`CE-13`), Qom (`CE-14`), Tel Aviv retaliatory sirens & blasts (`CE-15`), Jerusalem retaliatory sirens & SAFE shelter-in-place (`CE-16`), and Iran airspace closure (`CE-17`).
  - Verified public sources cited: `AP`, `Jewish Insider`, `Times of Israel`, `CBS`, `Axios`, `MEF`, `Al Jazeera`.
- **Expanded `data/dossiers/us-iran.json` & Cross-Linked `data/dossiers/israel-iran.json`:** Added full coverage of all 5 Iranian-linked regional conflicts & proxy/militia networks:
  - **Yemen / Houthis & Red Sea:** Jan 1 alleged Saudi strikes (17 claimed killed), Taiz mosque claim (unverified), Riyadh cruise-missile/drone intercepts, explosives-laden USV destroyed in southern Red Sea, 26 mines cleared.
  - **Lebanon / Hezbollah:** Beirut grenade attack (24 LAF/security wounded), UNIFIL 1-yr wind-down, northern border escalation posture.
  - **Gaza / Hamas & PIJ:** Jan 1 strikes (18–20 Palestinians killed per Gaza health ministry/AP/AJ; IDF cites 5 militants), 100+ killed since Dec 10 Eisenkot govt.
  - **Iraq PMFs / Kata'ib Hezbollah & Syria:** Reported Syria/Iraq overflights, post-Assad corridor erosion, Netanyahu/Syria rift, base exposure.
  - **Gulf / Hormuz / Oman Maritime Flank:** Sohar 9nm & 10nm UKMTO tanker incidents, ~75% drop in Hormuz transits (`217/7d`), GNSS interference, Fujairah/Jizan attacks, 2026 tallies (CENTCOM `323/17`, UKMTO `236`, IMO `192`, UAE NG `584`).
- **Preserved `66aeeb7` / `7470f4b` / `e3a2eb2` / `77f4014` / `4b82ab1` / `6a32839` UI & COP Fixes:** Kept `js/tactical_map.js` (`key -> k` fix, `syncAllLayers()` hooks, active COP toggle styles), `css/styles.css`, `js/dossiers.js`, `js/app.js` (readyState-safe print bind), `js/renderers.js`, `js/v2views.js`, `js/sync.js`, and `js/utils.js`.
- **Cache-Busters:** Normalized all cache-buster refs to `?v=3.0b3` (`0` stale refs).

## Preserved `v2.57`–`v3.0-beta.3` Dataset Snapshot Counts
- **Backing Tabs:** `13` (private Google Sheet; `meta.spreadsheetId` strictly redacted as `<YOUR_PRIVATE_SHEET_ID>`)
- **Scenarios / Risk Matrix:** **`25`** (`SC-01`–`SC-25`, built dossiers: `SC-03`, `SC-13`, `SC-23`, `SC-24`, `SC-25`)
- **Combat Events & Exposure Zones (`data/combat_events_2026_2027.json`):** **`17`** solid documented events + **`11`** dashed Analytic Exposure Zones (`28` total)
- **CI Indicators (`data/ci_indicators.json`):** **`25`** · **Border Posture (`data/border_posture.json`):** **`17`** USBP sectors + **`1`** AK/Yukon seam · **Congress:** **`537`** · **Strategic Islands:** **`36`** · **Actors:** **`242`** · **Monitor Feed:** **`276`** · **Catalysts:** **`64`** · **Country Profiles:** `55` · **Supply Chain:** `45` · **Innovation:** `54` · **Sources:** `258` · **Impact Points:** `9` · **Strike Waves:** `4` · **Dossier Timelines:** `4` · **U.S. Bases:** `81` · **Defense Budgets:** `48` (`$2,746.81B USD`, `0` nulls) · **Unified Hub:** `497` · **Archive:** `68`.

## Untouched Guardrailed Files
- `README.md`, `apps-script/Code.gs`, `.github/workflows/sync-snapshot.yml`

## Active Merge-Conflict Surfaces
- `data/combat_events_2026_2027.json`, `data/dossiers/us-iran.json`, `data/dossiers/israel-iran.json`, `data/risk_matrix.json`, `data/snapshot.json`, `index.html`, `js/tactical_map.js`, `js/risk_matrix.js`, `data/dossiers/index.json`, `css/styles.css`, `js/app.js`, `js/airspace_monitor.js`, `js/v2views.js`, `js/exposure_graph.js`, `js/renderers.js`, `data/impact_points.json`, `SYNC_STATE.md`
- **Conflict-free standalone files:** `data/iran_econ_stats.json`, `data/ci_indicators.json`, `data/border_posture.json`, `data/dossiers/border-posture.json`, `data/congress_members.json`, `js/congress.js`, `data/strike_waves.json`, `data/dossier_timelines.json`, `data/us_bases.json`, `js/coords.js`

## Verification Checks Run (Pre-Push)
- **JS Syntax Check:** `node --input-type=module --check` on all `30` `js/*.js` files — **PASSED (`0` errors)**.
- **JSON Validation:** All `20` `data/*.json` & `data/dossiers/*.json` files parsed cleanly (`0` errors); `meta.spreadsheetId` verified as `<YOUR_PRIVATE_SHEET_ID>` — **PASSED**.
- **Cache-Busters:** `0` leftover older refs (all normalized to `?v=3.0b3`) — **PASSED**.
- **OPSEC & Guardrails:** `0` OPSEC hits; `README.md`, `apps-script/Code.gs`, `.github/workflows/sync-snapshot.yml` untouched — **PASSED**.

## Recent Sync Log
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
