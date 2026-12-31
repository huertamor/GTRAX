# GTRAX Sync State

Public-safe synchronization ledger between the GTRAX live repository and handoff patches.  
**Classification:** `UNCLASSIFIED // OSINT` · Zero secrets, private Sheet IDs, or personal contact data stored here.

- **Last Synced Commit:** `505266d` (`feat(geo): add Continent->Subregion taxonomy, 29 tagged strategic islands, Africa theater & PDB-2026-12-31 (v2.62, ARC-076)`; base for `v2.63` merged overlay)
- **Patch Version:** `GTRAX-v2.63-congress-actors-patch.zip` (cumulative, superseding `v2.57`–`v2.62`; `?v=2.63` cache-busters normalized repo-wide)
- **Verified Base Commit:** `505266d` (ahead of `b13b6eb` / `592b427` / `45aebba` / `4a577ce` / `842db62` / `78915ef` / `0e2e91b` / `7f547bd` / `6a32839` / `061b11c` / `e5fcdd7`)
- **Latest Archive Revision:** `ARC-076` (`v2.63` Sitting U.S. Congress 537-Member Registry + `IS-01`–`IS-36` + Late-Morning Dec 31 WMF/CF/Stephen Feinberg Sync; preserving `v2.57`–`v2.62` & `45aebba` 13-tab sync)
- **Data Vintage:** Snapshot `2026-12-31T18:22:00Z` (merged over `505266d` / `45aebba` sync) · `PDB-2026-12-31` · Budgets `SIPRI Apr 2026 / NATO 2026 / IISS 2026 / 2026 DoW China Military Power Report`
- **Last Updated (UTC):** `2026-12-31T18:28:00Z` (`311828Z DEC 26`)
- **Live Site:** https://huertamor.github.io/GTRAX/

## Dataset Snapshot Counts
- **Backing Tabs:** `13` (private Google Sheet; `meta.spreadsheetId` strictly redacted as `<YOUR_PRIVATE_SHEET_ID>`)
- **Sitting U.S. Congress Registry (`data/congress_members.json` + `js/congress.js` — NEW standalone files):** **`537`** members (`100` Senators, `431` voting Representatives, `6` non-voting Del/RC; `272R / 262D / 3I`; `4` House vacancies; `537` w/ committees/sub-leads; `536/537` w/ FEC ID; `537/537` w/ public clear-net bio `b./1st/Terms` — zero private/medical data). Session flag: `119th Sitting; 120th Jan 3, 2027 (assign. pending)`. Donor-sector totals & 120th Congress committee re-assignments pending.
- **Strategic Islands, Archipelagos & Enclaves (`geoTaxonomy.strategicIslandsAndOutliers`):** **`36`** nodes (**`IS-01`–`IS-36`**: `18` Mil/Chokepoint, `12` Financial/Registry, `6` Both, `2` Non-Continental enclaves) synced from `Country & Regional Intelligence!A70:H107`.
- **Actors / Power Players (`powerPlayers`):** **`242`** (synced **Stephen Feinberg**, `Actors & Influence!R356`: Deputy SecDef, Cerberus co-founder, trusts/Sept 2026 Lutnick screening posture, Republic Space — public clear-net records only).
- **Monitor Feed (`monitorFeed`):** **`257`** (preserved `238` alerts from `505266d` / `45aebba` sync + `+19` deduped late-morning Dec 31 entries from `Weekday Monitor Feed!R280:R299`, incl. `R299` M1 Support Services/Cerberus `$10B` FSN, `R293` Sudan–Ethiopia/Gadarif, `R294` SA/Rwanda AGOA removal, `R295` AFRICOM ≥105 Somalia strikes, `R296` UN DRC report, `R298` NIS DPRK `$7B` crypto, `R280`/`R282` `H.R. 8730` & legislative bundle, `R281` 350/500 POW swap, `R283`–`R284`).
- **Catalysts & Forecasts (`catalysts`):** **`59`** (preserved `56` catalysts from `45aebba` sync + synced `CF-R99`, `CF-R100`, `CF-R102`: Russia–Ukraine 500-for-500 POW swap ~Jan 7, DHS S&T SBIR 27.1 Q&A Jan 6, SA/Rwanda AGOA removal Jan 1, 2027).
- **Preserved `v2.57`–`v2.62` Assets:** `countryProfiles: 55` (Continent→Subregion), `supplyChain: 45` (`SC-M44`, `SC-M45`), `innovationPortfolio: 54` (`INN-01`–`INN-54` incl. `INN-54`), `sources: 258` (`OS-322`–`OS-331`), `data/impact_points.json` (`9` pts incl. `POI-08`/`POI-09`), `data/strike_waves.json` (`4` waves, `6` vectors, `2` CAP zones, `4` infra links), `data/dossier_timelines.json` (`4` timelines), `data/us_bases.json` (`81` bases), `defenseBudgets: 48` (`$2,746.81B USD`, `0` nulls), `unifiedHub: 497`, `archive: 68`, `forecasts: 14`.

