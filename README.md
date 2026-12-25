# GTRAX — Global Defense & Cross-Market Intelligence Tracker

> **Live App:** https://huertamor.github.io/GTRAX/  
> **Release:** `v2.10` · **Architecture:** 22-tab backing model · **Archive:** `ARC-001`–`ARC-014` · **Status:** Active

---

## Why I Built GTRAX

Modern strategic risk doesn't live in silos, yet nearly every tool forces you to read it that way.

Defense and intelligence reporting tracks troop movements, procurement, and cyber posture. Macro and equity desks track multiples, budgets, and supply-chain pricing. Washington analysts track legislation, lobbying filings, and think-tank doctrine. By the time a signal crosses from a battlefield, a ministry press release, or a Senate disclosure into a market decision, most readers are already looking at stale summaries.

**GTRAX exists to close that gap.** My ambition is to build a single, austere, open-source operating picture where **policymakers**, **capital allocators**, and **military professionals** can inspect the same verified facts side by side—without paying for bloated institutional terminals, wading through noisy feeds, or guessing which numbers are real.

### Design Philosophy
- **Signal over spectacle:** Flat dark-obsidian palette, hairline grids, zero decorative clutter, zero animations. Every pixel is built to be read fast under pressure, on desktop or phone.
- **Radical honesty about uncertainty:** Unverified names, unreconciled secondary estimates, and missing disclosures are labeled plainly—never smoothed over or fabricated. Sources carry Admiralty reliability grading (`A–F`).
- **Strictly lawful, unclassified OSINT:** Built entirely from public government filings, official institutional releases, verified datasets, and optional user-supplied commercial API keys stored locally in the browser.
- **Built to audit itself:** Open forecasts are tracked with live Brier scoring, structural changes are logged immutably (`ARC-001`–`ARC-014`), and model projections carry explicit disclaimers.

---

## About the Creator

**Robert Brian Huerta** (`@huertamor`) is an independent builder and analyst focused on the intersection of global security, defense industrial policy, and cross-market intelligence. He designed GTRAX to turn fragmented open-source reporting, public filings, and geopolitical data into a fast, disciplined, decision-ready operating picture—built with the restraint of a cockpit instrument and the rigor of an institutional brief.

*Connect:* GitHub [@huertamor](https://github.com/huertamor) · Inquiries [gtrax-contact@yourdomain.com](mailto:gtrax-contact@yourdomain.com)

---

## What's Inside (`v2.10`)

- **Geostrategic World Map & DTG Calendar Rail:** Zero-CDN Natural Earth coastline map with theater presets, timeline scrubber, coordinate HUD, spot-report drawers, and click-to-pan catalyst calendar.
- **Toggleable Tactical Layers:** `Conflicts` (verified OSINT markers + DeepStateMap/Liveuamap/ACLED/ISW links), `Maritime` (10 corridors + optional `localStorage` `aisstream.io` live AIS hook), `Air: Mil` (throttled `adsb.lol` hook with strategic hub fallback), and `Air: Comm` (trunk corridors + Flightradar24/ADS-B Exchange links).
- **Cross-Market Impact Alerts:** `ALT-01`–`ALT-09` mapping geopolitical catalysts directly to market exposure.
- **Equity Deep-Dive & Scenario Bands:** Interactive `1Y | 5Y | 10Y | MAX` charts across 18 defense, semiconductor, and critical-material tickers with vertical catalyst markers and 3-band threat-adjusted sensitivity (`SCENARIO MODEL // NOT INVESTMENT ADVICE`).
- **22-Tab Intelligence Footprint:**
  - `204` Power Players & Mailing Lists (primes, defense-tech VC/PE/private credit, sovereign wealth funds, semis, commodities, maritime/war-risk underwriters)
  - `238` Unified Intel & OSINT Hub entries (`A–F` source grading) · `246` Global Source Directory entries (incl. all 18 U.S. IC public feeds)
  - `30` Academia & Think Tanks (`14` Non-U.S. centers, Tier-1 directors verified)
  - `34` Lobbying & Influence Groups (Trade Assoc., K-Street, Prime In-House GR incl. BAE Systems US, FEC-verified PACs, FARA)
  - `35` Country & Regional Profiles · `30` Defense Budgets (`$1,307.91B`) · `28` Supply-Chain Bottlenecks
  - `23` Threat Vectors · `9` Strategic Scenarios · `14` Open Forecasts (live Brier scoring)
- **Mobile-First Controls:** Touch drag + pinch-zoom map, `<select>` mobile tab switcher, sticky table columns, and bottom-sheet drawers.
- **Cookieless Analytics:** Optional GoatCounter telemetry (`js/analytics.js`) respecting DNT/GPC—zero cookies, IPs, or PII.

---

## Architecture & Auto-Sync

- **Frontend:** Static HTML/CSS/ES modules hosted on GitHub Pages (`.nojekyll`, cache-busted `?v=2.10`).
- **Data Pipeline:** A private, restricted backing workbook feeds a read-only Apps Script proxy (`apps-script/Code.gs`, 22-tab allowlist). A scheduled GitHub Action (`.github/workflows/sync-snapshot.yml`, Mon–Fri `02:00 UTC` + manual dispatch) validates and commits fresh `data/snapshot.json` snapshots automatically via repository secrets (`GTRAX_PROXY_URL`, `GTRAX_PROXY_KEY`).
- **Zero Secrets in Repo:** No private Sheet IDs, API keys, tokens, or personal emails exist in this repository. Optional third-party keys (e.g., AIS stream, GoatCounter endpoint) live solely in the user's browser `localStorage`.

---

## Disclaimers

- **Not Investment Advice:** Equity charts and Bull/Base/Bear scenario bands are analytical sensitivity models derived from open-source threat assessments, not financial recommendations.
- **Unclassified OSINT Only:** GTRAX contains no classified material, dark-web sourcing, or fabricated live positions/prices.
