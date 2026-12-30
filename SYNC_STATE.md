# GTRAX Sync State

Public-safe synchronization ledger between the GTRAX live repository and handoff patches.  
**Classification:** `UNCLASSIFIED // OSINT` · Zero secrets, private Sheet IDs, or personal contact data stored here.

- **Last Synced Commit:** `2b27960` (`fix(ui): eliminate Defense Budgets empty-space overflow, split 37 Factbook macro baselines & optimize table density`; base `29be9d3`)
- **Baseline Patch Verified:** `GTRAX-arc070-osint-enhancements-patch.zip` confirmed already applied & live in `5922f11` (prior to editing `js/tactical_map.js`)
- **Latest Archive Revision:** `ARC-070` (`68` cumulative repo revisions; Sheet `R71` = `65`)
- **Data Vintage:** Snapshot `2026-12-29T21:17:23Z` · OSINT Sweep `2026-12-29T23:43:19Z` · Factbook `CIA World Factbook (2024–2025 Public-Domain Archive)`
- **Last Updated (UTC):** `2026-12-30T03:13:00Z` (`300313Z DEC 26`)
- **Live Site:** https://huertamor.github.io/GTRAX/

## Dataset Snapshot Counts
- **Backing Tabs:** `13` (private Google Sheet; `meta.spreadsheetId` strictly redacted as `<YOUR_PRIVATE_SHEET_ID>`)
- **Country Profiles (`CP-01`–`CP-55`):** `55/55` enriched with public-domain CIA World Factbook baselines (GDP/PPP, debt % GDP, FX reserves, inflation, current account, net energy balance, top exports/imports & partner concentration, critical minerals, ports/rail/pipelines, military spend % GDP) + strictly public official Key Power Players
- **Weekday Monitor Feed:** `175` alerts (`187` total event symbols incl. `12` 2026 cyber incidents; rolling `7d`/`30d`/`All` scrubber synced)
- **Catalysts & Forecasts:** `42` dated catalysts · `14` forecast audit items
- **Strategic Chokepoints & Flow Alerts (`copChokepoints`):** `7` named chokepoints (Hormuz, Bab el-Mandeb, Panama Canal, Taiwan Strait, Havana/Caribbean, Suez, Malacca) + dynamic flow-compromise corridors
- **U.S./Allied Diplomatic & Security Alerts (`copDiplomaticAlerts`):** `6` curated official alerts (incl. Manama/Bahrain `R178`, Saudi Arabia `R181`, Havana `R184`, Baghdad `R46`, Kyiv, Kuwait) + dynamic Monitor Feed detection
- **Critical-Mineral & Supply-Chain Nodes (`copSupplyChainGeo`):** `43/43` (`SC-M01`–`SC-M43`) geo-anchored and cross-linked to catalysts & tickers (`correlation ≠ causation`)
- **Restrictions Overlay:** `12` entries (`KICZ A0059/26` `superseded`; `KICZ A0060/26` `active`; EASA/UK/CA/FR/MX NOTAMs, `W-174C`, `NSGB 14MI`, `NAVAREA IV`, `UKMTO Hormuz`)
- **Public-Domain Reference Overlays (`copReferenceOverlays`, opt-in OFF by default):** `4` lightweight toggleable overlays with graceful offline/throttle fallback — NGA World Port Index / NAVWARNs (Public Domain), NOAA HMS Fire/Smoke (Public Domain), FAA `Boundary_Airspace` (Public Domain), DoD MIRTA Ranges (`CC BY 4.0`)
- **OSINT Sources & Sweep Pipeline:** `460` Unified Hub / `248` Sources / `708` Total · `5` pure-ESM adapters (`nasa_firms`, `opensanctions`, `opensky`, `noaa_swpc`, `gps_quality_daily` `adsb.lol` `ODbL 1.0`)

## Modified Files in `6983cc6`
- `data/snapshot.json` (enriched all `55` `countryProfiles` with public-domain CIA World Factbook baselines & public official `keyPowerPlayers`; added preserved top-level `copChokepoints`, `copDiplomaticAlerts`, `copSupplyChainGeo` (`SC-M01`–`SC-M43`), and `copReferenceOverlays`; updated `restrictionsOverlay.deferredLayers`; `meta.spreadsheetId` redacted)
- `js/tactical_map.js` (implemented Clickable Country Dossier Side Drawer with Factbook/Power Players/Alerts&Catalysts tabs; viewport-preserving independent toggles + fixed rolling `7d`/`30d`/`All` time scrubber; standardized Cross-Linked Marker Evidence Cards with `Documented`/`Official Claim`/`Unverified Claim` badges, DTG + freshness decay age, primary source links, `correlation ≠ causation` market tags, and linked catalysts; `adsb.lol` GNSS interference layer with OS-284 5-rule noise-filter readout & ODbL 1.0 attribution; opt-in toggleable NGA/NOAA HMS/FAA/DoD MIRTA public-domain reference overlays with graceful offline/throttle fallback; mobile responsive bottom-sheet drawer & popup width clamping)
- `SYNC_STATE.md` (updated with commit hash, data vintage, and verification summary)

