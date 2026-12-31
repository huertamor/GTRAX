# GTRAX Sync State

Public-safe synchronization ledger between the GTRAX live repository and handoff patches.  
**Classification:** `UNCLASSIFIED // OSINT` · Zero secrets, private Sheet IDs, or personal contact data stored here.

- **Last Synced Commit:** `b13b6eb` (`chore(osint): automated sweep update`; base for `ARC-076` / `v2.62` merged overlay)
- **Patch Version:** `GTRAX-v2.62-africa-geo-taxonomy-patch.zip` (cumulative on top of `v2.61`, `v2.60`, `v2.59`, `v2.58`, `v2.57`; `?v=2.62` cache-busters normalized repo-wide across 21 files)
- **Verified Base Commit:** `b13b6eb` (`chore(osint): automated sweep update`; ahead of `592b427` / `45aebba` / `4a577ce` / `842db62` / `78915ef` / `0e2e91b` / `7f547bd` / `6a32839` / `061b11c` / `e5fcdd7`)
- **Latest Archive Revision:** `ARC-076` (`v2.62` Continent→Subregion + 29 Strategic Islands/Enclaves taxonomy, Africa Theater & Critical-Mineral Expansion, `PDB-2026-12-31` baseline; preserving `v2.57`–`v2.61` & `45aebba` 13-tab sync)
- **Data Vintage:** Snapshot `2026-12-31T16:50:00Z` (merged over `45aebba` `2026-12-31T00:30:36Z` sync) · `PDB-2026-12-31` (`311650Z DEC 26`) · Budgets `SIPRI Apr 2026 / NATO 2026 / IISS 2026 / 2026 DoW China Military Power Report`
- **Last Updated (UTC):** `2026-12-31T17:00:00Z` (`311700Z DEC 26`)
- **Live Site:** https://huertamor.github.io/GTRAX/

## Dataset Snapshot Counts
- **Backing Tabs:** `13` (private Google Sheet; `meta.spreadsheetId` strictly redacted as `<YOUR_PRIVATE_SHEET_ID>`)
- **Geographic Taxonomy (`geoTaxonomy` + `countryProfiles: 55`):** Continent → Subregion + Islands / Non-Continental Outliers (`Africa`, `Americas`, `Asia`, `Europe`, `Oceania`, `Non-Continental / Outliers`) plus **`29`** strategic islands, archipelagos, and enclaves tagged for `MIL/BASING/CHOKEPOINT`, `OFFSHORE/REGISTRY/SANCTIONS-EVASION`, or `BOTH` (incl. Guam, RMI, Palau, FSM, Diego Garcia/BIOT, Socotra, Cyprus, Malta, Azores, Iceland, Greenland, Svalbard, Ascension, Falklands, Cabo Verde, São Tomé & Príncipe, Andaman & Nicobar, Cayman Islands, BVI, Bermuda, Bahamas, Jersey, Guernsey, Isle of Man, Gibraltar, Seychelles, Mauritius, Vanuatu, Curaçao).
- **OSINT Sources (`sources`):** `258` (added `10` verified Africa sources: **`OS-322`–`OS-331`** — Actualité.cd, Radio Okapi, MONUSCO, RFI Afrique, Jeune Afrique, Daily Maverick, ICG Africa, U.S. AFRICOM, Reuters Africa, MDAT-GoG)
- **Monitor Feed (`monitorFeed`):** `238` (preserved `231` alerts from `45aebba` sync + added `7` new `v2.62` items: Dec 31 Fungurume ANR detention-deaths report — **`19` dead / `3` survivors**, explicitly tagged `Unconfirmed by DRC Gov/ANR/TFM` — plus `6` `PDB-2026-12-31` highlights: Sec. 232 refined copper tariff `15%`→`30%`, `EO 14369` National Space Security Strategy, DoW `$1.5B` industrial base, `H.R. 8730` Connected Vehicle Security Act, Cuba IC–Executive gap & airspace ban, Iran Dec 30 Mar-a-Lago NSC / Hormuz `12` UKMTO attacks)
- **Exposure Graph / Supply Chain (`supplyChain`):** `45` nodes (`SC-M01`–`SC-M45`; added **`SC-M45`** DRC Tenke Fungurume / Lobito Corridor Copper-Cobalt + `copSupplyChainGeo['SC-M45']`; preserved **`SC-M44`** MSI–Silvus/RFeye ↔ Rheinmetall Air Defence `Skynex / Skymaster`)
- **Innovation Portfolio (`innovationPortfolio`):** `54` entries (`INN-01`–`INN-54`; preserved `INN-52`/`INN-53` from `45aebba` sync + **`INN-54`** Silvus/RFeye + vendor-spec labeling)
- **Precision Target / Impact Points (`data/impact_points.json` + `js/coords.js`):** `9` points (added **`POI-08`** Tenke Fungurume Mining Hub & **`POI-09`** Lobito Corridor Atlantic Terminus, honestly tagged `NEAR / APPROXIMATE (~km)`)
- **Strike Waves, Vectors & Infra Links (`data/strike_waves.json`):** `4` waves, `6` curved corridor arcs, `2` defender CAP/patrol zones, `4` cascading infra links
- **Structured Dossier Timelines (`data/dossier_timelines.json`):** `4` timelines, `13` verified unclassified events
- **U.S. Military Bases (`data/us_bases.json`):** `81` major unclassified installations (`40` CONUS + `41` OCONUS)
- **Global Defense Budgets (`defenseBudgets`):** `48` tracked countries (`37` Verified Official + `11` Est. / Opaque or Independent; `0` nulls; **`$2,746.81B USD`**)
- **Unified Hub:** `497` · **Catalysts:** `56` · **Archive:** `68` · **Forecasts:** `14`

