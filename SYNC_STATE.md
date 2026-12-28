# GTRAX Sync State

Public-safe synchronization ledger between the GTRAX live repository and handoff patches.  
**Classification:** `UNCLASSIFIED // OSINT` · Zero secrets, private Sheet IDs, or personal contact data stored here.

- **Last Synced Commit:** `8c7ebd0` (`feat(ui): collapse 21-tab bar into GTRAX logo dropdown directory`; base `85a6e8b`)
- **Latest Archive Revision:** `ARC-070` (`68` cumulative repo revisions; Sheet `R71` = `65`)
- **Last Patch ZIP:** `GTRAX-arc070-osint-enhancements-patch.zip`
- **Last Updated (UTC):** `2026-12-28T22:36:00Z` (`282236Z DEC 26`)
- **Live Site:** https://huertamor.github.io/GTRAX/

## Dataset Snapshot Counts
- **Backing Tabs:** `13` (private Google Sheet; ID redacted)
- **Weekday Monitor Feed:** `110` alerts (synced through `R112–R120`, incl. S2 Underground audit `R120`)
- **Catalysts & Forecasts:** `26` entries (incl. `R62` UNSC Cuba `291500Z DEC 26`, `R63` FAA `KICZ A0060/26`)
- **Innovation Portfolio (`INN-*`):** `49` in snapshot (`50` in Sheet incl. `INN-50` CX2 Inc.)
- **OSINT Sources:** `460` Unified Hub / `248` Sources / `708` Total (`OS-276` S2 Underground `C/4`; `OS-277`–`OS-284` incl. `adsb.lol` ODbL 1.0)
- **Archive Revisions:** `68` cumulative in repo (`ARC-070`; Sheet `R71` = `65`)
- **Strategic Scenarios:** `23` (`SC-01`–`SC-23`)
- **Restrictions Overlay:** `12` entries (`KICZ A0059/26` `superseded`; `KICZ A0060/26` `active` thru `2026-12-29T14:00:00Z`; allied advisories active; `FAA Boundary_Airspace` / `MIRTA` documented as deferred opt-in OFF)
- **OSINT Sweep Pipeline:** `5` pure-ESM adapters (`nasa_firms`, `opensanctions`, `opensky`, `noaa_swpc`, `gps_quality_daily` ODbL 1.0) via standalone `.github/workflows/osint-feeds.yml`

## Modified / Added Files in `GTRAX-arc070-osint-enhancements-patch.zip`
- `data/snapshot.json` (synced `R112–R120`, `Catalysts!R62–R63`, `OS-276` `C/4`, `OS-277`–`OS-284` -> `460` Unified / `708` Total, `blufTearline` + `ICOD`, `deferredLayers`, `ARC-070`; `meta.spreadsheetId` redacted)
- `js/pulse_strip.js` (added `UNCLASSIFIED // OSINT` `BLUF // TEARLINE` bar + `ICOD` staleness badge tied to `generatedAtUtc` / `icodUtc`)
- `js/tactical_map.js` (added viewport-preserving rolling `7d / 30d / All` time-window gating + `FAA/MIRTA: OFF` deferred opt-in badge)
- `scripts/sources/gps_quality_daily.mjs` (new — pure-ESM `adsb.lol` ODbL 1.0 adapter implementing all 5 verified `OS-284` noise-filtering rules & non-attributive spoofing candidate flags)
- `scripts/run_osint_sweep.mjs` (registered `gps_quality_daily` under `Promise.allSettled()`; bumped revision to `ARC-070`)
- `SYNC_STATE.md` (updated — this file)

## Active Merge-Conflict Hotspots
- `apps-script/Code.gs` (untouched here)
- `.github/workflows/sync-snapshot.yml` (untouched here)
- `js/renderers.js` (untouched here)
- `js/dossiers.js` (untouched here)
- `js/tactical_map.js` (modified — rolling `7d/30d/All` window gating, in-place)
- `index.html` (untouched here)
- `js/app.js` (untouched here)
- `data/snapshot.json` (modified)

## Handoff Convention
1. Antigravity updates `SYNC_STATE.md` on each push to `main`.
2. Gemini inspects live `main` HEAD and `SYNC_STATE.md` before building the next patch.
3. Standardized handoff header:  
   `SOURCE: Gemini · ARC-XXX · base <sha> · <patch-zip-name>`

## Recent Sync Log
- `8c7ebd0` (2026-12-28) — `feat(ui): collapse 21-tab bar into GTRAX logo dropdown directory`
- `85a6e8b` (2026-12-28) — `chore(sync): update SYNC_STATE.md with 10e78fb`
- `10e78fb` (2026-12-28) — `feat(ui): place GeoMap first above Cross-Market Alerts & add translucent Catalyst detail overlay`
- `2947c36` (2026-12-28) — `chore(sync): update SYNC_STATE.md with 32f83c5`
- `32f83c5` (2026-12-28) — `fix(ui): dock Spot Report & Stream under GeoMap and height-lock Catalyst Calendar rail`
- `8cce7e3` (2026-12-28) — `chore(sync): update SYNC_STATE.md with 5922f11`
- `5922f11` (2026-12-28) — `feat(arc-070): add BLUF/ICOD tearline, GeoMap 7d/30d/All filter, gps_quality_daily (ODbL 1.0) & sync R112-R120 + OS-276-284`
- `7606b97` (2026-12-28) — `chore(data): sync GTRAX 13-tab snapshot`
- `761c698` (2026-12-28) — `chore(sync): update SYNC_STATE.md with 8ac6c65`
- `8ac6c65` (2026-12-28) — `feat(arc-069): supersede KICZ A0059/26 with A0060/26, add allied NOTAMs & sync snapshot (R99-R111)`
- `462b457` (2026-12-28) — `chore(osint): automated sweep update`
- `fd5274d` (2026-12-28) — `feat(arc-068): add pure-ESM OSINT feed pipeline, osint-feeds workflow & Sweep Delta strip`
- `acd1df8` (2026-12-28) — `chore(sync): update SYNC_STATE.md with 97962b6`
- `97962b6` (2026-12-28) — `fix(arc-066/067): fix GeoMap toggle reset bug, add restrictions overlay & SC-23 BDA inset`