## Verification Checks Run (Pre-Push)
- **JS/MJS Syntax Check:** `node --input-type=module --check` across all `27` `js/*.js` modules + `node --check` across all `scripts/*.mjs` & `scripts/sources/*.mjs` — **PASSED (0 errors)**.
- **JSON Schema & Coverage Check:** Verified valid JSON (`2,016,431` bytes), `meta.tabsRead == 13`, `55/55` country Factbook & Power Players profiles, `43/43` `SC-M01`–`SC-M43` geo anchors, `7` chokepoints, `6` diplomatic alerts, and `4` public-domain reference overlays — **PASSED**.
- **OPSEC & Canonical README Check:** Scanned `data/snapshot.json`, `js/tactical_map.js`, and `SYNC_STATE.md` for private Sheet/Drive IDs, personal `@gmail.com` emails, API keys, PATs, PEM blocks, and internal non-export planning blocks — **PASSED (0 findings)**. Verified canonical `README.md` (`Robert Brian Huerta`, `@huertamor`, `Why I Built GTRAX`, `gtrax-contact@yourdomain.com`) — **UNTOUCHED / PASSED**.
- **Automated COP GeoMap Integration & Mobile Check:** Executed ESM DOM/Leaflet harness against live `data/snapshot.json` and `data/osint_feeds.json` — verified `350` cross-linked evidence popups, `7d`/`30d`/`All` scrubber filtering (`177` / `182` / `187` events), `0` viewport pan/zoom resets or map rebuilds across all layer toggles & drawer interactions, graceful fallback under simulated HTTP `429` throttling for all 4 public-domain reference overlays, required attributions (`ODbL 1.0`, `CC BY 4.0`, `Public Domain`), and mobile (`390px`) popup clamping (`<=334px`) + bottom-sheet drawer layout — **PASSED**. *(Note: Live Chrome DevTools connection timed out awaiting Chrome remote-debugging approval prompt; functional DOM/Leaflet harness verified all runtime behaviors.)*

## Active Merge-Conflict Hotspots
- `js/tactical_map.js` (modified in `6983cc6`)
- `data/snapshot.json` (modified in `6983cc6`; enriched fields preserved across hourly `sync-snapshot.yml` merges)
- `SYNC_STATE.md` (updated here)
- `README.md`, `index.html`, `js/geomap.js`, `js/renderers.js`, `apps-script/Code.gs`, `.github/workflows/sync-snapshot.yml` (untouched)

## Handoff Convention
1. Antigravity updates `SYNC_STATE.md` on each push to `main`.
2. Gemini inspects live `main` HEAD and `SYNC_STATE.md` before building the next patch.
3. Standardized handoff header:  
   `SOURCE: Gemini · ARC-XXX · base <sha> · <patch-zip-name>`

## Recent Sync Log
- `2b27960` (2026-12-30) — `fix(ui): eliminate Defense Budgets empty-space overflow, split 37 Factbook macro baselines & optimize table density`
- `29be9d3` (2026-12-30) — `chore(data): sync GTRAX 13-tab snapshot`
- `ff1b946` (2026-12-30) — `chore(sync): update SYNC_STATE.md with 6983cc6`
- `6983cc6` (2026-12-30) — `feat(cop): expand GeoMap with Factbook dossiers, COP toggles, evidence cards & public-domain overlays`
- `e08ede6` (2026-12-29) — `chore(osint): automated sweep update`
- `7630e73` (2026-12-29) — `chore(data): sync GTRAX 13-tab snapshot`
- `a601154` (2026-12-28) — `chore(sync): update SYNC_STATE.md with 8c7ebd0`
- `8c7ebd0` (2026-12-28) — `feat(ui): collapse 21-tab bar into GTRAX logo dropdown directory`
- `85a6e8b` (2026-12-28) — `chore(sync): update SYNC_STATE.md with 10e78fb`
- `10e78fb` (2026-12-28) — `feat(ui): place GeoMap first above Cross-Market Alerts & add translucent Catalyst detail overlay`
- `2947c36` (2026-12-28) — `chore(sync): update SYNC_STATE.md with 32f83c5`
- `32f83c5` (2026-12-28) — `fix(ui): dock Spot Report & Stream under GeoMap and height-lock Catalyst Calendar rail`
- `8cce7e3` (2026-12-28) — `chore(sync): update SYNC_STATE.md with 5922f11`
- `5922f11` (2026-12-28) — `feat(arc-070): add BLUF/ICOD tearline, GeoMap 7d/30d/All filter, gps_quality_daily (ODbL 1.0) & sync R112-R120 + OS-276-284`
- `761c698` (2026-12-28) — `chore(sync): update SYNC_STATE.md with 8ac6c65`
- `8ac6c65` (2026-12-28) — `feat(arc-069): supersede KICZ A0059/26 with A0060/26, add allied NOTAMs & sync snapshot (R99-R111)`