## Added / Modified Files in `v2.63` (`ARC-076`)
- `data/congress_members.json` (**NEW standalone** — 537 sitting U.S. Congress members)
- `js/congress.js` (**NEW standalone** — filterable/searchable Congress Registry panel)
- `js/renderers.js` (mounted `renderCongressPanel('congress-registry-panel')` inside `#tab-players`; `?v=2.63`)
- `data/snapshot.json` (**MERGED** — preserved `505266d`/`45aebba` datasets incl. `48` `defenseBudgets`, `54` `innovationPortfolio` [`INN-54`], `45` `supplyChain` [`SC-M44`/`SC-M45`], `258` `sources`, `68` `archive`, `497` `unifiedHub`; merged `IS-01`–`IS-36`, Stephen Feinberg [`powerPlayers=242`], `+19` deduped `WMF!R280:R299` [`monitorFeed=257`], `CF-R99`/`CF-R100`/`CF-R102` [`catalysts=59`], `congressRegistryMeta`, and `meta.spreadsheetId` redacted)
- `js/v2views.js` (displayed `nodeId` `IS-01`–`IS-36` & `sovereignty` columns; `?v=2.63`)
- `js/dossiers.js` (**MERGED** — preserved `6a32839` resizable scenario dossier workspace & satellite event inset rework; bumped `?v=2.62` → `?v=2.63`)
- `index.html` and all remaining `js/*.js` modules (all cache-busters bumped to `?v=2.63`)
- `data/impact_points.json`, `data/strike_waves.json`, `data/dossier_timelines.json`, `data/us_bases.json`, `js/coords.js`, `js/exposure_graph.js` (**preserved**)
- `SYNC_STATE.md` (updated ledger for `v2.63` / `ARC-076`)

## Untouched Guardrailed Files
- `README.md` (canonical creator attribution preserved)
- `apps-script/Code.gs` (untouched)
- `.github/workflows/sync-snapshot.yml` (untouched)

## Active Merge-Conflict Surfaces
- `data/snapshot.json`, `js/renderers.js`, `js/v2views.js`, `js/exposure_graph.js`, `js/tactical_map.js`, `js/dossiers.js`, `data/impact_points.json`, `index.html`, `SYNC_STATE.md`
- **Conflict-free standalone files:** `data/congress_members.json`, `js/congress.js`, `data/strike_waves.json`, `data/dossier_timelines.json`, `data/us_bases.json`, `js/coords.js`

## Verification Checks Run (Pre-Push)
- **JS Syntax Check:** `node --input-type=module --check` on all `30` `js/*.js` files — **PASSED (`0` errors)**.
- **JSON Validation:** `data/congress_members.json` (`537`: `100` Sen, `431` Hse, `6` Del/RC; `536` FEC IDs), `data/snapshot.json` (`IS-01`–`IS-36`: `36`, `powerPlayers: 242` incl. Stephen Feinberg, `monitorFeed: 257`, `catalysts: 59`, `INN-54`/`SC-M44`/`SC-M45` preserved, `meta.spreadsheetId` redacted), `data/impact_points.json` (`9`), `data/strike_waves.json`, `data/dossier_timelines.json`, `data/us_bases.json` — **PASSED**.
- **Cache-Busters:** `0` leftover `?v=2.50`–`2.62` refs across `index.html`, `js/`, and `css/` (all `?v=2.63`) — **PASSED**.
- **OPSEC Regex Scan:** `0` hits for secrets, private Sheet IDs, or personal emails in `git diff` — **PASSED**.
- **Canonical Guardrails:** `README.md`, `apps-script/Code.gs`, `.github/workflows/sync-snapshot.yml` untouched — **PASSED**.

## Recent Sync Log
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
