# GTRAX — Global Defense & Cross-Market Intelligence

> **Mispriced risk lives between the silos.**

**Live Command App:** [huertamor.github.io/GTRAX](https://huertamor.github.io/GTRAX/)  
**Classification:** Unclassified Open-Source Intelligence (`UNCLAS // OSINT COP`)  
**Current Release:** `20T // v2.8 // COP`

---

## Why GTRAX Exists

Institutional desks, defense-tech investors, export-control counsel, and military planners do not lose edge from a shortage of headlines. They lose edge because five interconnected realities sit in disconnected silos:

1. **Geopolitical escalation & strategic doctrine**
2. **Export-control law & allied procurement shifts**
3. **Mineral, semiconductor & industrial bottlenecks**
4. **Contract quality** (headline IDIQ ceilings vs. actual funded and obligated backlog)
5. **Cross-market repricing** across equities, ETFs, exchanges, currencies, and commodities

When one link snaps—a rare-earth export truce expiring, an export-control bill reversing course, a subsea cable severing, or a foreign fighter deal shifting regional deterrence—disconnected tools force analysts to stitch the implications together by hand. By the time a committee memo catches up, the mispricing is already gone.

**GTRAX** replaces that lag with a single austere, multipolar, zero-bloat decision engine. It is not built to out-spend Janes or Bloomberg on proprietary feeds. It wins on **interdisciplinary synthesis**, **strict source discipline**, and **public probabilistic accountability**.

---

## Who It Serves (Three-Pillar Lens)

A single persistent lens switcher (`All` | `Policymaker` | `Capital` | `Military`) re-frames map spot reports, alerts, equity sensitivity notes, and executive briefings across three audiences:

- **Policymakers & Trade-Control Counsel:** Legislative exposure, export-control retaliation trees, deterrence postures, and benchmarked national defense budgets.
- **Capital Power Players:** Contract-to-revenue scale, IDIQ-vs-funded clarity, supply-chain bottlenecks, cross-market alerts, and threat-adjusted equity scenarios.
- **Military & Security Professionals:** Multi-domain readiness (`Space`, `Naval`, `Territorial`, `Cyber`, `Cross-Domain`), strategic chokepoints, allied interoperability, and open-source conflict tracking.

---

## What's Inside the v2.8 Command Engine

### Austere Obsidian Tactical Interface (Zero CDN, Mobile-Ready)
- **Geostrategic World Map:** Zero-CDN embedded Natural Earth 110m coastlines (`276` polygons), drag-pan & pinch-zoom (`1x–8x`), 6 theater presets (`Global`, `E. Europe / Ukraine`, `MENA / Hormuz`, `Indo-Pacific / Taiwan`, `Baltic / Arctic`, `Americas`), live cursor/selected `LAT/LON`, optional `500 km` / `1,500 km` range rings, and terse OSINT Spot-Reports.
- **Toggleable Operational Layers:**
  - `Conflicts` — Verified open-source conflict markers with outbound links (`DeepStateMap`, `Liveuamap`, `ACLED`, `ONI WTS`, `ISW`). No fabricated troop frontlines.
  - `Maritime` — Verified global shipping corridors by default, with an optional browser-local `aisstream.io` WebSocket hook for live vessel telemetry.
  - `Air: Mil` & `Air: Comm` — Independent aviation toggles with a throttled `api.adsb.lol/v2/mil` hook and honest fallback to verified hubs/corridors when rate-limited or CORS-blocked.
  - `Money Flows`, `Supply Chains`, `Chokepoints`, `Zones` & `DTG Timeline Scrubber`.
- **Cross-Market Impact Alert System:** Threshold-filtered alerts (`ALT-01`–`ALT-09`) tying geopolitical events directly to equities, ETFs, exchanges, FX, commodities, and macro catalysts. Clicking any alert flies the map to its epicenter.
- **Docked Catalyst DTG Calendar Rail:** Bidirectional click-to-pan syncing between upcoming military DTGs (`DDHHMMZ MMM YY`), the timeline scrubber, and the map.
- **Equity Deep-Dive & Threat-Adjusted Scenario Projection:** Interactive `1Y | 5Y | 10Y | MAX` performance charts across `18` verified public tickers (`LMT`, `RTX`, `NOC`, `GD`, `LHX`, `HII`, `BA`, `BAESY`, `MP`, `REMX`, `ITA`, `PPA`, `XAR`, `SHLD`, `MCHP`, `NVDA`, `TSM`, `ASML`), event annotations, and transparent 12–24 month `Bull / Base / Bear` sensitivity bands anchored to live GTRAX threat/supply-chain indicators.
- **Mobile & Touch Pass:** Sticky first columns on wide tables, `<select>` view switcher below `768px`, `44px` tap targets, and full-width bottom-sheet drawers.

### Interconnected 20-Tab Intelligence Footprint

| Pillar | Live Footprint |
| :--- | :--- |
| **Source Hygiene** | `246` Global Sources (incl. all 18 U.S. IC public feeds) & `238` Unified Hub entries (`OSINT: 225`, `Commercial Telemetry: 11`, `SIGINT: 2`; Admiralty `A–F` / `1–6` grading) |
| **Predictive Risk** | `23` Bayesian-style Threat Vectors (incl. `TH-23` ARTEX-class), `10` Deep Escalation Ladders, `34` Historical Precedents, `7×7` Contagion Matrix (`85` coupling), `9` Strategic Scenarios |
| **Self-Grading** | `14` falsifiable open forecasts in `Forecast Audit & Validation` scored via live Brier formulas (`BS = (1/N) Σ (pᵢ - oᵢ)²`) |
| **Industrial & Macro** | `28` Supply-Chain Bottlenecks, `30` Defense Budgets (`$1,307.91B` verified numeric total), `35` Country & Regional Profiles, `12` contract-quality rows (`Award Type`, `Funded`, `Obligated`, `Ceiling`) |
| **Tech & Strategic** | `34` Nuclear & Strategic Capital entities, `28` AI/Tech/IC Nexus entities + `8` Federal/Military/IC AI Programs & Bots, `12` immutable Archive revisions |

---

## Core Design Principles

- **Multipolar & Non-Ideological:** Balanced tracking across Western/NATO, Russia/Eurasia, China/Indo-Pacific, MENA (incl. Israel & Iran), Americas (incl. Mexico & Brazil), South/SE/Central Asia, Africa, Arctic, and overlooked maritime/island territories.
- **Falsifiable Accountability:** Every active forecast records its probability, resolution criteria, deadline, and outcome so accuracy is measured over time rather than buried after the fact.
- **Data Honesty:** Undisclosed contract values, opaque national budgets, and CORS-blocked live feeds are labeled explicitly—never padded with synthetic numbers or fake tracks.
- **Security & Privacy First:** Public repository contains **zero** private Google Sheet IDs, API keys, tokens, or personal emails. The backing Google Sheet remains strictly private; optional live proxies and `aisstream.io` keys live exclusively in browser `localStorage`.

---

## Automation & Telemetry Setup

### 1. Hands-Free Snapshot Sync (`.github/workflows/sync-snapshot.yml`)
1. Deploy `apps-script/Code.gs` as a private Google Apps Script Web App backed by your Sheet and protected by a random `?key=` token.
2. In this repo, go to **Settings → Secrets and variables → Actions** and add:
   - `GTRAX_PROXY_URL` — your Web App URL
   - `GTRAX_PROXY_KEY` — your secret token
3. Under **Settings → Actions → General → Workflow permissions**, enable **Read and write permissions**.
4. Run **Actions → Sync GTRAX Snapshot → Run workflow** once to test. Afterward, GitHub runs automatically Mon–Fri at `02:00 UTC` (~6:00 PM PT), validates the JSON before writing, and commits only when data changes.

### 2. Cookieless Usage Analytics (`js/analytics.js`)
GTRAX includes a zero-dependency, cookie-free analytics wrapper respecting `Do Not Track` and `Global Privacy Control`:
- **Local Diagnostics:** Open the map's **Cfg** drawer anytime to view anonymous local event counts (`localStorage`) and reset stats.
- **Public Tracking (GoatCounter):** Create a free site at [goatcounter.com](https://www.goatcounter.com/) and place your endpoint in `<meta name="gtrax-goatcounter" content="https://YOURCODE.goatcounter.com/count" />` inside `index.html` (or test locally in **Cfg → GoatCounter Endpoint**).

---

## Repository Structure

- `index.html` — Command viewport & mobile view picker (`?v=2.8` cache-busting)
- `css/styles.css` — Austere obsidian design system (`#050507` / `#0D0D10` / `#1E1E24`)
- `js/` — `app.js`, `geomap.js`, `worlddata.js`, `calendar.js`, `equity.js`, `equity_data.js`, `renderers.js`, `v2views.js`, `sync.js`, `utils.js`, `analytics.js`
- `data/snapshot.json` — Public static snapshot synced from the private 20-tab engine
- `apps-script/Code.gs` — Private read-only proxy template (all 20 tabs allowlisted)
- `.github/workflows/sync-snapshot.yml` — Automated weekday snapshot sync

---

## Notices & Disclaimers

- **Unclassified OSINT Only:** All intelligence entries derive strictly from publicly accessible, lawful open-source materials. No classified information, unauthorized scanning, or non-public data is used.
- **Not Investment, Legal, or Classified Advice:** Equity charts, historical precedents, and threat-adjusted scenario bands are illustrative analytical models anchored to open-source indicators—not price targets, financial advice, or legal guidance.
- **Commercial / Design-Partner Inquiries:** Reach out via GitHub or direct inquiry for sector tear-downs, custom watchlists, or private multi-tenant deployments.
