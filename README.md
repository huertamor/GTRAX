# GTRAX v2.20 — Austere Defense & Cross-Market Intelligence Terminal

Modular, static, performance-first GitHub Pages dashboard (`25T // v2.20 // COP`) with zero decorative bloat, zero-CDN Natural Earth 110m Geostrategic World Map, docked Catalyst DTG Calendar rail, and Cross-Market Impact Alert System (`ALT-01`–`ALT-09`).

## 20-Tab Consolidated Snapshot (`./data/snapshot.json`)
- **Global Source Directory:** **246** verified sources (Wave 1 global expansion incl. 18 U.S. IC agencies)
- **Defense Industrial Supply Chain:** **28** bottlenecks (`SC-M01`–`SC-M28`, incl. Panama Canal & Peru Chancay)
- **Country & Regional Intelligence Profiles:** **35** profiles (`CP-01`–`CP-35`)
- **Global Defense Budgets & Procurement:** **30** countries/blocs (`$1,307.91B` verified numeric total)
- **Unified Intel & OSINT Hub:** **238** entries (`80` Blueprint + `121` Telegram + `37` New Dec 2026)
- **Threat Summaries:** **23** threat vectors (`TH-01`–`TH-23`), **20** APTs, **34** precedents (`HP-07 = 2024`), **4** CISA feeds, **6** CISA advisories
- **AI, Tech & IC Nexus:** **28** entities, **9** DoW/IC programs, **7** state/bloc profiles, **12** policy recs, **8** Federal/Military/IC AI Bots
- **Nuclear & Strategic Capital:** **34** entities, **10** state deterrence profiles, **12** policy/treaty catalysts
- **Power Players:** **169** | **Core Primes & ETFs:** **12** | **Global & Defense-Tech:** **33** | **Contracts:** **12** (`$846.70B` rollup) | **Adjacent Macro:** **14**
- **Weekday Monitor Feed:** **13** | **Catalyst DTG Calendar:** **12** | **Archive Revisions:** **11** (`ARC-001`–`ARC-011`)

## Local Testing & GitHub Pages
```bash
cd GTRAX
python3 -m http.server 8000
# Open http://localhost:8000
```
Deploy via **Settings → Pages → `main` / `/ (root)`**. `.nojekyll` is included.

## Hands-Free Daily Sync (`.github/workflows/sync-snapshot.yml`)
1. Deploy `apps-script/Code.gs` inside your private Sheet (`Execute as: Me`, `Who has access: Anyone`) and copy the Web App URL + your random `PROXY_KEY`.
2. In GitHub → **Settings → Secrets and variables → Actions**, add two repository secrets: `GTRAX_PROXY_URL` and `GTRAX_PROXY_KEY`.
3. In **Settings → Actions → General → Workflow permissions**, enable **Read and write permissions**.
4. The workflow runs automatically weekdays at `02:00 UTC` (~6 PM PT Mon–Fri), validates JSON keys and non-zero rows before overwriting `data/snapshot.json`, and commits only when changed.
5. Run it anytime with 1 click under **Actions → Sync GTRAX Snapshot → Run workflow**.

## Analytics Setup (GoatCounter)
1. Create a free cookieless site at [goatcounter.com](https://www.goatcounter.com/) and copy your endpoint (`https://YOURCODE.goatcounter.com/count`).
2. Paste it into **Cfg → GoatCounter Endpoint** (stored locally in `localStorage`) or set `<meta name="gtrax-goatcounter" content="https://YOURCODE.goatcounter.com/count" />` in `index.html`.
3. Leave it blank for zero external requests / zero 404s; local anonymous event counts remain viewable in **Cfg → Local Stats** (`gtrax_usage_local_v1`).
4. Respects `navigator.doNotTrack === '1'` and `navigator.globalPrivacyControl === true` automatically (`NO COOKIES // AGGREGATE TELEMETRY`).

## v2.16 — Executive Brief (PDB)
- Syncs Tab 25 (`Executive Brief (PDB)`): Living daily edition metadata, Prior Edition Delta, BLUF (4 priorities), 6 Domain Briefs, 5 COA Decision Matrix rows, and 10 Near-Term DTG Catalysts plus `ARC-019`.
- Preserves all `v2.15` mobile & touch optimizations.

## v2.17 — PDB Midday Turnover (M1)
- Syncs `PDB-2026-12-25-M1` (`251959Z DEC 26`): 4 Delta rows, 4 BLUF, 6 Domains, 5 COAs, 10 Watchlist rows (`100001Z JAN 27` marked `Superseded / Horizon Watch (extended +6 mos)`).
- Adds 7 new `Weekday Monitor Feed` rows (`23` total) and `ARC-020` (`20` archive rows).

## v2.18 — P2–P4 Data Hygiene Cleanup & Patriot Transfer
- Syncs `Weekday Monitor Feed` (`24` rows, incl. U.S.–NATO Patriot transfer for Ukraine, 0 empty trailing rows).
- Consolidates APT & RaaS roster into `Cyber` (`74` total: `21` Blue, `12` Red, `15` White, `26` Black Hat incl. APT31, Andariel, NSO Group, Intellexa); `Threat Summaries` displays a consolidation pointer.
- Deduplicates `Global Source Directory` (`242`) and `Unified Intel & OSINT Hub` (`213`); logs `ARC-021` (`21` archive rows).

## v2.19 — Functional 3-Lens Engine & Tab 19 Unclassified IC Profiles
- Makes `All | Policymaker | Capital | Military` dynamically persist (`gtrax_lens`), highlight priority nav tabs without hiding any, auto-set GeoMap tactical layers, float matching `PDB` COAs, and re-rank Alerts, Calendar DTGs, and Monitor Feed.
- Enriches `Countries` (`35` profiles) with 4 unclassified OSINT columns (Agencies, Public Leadership, Official HQ/Commands, Missions & Oversight) and syncs `ARC-022` (`22` archive rows).
