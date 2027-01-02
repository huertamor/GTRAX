# GTRAX Sync State

Public-safe synchronization ledger between the GTRAX live repository and handoff patches.  
**Classification:** `UNCLASSIFIED // OSINT` · Zero secrets, private Sheet IDs, or personal contact data stored here.

- **Last Synced Commit:** `5ec6f79` (`feat(nuclear): v3.0-beta.5 Iranian nuclear sites layer, IRAN-NUC dossier & Pickaxe Mtn watch (ARC-086)`; base for `v3.0-beta.6` merged overlay)
- **Patch Version:** `GTRAX-v3.0-beta.6-sc03-dossier-deep-patch.zip` (cumulative, superseding `v2.57`–`v3.0-beta.5`; **Fixes Empty `SC-03` SAT EVENT INSET**, adds **Live `adsb.lol`/AIS + EMCON Badge**, **Full Target Ledger**, **ORBAT**, **Cost & Primes Tally**, **Attributed Casualties**; `?v=3.0b6` cache-busters normalized repo-wide)
- **Verified Base Commit:** `5ec6f79` (ahead of `c54834a` / `6e51a9e` / `66aeeb7` / `6728627` / `7470f4b` / `e3a2eb2` / `77f4014` / `a088aea` / `9d6baf4` / `4b82ab1` / `cfb1d4b` / `8e725ab` / `75e4581` / `37c72c5` / `505266d` / `b13b6eb` / `592b427` / `45aebba` / `4a577ce` / `842db62` / `78915ef` / `0e2e91b` / `7f547bd` / `6a32839` / `061b11c` / `e5fcdd7`)
- **Latest Archive Revision:** `ARC-087` (internal build `v3.0-beta.6`; client-facing header stays clean `v3.0`)
- **Data Vintage:** Snapshot `2027-01-02T03:42:00Z` · `020342Z JAN 27` (`19:42 PT, Jan 1`, merged over `5ec6f79` / `c54834a` / `6e51a9e` / `66aeeb7` / `37c72c5` / `45aebba` sync) · Budgets `SIPRI Apr 2026 / NATO 2026 / IISS 2026 / 2026 DoW China Military Power Report`
- **Last Updated (UTC):** `2027-01-02T03:49:00Z` (`020349Z JAN 27`)
- **Live Site:** https://huertamor.github.io/GTRAX/

## Changes Shipped in `v3.0-beta.6` (`ARC-087`)
- **Fixed Empty `SC-03` SAT EVENT INSET Map (Root Cause + Fix):**
  - *Root Cause:* `us-iran.json`, `israel-iran.json`, and `iran-nuclear.json` previously omitted `nodes`/`strikeZones`/`aoBounds`, and `js/dossiers.js` filtered theater markers strictly to `SC-23` IDs.
  - *Fix:* Populated exact `nodes` / `strikeZones` / `aoBounds` on **`us-iran.json`** (`28` nodes, `4` strikeZones, `siteFocus`), **`israel-iran.json`** (`7` nodes, `1` strikeZone), and **`iran-nuclear.json`** (`10` nodes, `1` strikeZone), and upgraded **`js/dossiers.js`** inside the v2.58+ split-pane satellite workspace with `SITE` / `THEATER` zoom (`aoBounds`/`siteFocus`), Grade-separated solid (Grade A/B) vs. dashed (Grade C unverified `Pickaxe Mountain`) markers/rings, clean `Grade` header, and **`Live ADS-B / AIS`** toggle with explicit **`EMCON: combat aircraft & warships typically disable transponders`** badge.
- **Full `SC-03` Dossier Deep Content (`data/dossiers/us-iran.json` + `js/dossiers.js`):**
  - **Target & Event Ledger (2025 – Jan 2, 2027):** All 16 Jan 1–2 Operation True Alliance cities (Tehran `≥21` blasts, Mashhad/Mojtaba condition unknown, Isfahan, Karaj, Qom, Tabriz, Khorramabad, Hamadan, Ilam, Qazvin, Marivan, Khomein, Mamuniyeh, Ahvaz, Dezful, Andimeshk), Pickaxe Mountain (dashed / Grade C unverified), Tel Aviv & Jerusalem, Saudi/UAE/Kuwait intercepts, Sohar 9nm & 10nm, Natanz, Fordow, PSAB, Minab, Hormuz.
  - **ORBAT / Platforms / Munitions:** USAF (B-1 `>15 hr` CONUS flight, unit Not Disclosed; F-35; E-3G `81-0005` 552nd ACW Tinker AFB lost Mar 27; KC-46/KC-135; MQ-9A up to `47` OSINT count), USN/USMC (EA-18G, `>20` warships / `2` CVNs incl. `USS George H.W. Bush`, `USS Boxer` ARG / 11th MEU), munitions (largest non-nuclear bomb reported CNN Jan 1 — variant/target Not Disclosed; Shahed-136, ballistic/cruise missiles, sea mines, Houthi USVs).
  - **Collapsible Cost & Prime Contractor Exposure Tally (`costAndPrimes`):** `$38B` House-cited baseline (*Guardian* Sep 2026), CBO `$500M` E-3G loss, `$400M+` Apr 3–5 F-15E rescue, Dec 31 naval awards (`$210.9M` base / `$416.3M` options), Brent `~$90.33/bbl`; primes associated strictly at program level (Boeing, LMT, NOC, General Atomics, RTX, L3Harris).
  - **Grade-Separated Attributed Casualties:** PSAB Mar 27 (`12` wounded, `2` serious), Minab (`156` killed incl. `120` children — Euronews), Gaza Jan 1 (`18–20` Gaza HM/AP/AJ; IDF `5` militants), Yemen Jan 1 (`17` claimed Houthi HM), Op True Alliance total: `Pending Official BDA / Unconfirmed`, plus 2026 maritime tallies.
