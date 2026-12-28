# GTRAX Sync State

Public-safe synchronization ledger between the GTRAX live repository and handoff patches.  
**Classification:** `UNCLASSIFIED // OSINT` · Zero secrets, private Sheet IDs, or personal contact data stored here.

- **Last Synced Commit:** `fd5274d` (`feat(arc-068): add pure-ESM OSINT feed pipeline, osint-feeds workflow & Sweep Delta strip`; base `acd1df8`)
- **Latest Archive Revision:** `ARC-068` (66 total Archive revisions)
- **Last Patch ZIP:** `GTRAX-osint-pipeline-patch.zip`
- **Last Updated (UTC):** `2026-12-28T17:28:00Z` (`281728Z DEC 26`)
- **Live Site:** https://huertamor.github.io/GTRAX/

## Dataset Snapshot Counts
- **Backing Tabs:** `13` (private Google Sheet; ID redacted)
- **Weekday Monitor Feed:** `88` alerts (`49` reviewed, `39` unreviewed — incl. `R94–R98`)
- **Innovation Portfolio (`INN-*`):** `49` entries (`INN-01`–`INN-49`)
- **OSINT Sources:** `448` Unified Hub / `248` Sources / `696` Total (`448` + `248`)
- **Archive Revisions:** `66` (`ARC-001`–`ARC-068`)
- **Strategic Scenarios:** `23` (`SC-01`–`SC-23`)
- **Markets Directory:** `119` public instruments (`111` Allied/Global, `8` Benchmark-Only)
- **OSINT Sweep Pipeline:** `4` pure-ESM adapters (`nasa_firms`, `opensanctions`, `opensky`, `noaa_swpc`) via standalone `.github/workflows/osint-feeds.yml`

## Modified / Added Files in `GTRAX-osint-pipeline-patch.zip`
- `scripts/sources/nasa_firms.mjs` (new — NASA FIRMS active thermal hotspot adapter; graceful `pending_key` fallback)
- `scripts/sources/opensanctions.mjs` (new — OpenSanctions US OFAC SDN public catalog / optional key lookup)
- `scripts/sources/opensky.mjs` (new — OpenSky FL/Cuba watch-box flights adapter)
- `scripts/sources/noaa_swpc.mjs` (new — NOAA SWPC space-weather alerts adapter)
- `scripts/run_osint_sweep.mjs` (new — `Promise.allSettled()` orchestrator, Crucix-style `sweepDelta`, `FLASH/PRIORITY/ROUTINE` dedup)
- `.github/workflows/osint-feeds.yml` (new — standalone scheduled cron + `workflow_dispatch`; does not touch `sync-snapshot.yml`)
- `data/osint_feeds.json` (new — honest initial seed, zero fake live readings)
- `data/api_manifest.json` (new — read-only OpenAPI 3.1 static endpoint descriptor)
- `js/sweep_delta.js` (new — compact Sweep Delta & Feed Health strip renderer)
- `js/pulse_strip.js` (minimal 3-line mount hook for `#sweep-delta-slot`)
- `data/snapshot.json` (`ARC-068` archive entry; `archive=66`)
- `SYNC_STATE.md` (updated — this file)

## Active Merge-Conflict Hotspots
- `apps-script/Code.gs`
- `.github/workflows/sync-snapshot.yml` (untouched here)
- `js/renderers.js` (untouched here)
- `js/dossiers.js` (untouched here)
- `js/tactical_map.js` (untouched here)
- `index.html` (untouched here)
- `js/app.js` (untouched here)
- `data/snapshot.json`

## Handoff Convention
1. Antigravity updates `SYNC_STATE.md` on each push to `main`.
2. Gemini inspects live `main` HEAD and `SYNC_STATE.md` before building the next patch.
3. Standardized handoff header:  
   `SOURCE: Gemini · ARC-XXX · base <sha> · <patch-zip-name>`

## Recent Sync Log
- `fd5274d` (2026-12-28) — `feat(arc-068): add pure-ESM OSINT feed pipeline, osint-feeds workflow & Sweep Delta strip`
- `acd1df8` (2026-12-28) — `chore(sync): update SYNC_STATE.md with 97962b6`
- `97962b6` (2026-12-28) — `fix(arc-066/067): fix GeoMap toggle reset bug, add restrictions overlay & SC-23 BDA inset`
- `aaccecb` (2026-12-28) — `chore(sync): update SYNC_STATE.md with 7f40dbc`
- `7f40dbc` (2026-12-28) — `feat(arc-065): refresh Forensics Test #1 (CBS 10:56 + R98 Q&A) & sync snapshot R94–R98`
- `971af86` (2026-12-28) — `chore(sync): update SYNC_STATE.md with 5ab77a4`
