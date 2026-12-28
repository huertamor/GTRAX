# GTRAX Sync State

Public-safe synchronization ledger between the GTRAX live repository and handoff patches.  
**Classification:** `UNCLASSIFIED // OSINT` · Zero secrets, private Sheet IDs, or personal contact data stored here.

- **Last Synced Commit:** `670412a` (`chore(sync): ARC-061–063 snapshot update & add SYNC_STATE.md`; base `b3b5e35`)
- **Latest Archive Revision:** `ARC-063` (61 total Archive revisions)
- **Last Patch ZIP:** `GTRAX-arc063-sync-patch.zip`
- **Last Updated (UTC):** `2026-12-28T15:06:00Z` (`281506Z DEC 26`)
- **Live Site:** https://huertamor.github.io/GTRAX/

## Dataset Snapshot Counts
- **Backing Tabs:** `13` (private Google Sheet; ID redacted)
- **Weekday Monitor Feed:** `82` alerts (`43` reviewed, `39` unreviewed)
- **Innovation Portfolio (`INN-*`):** `49` entries (`INN-01`–`INN-49`, incl. `ARC-059` SK hynix HBM4E)
- **OSINT Sources:** `448` Unified Hub (`OS-263`–`OS-272` IP/R&D registries added) / `696` Total (`448` + `248`)
- **Archive Revisions:** `61` (`ARC-001`–`ARC-063`)
- **Strategic Scenarios:** `23` (`SC-01`–`SC-23`)
- **Markets Directory:** `119` public instruments (`111` Allied/Global, `8` Benchmark-Only)
- **SC-23 Active Airspace Notices:** FAA `KICZ A0059/26` (07:00–19:00 UTC Dec 28) & EASA `CZIB-2026-10` (thru Jan 4, 2027)
- **PDB Edition:** `PDB-2026-12-28` (`281413Z DEC 26`)

## Modified Files in `GTRAX-arc063-sync-patch.zip`
- `data/snapshot.json` (updated through `ARC-063`: `PDB-2026-12-28`, `monitorFeed` R88–R92, `catalysts` R59, `OS-263`–`OS-272`, `ARC-061`–`ARC-063`)
- `SYNC_STATE.md` (new — this file)

## Active Merge-Conflict Hotspots
- `apps-script/Code.gs`
- `.github/workflows/sync-snapshot.yml`
- `js/renderers.js`
- `js/dossiers.js`
- `js/tactical_map.js`
- `index.html`
- `js/app.js`
- `data/snapshot.json`

## Handoff Convention
1. Antigravity updates `SYNC_STATE.md` on each push to `main`.
2. Gemini inspects live `main` HEAD and `SYNC_STATE.md` before building the next patch.
3. Standardized handoff header:  
   `SOURCE: Gemini · ARC-XXX · base <sha> · <patch-zip-name>`

## Recent Sync Log
- `670412a` (2026-12-28) — `chore(sync): ARC-061–063 snapshot update & add SYNC_STATE.md`
- `b3b5e35` (2026-12-28) — `chore(data): sync GTRAX 13-tab snapshot`
- `19d81fb` (2026-12-28) — `feat(arc-059/060): INN-49 SK hynix HBM4E, SC-23 4-lane public response, KICZ A0059/26 & AAR calibration`
- `c53bca8` (2026-12-28) — `feat(sc-23): Dec 28 Port of Havana strike map, casualty tracker & OSINT OOB`
- `9ce7a83` (2026-12-28) — `chore(data): sync GTRAX 13-tab snapshot`
- `f2471dd` (2026-12-27) — `feat(markets): 119-instrument international cross-market corollary directory`
- `79ce46e` (2026-12-28) — `feat(workspace): ARC-058 48 INN-*, freshness badges, pulse strip, auto-sync pipeline`
