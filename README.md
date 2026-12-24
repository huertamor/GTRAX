# GTRAX — Global Defense & Cross-Market Intelligence Tracker

An objective, multipolar intelligence dashboard tracking the global military-industrial complex (MIC), dual-use technology, nuclear capital, cyber threats, and strategic supply chains. Maintained as a single-file interactive dashboard (`index.html`) backed by a private 15-tab Google Sheet source of truth.

## Mission & Audience
GTRAX synthesizes triangulated, unclassified open-source streams for three core audiences:
- **Policymakers:** Legislative, procurement, export-control, energy/grid, and deterrence recommendations benchmarked across major nation states.
- **Finance & Capital Power Players:** Investment catalysts, contract-to-revenue scale, supply-chain bottlenecks, emerging challengers, and cross-market risk.
- **Military Professionals:** Geostrategic posture, chokepoints/logistics resilience, and multi-domain readiness across **Space**, **Naval**, **Territorial**, and **Cyber** domains.

## Scope & Architecture
- **Dashboard:** `index.html` — zero-build, dark-mode institutional UI with global search, multi-facet filters (Domain, Sphere of Influence, Channel Type, Discipline, Bias/Reliability Tier), slide-over detail drawers, 10-language OSINT query templates, and an interactive **Visual Calendar** (Month, Agenda, List views + one-click `.ics` export in military `DDHHMMZ MMM YY` UTC / PT format).
- **Coverage Baseline (15-Tab Schema, Dec 2026):**
  - **Core Equities & Challengers:** 12 core primes/ETFs, 33 Global & Defense-Tech companies (incl. emerging private challengers screened on contract velocity, TRL inflection, and displacement), 14 macro/commodity/FX proxies, and 169 deduplicated Power Players.
  - **OSINT / SIGINT / HUMINT:** 206 verified global sources (U.S. congressional budget books `R-1`/`P-1`/`O-1`/`C-1`/`M-1`, CBO/CRS/GAO, allied parliamentary budgets, Israel defense/budget ecosystem, Five Eyes/EU/Indo-Pacific/MENA/Americas incl. Mexico, and tagged near-peer portals), 80 Multi-Platform Intel Blueprint entries across social media, websites, registries, and open-spectrum feeds, and 121 deduplicated Telegram OSINT channels.
  - **Threats & Cyber:** 23 forward-looking threat vectors (`TH-01`–`TH-23`, incl. the Dec 24, 2026 DoW Cyber Strategy and ARTEX-class autonomous multi-agent AI exploitation loops), 20 international APT/spyware actors, 8 historical precedents, 4 CISA public feeds, and recent KEV/ICS advisories.
  - **Nuclear & Strategic Capital:** 34 triad/fuel-cycle/SMR/AI-power entities, 10 state/bloc deterrence profiles, and 12 active 2026–2030 treaty/policy catalysts (New START, NPT, CTBT, IAEA safeguards, H.R. 1042, NRC Part 53, FERC co-location).
  - **AI, Tech & IC Nexus:** 28 hyperscalers/frontier AI labs/compute players, 9 DoW/IC pipelines & rules (`S. 6088`, JWCC Next, IC C2E, In-Q-Tel), 7-state/bloc multipolar comparison matrix, and 12 prioritized U.S. policy recommendations (`PR-01`–`PR-12`).
- **Automated Cadence:** Weekday monitoring logs new developments to `Weekday Monitor Feed`, and a weekday evening snapshot sync refreshes the embedded fallback snapshot.

## Private Live Sync Setup
The backing Google Sheet stays **Restricted** (private). To pull live updates into `index.html` without exposing sheet permissions:
1. Open the Sheet → **Extensions → Apps Script** and deploy a read-only `doGet` Web App guarded by a random `API_KEY` (`Execute as: Me`, `Who has access: Anyone`).
2. Open the dashboard → **Sync Setup** and paste your Web App URL with `?key=YOUR_TOKEN`. The URL is stored solely in your browser's `localStorage` and never committed to git.
3. Click **Sync Live Sheet** anytime to refresh; offline or unconfigured browsers fall back cleanly to the embedded snapshot.

## Local Preview & Deployment
- **Local:** Open `index.html` directly in any modern browser (no build step required).
- **GitHub Pages:** Enable **Settings → Pages → Deploy from a branch** (`main`, `/ (root)`). Live site serves at `https://huertamor.github.io/GTRAX/`.

## Recommended Repo Structure
```text
GTRAX/
├── index.html          # Standalone interactive dashboard
├── README.md           # Project charter & setup guide
├── ANTIGRAVITY.md      # Workspace conventions & schema rules
├── apps-script/        # Read-only private Google Sheets proxy (no secrets)
├── data/snapshots/     # Optional versioned public JSON snapshots
└── .gitignore          # Blocks .env, API keys, service accounts, private dumps