## Added / Modified Files in `v2.62` (`ARC-076`)
- `data/snapshot.json` (**MERGED** — preserved newer `45aebba`/`592b427` 13-tab sync incl. `48` `defenseBudgets`, `54` `innovationPortfolio` [`INN-01`–`INN-54`], `archive=68`, `catalysts=56`, `unifiedHub=497`, `SC-M44`, and `231` `monitorFeed` entries; merged Continent→Subregion fields on all `55` `countryProfiles`, `geoTaxonomy` + `29` tagged strategic islands/enclaves, `SC-M45` in `supplyChain` & `copSupplyChainGeo`, `OS-322`–`OS-331` in `sources`, `7` `PDB-2026-12-31` & Fungurume feed items [`monitorFeed=238`], `PDB-2026-12-31` `pdbMeta`, and `meta.spreadsheetId` redacted)
- `data/impact_points.json` (added `POI-08` Tenke Fungurume & `POI-09` Lobito Corridor; `9` total)
- `js/v2views.js` (added Continent pills, dynamic Subregion dropdown, `ISLAND`/`OUTLIER` badges, and Strategic Islands/Archipelagos/Enclaves role-filtered table; `?v=2.62`)
- `js/dossiers.js` (**MERGED** — preserved `6a32839` resizable scenario dossier workspace & satellite event inset rework; bumped `?v=2.61` → `?v=2.62`)
- `js/exposure_graph.js`, `js/tactical_map.js`, `index.html`, and all remaining `js/*.js` modules (cache-busters normalized to `?v=2.62`)
- `data/strike_waves.json`, `data/dossier_timelines.json`, `data/us_bases.json`, `js/coords.js` (**preserved from `v2.58`–`v2.60`**)
- `SYNC_STATE.md` (updated ledger for `v2.62` / `ARC-076`)

## Untouched Guardrailed Files
- `README.md` (canonical creator attribution preserved)
- `apps-script/Code.gs` (untouched)
- `.github/workflows/sync-snapshot.yml` (untouched)

## Active Merge-Conflict Surfaces
- `data/snapshot.json` (preserve `geoTaxonomy`, Continent→Subregion `countryProfiles`, `48` `defenseBudgets`, `INN-54`, `SC-M44`, `SC-M45`, `OS-322`–`OS-331`, & COP keys during hourly sync)
- `data/impact_points.json` (`POI-01`–`POI-09` incl. Fungurume & Lobito Corridor)
- `js/v2views.js` (Continent/Subregion filters + Strategic Islands table + Strike Sequencing + Event Timelines + `z17–19` insets + `v2.57` features)
- `js/exposure_graph.js` (`EMSO / C-UAS` filter + `SC-M44` callout)
- `js/tactical_map.js` (Strike Vectors + Infra Links + U.S. Bases + Impact Points)
- `js/dossiers.js` & `css/styles.css` (Scenario dossier workspace rework from `6a32839`)
- `index.html` (`?v=2.62` bump) & `SYNC_STATE.md`
- **Conflict-free standalone files (from `v2.58`–`v2.60`):** `data/strike_waves.json`, `data/dossier_timelines.json`, `data/us_bases.json`, `js/coords.js`

## Verification Checks Run (Pre-Push)
- **JS Syntax Check:** `node --input-type=module --check` on all `29` `js/*.js` files — **PASSED (`0` errors)**.
- **JSON Validation:** `data/snapshot.json` (`countryProfiles: 55` with `continent`/`subregion`, `strategicIslandsAndOutliers: 29` with role tags, `supplyChain: 45` [`SC-M44` & `SC-M45`], `sources: 258` [`OS-322`–`OS-331`], `monitorFeed: 238` [Fungurume unconfirmed + 6 `PDB-2026-12-31`], `innovationPortfolio: 54` [`INN-54` preserved], `defenseBudgets: 48`, `meta.spreadsheetId` redacted), `data/impact_points.json` (`9`: `POI-08`/`POI-09`), `data/strike_waves.json`, `data/dossier_timelines.json`, `data/us_bases.json` — **PASSED**.
- **Cache-Busters:** `0` leftover `?v=2.50`–`2.61` refs across `index.html`, `js/`, and `css/` (`89` refs bumped to `?v=2.62`) — **PASSED**.
- **OPSEC Regex Scan:** `0` hits for secrets, private Sheet IDs, or personal emails in `git diff` — **PASSED**.
- **Canonical Guardrails:** `README.md`, `apps-script/Code.gs`, `.github/workflows/sync-snapshot.yml` untouched — **PASSED**.

## Recent Sync Log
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
