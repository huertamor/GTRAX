# GTRAX Sync State

Public-safe synchronization ledger between the GTRAX live repository and handoff patches.  
**Classification:** `UNCLASSIFIED // OSINT` · Zero secrets, private Sheet IDs, or personal contact data stored here.

- **Last Synced Commit:** `8ac6c65` (`feat(arc-069): supersede KICZ A0059/26 with A0060/26, add allied NOTAMs & sync snapshot (R99-R111)`; base `462b457`)
- **Latest Archive Revision:** `ARC-069` (67 total Archive revisions)
- **Last Patch ZIP:** `GTRAX-arc069-notam-sync-patch.zip`
- **Last Updated (UTC):** `2026-12-28T18:42:00Z` (`281842Z DEC 26`)
- **Live Site:** https://huertamor.github.io/GTRAX/

## Dataset Snapshot Counts
- **Backing Tabs:** `13` (private Google Sheet; ID redacted)
- **Weekday Monitor Feed:** `101` alerts (synced through `R111` NOTAMs & `ARC-069`)
- **Innovation Portfolio (`INN-*`):** `49` entries (`INN-01`–`INN-49`, incl. `INN-06`/`INN-21` Rafael–Anduril notes)
- **OSINT Sources:** `451` Unified Hub / `248` Sources / `699` Total (`451` + `248`; incl. `OS-273`–`OS-275`)
- **Archive Revisions:** `67` (`ARC-001`–`ARC-069`)
- **Strategic Scenarios:** `23` (`SC-01`–`SC-23`)
- **Restrictions Overlay:** `12` entries (`KICZ A0059/26` marked `superseded`; `KICZ A0060/26` `active` thru `2026-12-29T14:00:00Z`; UK `V0040/26`, Canada `H8300/26`, France `F2654/26`, Mexico `B6241/26` `advisory`)
- **Forensics Test #1 Principals:** `6` (AP photo confirmation adds CIA Director John Ratcliffe & DNI Jay Clayton)
- **Markets Directory:** `119` public instruments (`111` Allied/Global, `8` Benchmark-Only)
- **OSINT Sweep Pipeline:** `4` pure-ESM adapters (`nasa_firms`, `opensanctions`, `opensky`, `noaa_swpc`) via standalone `.github/workflows/osint-feeds.yml`

## Modified Files in `GTRAX-arc069-notam-sync-patch.zip`
- `data/snapshot.json` (`ARC-069` archive entry; `monitorFeed=101`, `unifiedHub=451`, `sources=248` / `total=699`, `archive=67`, `restrictions=12` with `KICZ A0059/26` superseded & `A0060/26` + allied NOTAMs added, unverified `Dec 29, 09:00 UTC` badge removed noting `09:00 EST` vs `UTC` confusion, `principals=6`; `meta.spreadsheetId` redacted)
- `js/tactical_map.js` (1-line update so MUFH corridor polylines trigger on `mufh-kicz-a0060-26 || mufh-kicz-a0059-26`)
- `js/briefing_forensics.js` (default revision tag bumped to `ARC-069`)
- `SYNC_STATE.md` (updated — this file)

## Active Merge-Conflict Hotspots
- `apps-script/Code.gs` (untouched here)
- `.github/workflows/sync-snapshot.yml` (untouched here)
- `js/renderers.js` (untouched here)
- `js/dossiers.js` (untouched here)
- `js/tactical_map.js` (modified — 1-line corridor ID check)
- `index.html` (untouched here)
- `js/app.js` (untouched here)
- `data/snapshot.json` (modified)

## Handoff Convention
1. Antigravity updates `SYNC_STATE.md` on each push to `main`.
2. Gemini inspects live `main` HEAD and `SYNC_STATE.md` before building the next patch.
3. Standardized handoff header:  
   `SOURCE: Gemini · ARC-XXX · base <sha> · <patch-zip-name>`

## Recent Sync Log
- `8ac6c65` (2026-12-28) — `feat(arc-069): supersede KICZ A0059/26 with A0060/26, add allied NOTAMs & sync snapshot (R99-R111)`
- `462b457` (2026-12-28) — `chore(osint): automated sweep update`
- `fd5274d` (2026-12-28) — `feat(arc-068): add pure-ESM OSINT feed pipeline, osint-feeds workflow & Sweep Delta strip`
- `acd1df8` (2026-12-28) — `chore(sync): update SYNC_STATE.md with 97962b6`
- `97962b6` (2026-12-28) — `fix(arc-066/067): fix GeoMap toggle reset bug, add restrictions overlay & SC-23 BDA inset`
- `aaccecb` (2026-12-28) — `chore(sync): update SYNC_STATE.md with 7f40dbc`
- `7f40dbc` (2026-12-28) — `feat(arc-065): refresh Forensics Test #1 (CBS 10:56 + R98 Q&A) & sync snapshot R94–R98`
