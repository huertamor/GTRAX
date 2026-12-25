# GTRAX v3 — Austere Defense & Cross-Market Intelligence Terminal

Modular, static, performance-first GitHub Pages dashboard designed for high-density institutional analysis with zero decorative bloat.

## 14-Tab Consolidated Snapshot (`./data/snapshot.json`)
- **Unified Intel & OSINT Hub:** **238** entries (`80` Blueprint + `121` Telegram + `37` New Dec 2026 incl. 14 GitHub/NSA repos)
- **Global Source Directory:** **217** verified sources (incl. 18 U.S. IC agencies)
- **Threat Summaries:** **23** threat vectors (incl. `TH-23` ARTEX-class), **20** APTs, **8** precedents, **4** CISA feeds, **6** CISA advisories
- **AI, Tech & IC Nexus:** **28** entities, **9** DoW/IC programs/rules, **7** state/bloc profiles, **12** policy recs (`PR-01`–`PR-12`), **8** Federal/Military/IC AI Programs & Bots (incl. `America.gov` & `GenAI.mil`)
- **Nuclear & Strategic Capital:** **34** entities, **10** state deterrence profiles, **12** policy/treaty catalysts
- **Weekday Monitor Feed:** **13** rows (incl. Dec 24 `S. 6088` veto-signal reversal & Bangladesh Air Force / China CATIC J-10CE deal)
- **Power Players:** **169** entities | **Core Primes & ETFs:** **12** | **Global & Defense-Tech:** **33** | **Contracts:** **12** | **Adjacent Macro:** **14** | **Catalyst DTGs:** **12**

## Local Testing & GitHub Pages
```bash
cd GTRAX
python3 -m http.server 8000
# Open http://localhost:8000
```
Deploy via **Settings → Pages → `main` / `/ (root)`**. `.nojekyll` is included.

## Private Live Sync (Zero Secrets Committed)
Configure your Apps Script Web App URL (`./apps-script/Code.gs`), optional `?key=` secret, or Sheet ID inside **Cfg** (stored strictly in browser `localStorage`).
