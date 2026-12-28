# GTRAX Sync State

Public-safe synchronization ledger between the GTRAX live repository and handoff patches.  
**Classification:** `UNCLASSIFIED // OSINT` · Zero secrets, private Sheet IDs, or personal contact data stored here.

- **Last Synced Commit:** `97962b6` (`fix(arc-066/067): fix GeoMap toggle reset bug, add restrictions overlay & SC-23 BDA inset`; base `aaccecb`)
- **Latest Archive Revision:** `ARC-067` (65 total Archive revisions; cumulative with `ARC-066`)
- **Last Patch ZIP:** `GTRAX-sc23-bda-mapfix-patch.zip`
- **Last Updated (UTC):** `2026-12-28T17:06:00Z` (`281706Z DEC 26`)
- **Live Site:** https://huertamor.github.io/GTRAX/

## Dataset Snapshot Counts
- **Backing Tabs:** `13` (private Google Sheet; ID redacted)
- **Weekday Monitor Feed:** `88` alerts (`49` reviewed, `39` unreviewed — incl. `R94–R98`)
- **Innovation Portfolio (`INN-*`):** `49` entries (`INN-01`–`INN-49`)
- **OSINT Sources:** `448` Unified Hub (`OS-263`–`OS-272`) / `248` Sources / `696` Total (`448` + `248`)
- **Archive Revisions:** `65` (`ARC-001`–`ARC-067`)
- **Strategic Scenarios:** `23` (`SC-01`–`SC-23`)
- **Markets Directory:** `119` public instruments (`111` Allied/Global, `8` Benchmark-Only)
- **Briefing Forensics Cases:** `1` (`VBF-001` Test #1 — CBS News `10:56` timestamped audit + R98 Q&A + OOB block)
- **Restrictions Overlay Items:** `8` (`restrictionsOverlay` + `10` corridors; live ISO-8601 UTC auto-gating every 60s)
- **PDB Edition:** `PDB-2026-12-28` (`281413Z DEC 26`)

## Modified Files in `GTRAX-sc23-bda-mapfix-patch.zip` (Cumulative `ARC-066` + `ARC-067`)
- `js/tactical_map.js` (`ARC-066` `RESTRICTIONS` overlay with 60s auto-gating + `ARC-067` fix for Map Toggle Reset Bug — in-place layer/legend/panel toggles & `lastCenter`/`lastZoom` persistence)
- `js/dossiers.js` (embedded `SC-23` schematic Port of Havana Strike & BDA Inset Map + BDA Status Callout Card + `"Open Full Cuba View on GeoMap →"` button)
- `data/snapshot.json` (`restrictionsOverlay` [`ARC-066`] + `ARC-067` archive entry; `archive=65`)
- `SYNC_STATE.md` (updated — this file)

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
- `97962b6` (2026-12-28) — `fix(arc-066/067): fix GeoMap toggle reset bug, add restrictions overlay & SC-23 BDA inset`
- `aaccecb` (2026-12-28) — `chore(sync): update SYNC_STATE.md with 7f40dbc`
- `7f40dbc` (2026-12-28) — `feat(arc-065): refresh Forensics Test #1 (CBS 10:56 + R98 Q&A) & sync snapshot R94–R98`
- `971af86` (2026-12-28) — `chore(sync): update SYNC_STATE.md with 5ab77a4`
- `5ab77a4` (2026-12-28) — `feat(arc-064): add Video & Briefing Forensics module & sync snapshot`
- `89c77b4` (2026-12-28) — `chore(sync): update SYNC_STATE.md with 670412a`