- **Cache-Busters:** Normalized all `97` cache-buster refs to `?v=3.0b6` across `index.html` and `js/*.js` (`0` stale refs).

## Preserved `v2.57`–`v3.0-beta.6` Dataset Snapshot Counts
- **Backing Tabs:** `13` (private Google Sheet; `meta.spreadsheetId` strictly redacted as `<YOUR_PRIVATE_SHEET_ID>`)
- **Scenarios / Risk Matrix:** **`25`** (`SC-01`–`SC-25`, built dossiers: `SC-03`, `SC-13`, `SC-23`, `SC-24`, `SC-25` + standalone `IRAN-NUC`)
- **Dossier Inset Geo Coverage:** `us-iran.json` (`28` nodes / `4` strikeZones), `israel-iran.json` (`7` nodes / `1` strikeZone), `iran-nuclear.json` (`10` nodes / `1` strikeZone)
- **Iran Nuclear Sites (`data/iran_nuclear_sites.json`):** **`10`** (`7` documented/IAEA-known solid + `3` unverified-interior/reported-only dashed incl. Pickaxe Mountain Grade C)
- **Combat Events & Exposure Zones (`data/combat_events_2026_2027.json`):** **`17`** solid documented events + **`11`** dashed Analytic Exposure Zones (`28` total)
- **CI Indicators (`data/ci_indicators.json`):** **`25`** · **Border Posture (`data/border_posture.json`):** **`17`** USBP sectors + **`1`** AK/Yukon seam · **Congress:** **`537`** · **Strategic Islands:** **`36`** · **Actors:** **`242`** · **Monitor Feed:** **`280`** · **Catalysts:** **`65`** · **Country Profiles:** `55` · **Supply Chain:** `45` · **Innovation:** `54` · **Sources:** `258` · **Impact Points:** `9` · **Strike Waves:** `4` · **Dossier Timelines:** `4` · **U.S. Bases:** `81` · **Defense Budgets:** `48` (`$2,746.81B USD`, `0` nulls) · **Unified Hub:** `497` · **Archive:** `68`.

## Untouched Guardrailed Files
- `README.md`, `apps-script/Code.gs`, `.github/workflows/sync-snapshot.yml`

## Active Merge-Conflict Surfaces
- `js/dossiers.js`, `data/dossiers/us-iran.json`, `data/dossiers/israel-iran.json`, `data/dossiers/iran-nuclear.json`, `index.html`, `js/tactical_map.js`, `data/dossiers/index.json`, `data/snapshot.json`, `data/risk_matrix.json`, `js/risk_matrix.js`, `data/combat_events_2026_2027.json`, `css/styles.css`, `js/app.js`, `js/airspace_monitor.js`, `js/v2views.js`, `js/exposure_graph.js`, `js/renderers.js`, `data/impact_points.json`, `SYNC_STATE.md`
- **Conflict-free standalone files:** `data/iran_nuclear_sites.json`, `data/iran_econ_stats.json`, `data/ci_indicators.json`, `data/border_posture.json`, `data/dossiers/border-posture.json`, `data/congress_members.json`, `js/congress.js`, `data/strike_waves.json`, `data/dossier_timelines.json`, `data/us_bases.json`, `js/coords.js`

## Verification Checks Run (Pre-Push)
- **Inset Schema Check:** Confirmed non-empty `nodes`, `strikeZones`, and `aoBounds` on `us-iran.json` (`28`/`4`), `israel-iran.json` (`7`/`1`), and `iran-nuclear.json` (`10`/`1`) — **PASSED**.
- **JS Syntax Check:** `node --input-type=module --check` on all `30` `js/*.js` files — **PASSED (`0` errors)**.
- **JSON Validation:** All `22` `data/*.json` & `data/dossiers/*.json` files parsed cleanly (`0` errors); `meta.spreadsheetId` verified as `<YOUR_PRIVATE_SHEET_ID>` — **PASSED**.
- **Cache-Busters:** `0` leftover older refs (all `97` normalized to `?v=3.0b6`) — **PASSED**.
- **OPSEC & Guardrails:** `0` OPSEC hits; `README.md`, `apps-script/Code.gs`, `.github/workflows/sync-snapshot.yml` untouched — **PASSED**.

## Recent Sync Log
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
