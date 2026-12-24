# GTRAX — Global Defense & Cross-Market Intelligence Tracker

A modular, static, multipolar intelligence dashboard designed for GitHub Pages. GTRAX synthesizes unclassified public OSINT, open-spectrum SIGINT, ethical public HUMINT, capital-markets exposure, nuclear deterrence, and the AI/Tech/IC nexus in one browser-native workspace.

## Three-Pillar Framework
1. **Policymakers:** Treaty compliance, export controls (`S. 6088`, `H.R. 1042`), NRC/FERC grid reform, and 12 prioritized U.S. policy recommendations (`PR-01`–`PR-12`).
2. **Finance & Capital Power Players:** 169 tracked primes, defense-tech challengers, sub-tier suppliers, nuclear fuel-cycle/SMR plays, hyperscalers, and cross-market proxies.
3. **Military Professionals:** Geostrategic theater coverage, 23 threat vectors (`TH-01`–`TH-23`), 20 public APT profiles, 80-entry Multi-Platform Intel Blueprint, 121 Telegram OSINT channels, and military DTG catalyst calendar (`DDHHMMZ MMM YY` UTC / PT).

## 15-Tab Snapshot Baseline (`./data/snapshot.json`)
- **Core Primes & ETFs:** 12 (8 primes, 4 ETFs)
- **Global & Defense-Tech:** 33 companies
- **Adjacent Layers & Macro:** 14 cross-market proxies
- **Contract & Catalyst Log:** 10 logged entries
- **Global Source Directory:** 206 verified sources (+ Legacy Domain Migration notes)
- **Power Players & Mailing Lists:** 169 deduplicated entities
- **Catalyst DTG Calendar:** 12 entries (plus cross-tab consolidated Visual Calendar & `.ics` export)
- **Weekday Monitor Feed:** 11 logged alerts
- **Telegram OSINT Sources:** 121 channels (Unicode-safe deduplication)
- **Threat Summaries:** **23** threat vectors (`TH-01`–`TH-23`), 20 APTs, 8 precedents, 4 CISA feeds, 6 CISA advisories
- **Multi-Platform Intel Blueprint:** 80 entries (`BP-01`–`BP-80`) + 10-language copyable queries
- **Nuclear & Strategic Capital:** 34 entities, 10 state deterrence profiles, 12 policy/treaty catalysts
- **AI, Tech & IC Nexus:** 28 entities, 9 DoW/IC programs/rules, 7 state/bloc comparison profiles, 12 policy recs (`PR-01`–`PR-12`)

## Local Testing
Because ES modules (`type="module"`) and `fetch('./data/snapshot.json')` require HTTP rather than `file://`, serve the `GTRAX/` folder locally over HTTP:

```bash
cd GTRAX
python3 -m http.server 8000
# Open http://localhost:8000
```

## GitHub Pages Deployment
1. Push this repository to GitHub (e.g., `huertamor/GTRAX`).
2. In **Settings → Pages**, select **Deploy from a branch** → `main` / `/ (root)`.
3. The included `.nojekyll` file ensures GitHub Pages serves all modules and `./data/snapshot.json` directly under `/GTRAX/`.

## Optional Private Live Google Sheets Sync
This public repository contains **zero hardcoded secrets, API keys, or private Sheet IDs**. To connect your private Google Sheet:
1. Open your Google Sheet → **Extensions → Apps Script**, paste `./apps-script/Code.gs`, replace `<YOUR_PRIVATE_SHEET_ID>` and `REPLACE_WITH_LONG_RANDOM_SECRET`, and deploy as a read-only Web App.
2. In GTRAX, click **Settings** in the top bar and enter your Web App URL and `?key=` secret (stored **only** in your browser's `localStorage`).

## Disclaimer
All data is compiled from strictly lawful, unclassified public sources (OSINT, open-spectrum SIGINT, and ethical public HUMINT) with transparent bias/reliability tagging across multipolar blocs. Provided for research and informational analysis only—not personalized investment, legal, or operational advice.
