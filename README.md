# GTRAX — Global Defense & Cross-Market Intelligence Tracker

- **Public Proof Layer:** [https://huertamor.github.io/GTRAX/](https://huertamor.github.io/GTRAX/) *(lagged unclassified snapshot only)*
- **Release:** `v2.54` (`13T // v2.54 // COP`)
- **Backing Model:** 13 consolidated operational tabs (ARC-030 baseline updated through ARC-057)
- **Archive:** `ARC-001`–`ARC-057`
- **Status:** Active

## Why I Built GTRAX

Global defense and geopolitical intelligence rarely lives in the same place as the market data it moves. Defense and intelligence reporting sits in one silo, macro and equity desks sit in another, and Washington policy, appropriations, and regulatory filings sit in a third. I built GTRAX to close those silos into a single austere open-source operating picture for **policymakers**, **capital allocators**, and **military professionals**.

**Design Philosophy:**
- **Signal over spectacle:** Flat dark-obsidian typography, tabular numerals, and hairline structure modeled after a cockpit instrument rather than a newsfeed.
- **Radical honesty about uncertainty:** Explicit separated Admiralty ratings (`A–F` source reliability × `1–6` information credibility), `Unverified` tags when primary verification is absent, `n=14` forecast audit ledger (`Brier: N/A — Pending` below `n=30`), and `No liquid market / Unverified` odds anchors instead of fabricated precision.
- **Strictly lawful unclassified OSINT:** Publicly disclosed filings, official registries, academic/FFRDC portals, and open telemetry only. Paywalled/licensed full text is excluded by default.
- **Built to audit itself:** Living daily wipe-and-reconcile executive briefing (`PDB`), prior-edition delta tracking, and an immutable `ARC-*` change log.

## About the Creator

**Robert Brian Huerta** (`@huertamor`) — independent builder and analyst focused on the intersection of global security, defense industrial policy, and cross-market intelligence. Designed GTRAX with the restraint of a cockpit instrument and the rigor of an institutional brief.

*Connect:* GitHub [@huertamor](https://github.com/huertamor) · Inquiries [gtrax-contact@yourdomain.com](mailto:gtrax-contact@yourdomain.com)

## What's Inside (13-Tab Consolidated Architecture)

- **Autonomous Systems Leader Matrix & Cross-Cultural Matrix:** `36` verified leaders across Maritime (`16` USV/UUV), Air (`12` CCA/UAS), and Cross-Domain Autonomy Stacks & UGVs (`8`) with Domain/Ownership filters, instant search, linked `SC-M*` bottleneck tags, and explicit `correlation ≠ causation` framing — alongside an `8`-pole Cross-Cultural self-reporting comparative matrix and bias-stripping rubric.
- **3-Lens Engine (`All | Policymaker | Capital | Military`):** Persists in `localStorage`, auto-configures GeoMap tactical layers, highlights priority nav tabs, and re-ranks PDB COAs, Overview alerts, Calendar DTG rail, Monitor Feed items, and Scenario cards.
- **Executive Brief (PDB):** Living wipe-and-reconcile cockpit with reconciled prior-edition delta rows, BLUF priorities, Domain Briefs, Decision Matrix COAs, and Watchlist catalysts.
- **Interactive Scenarios & Risk-Calculus Matrix (`SC-01`–`SC-23`):** Quadrant prioritization chart, Horizon/Severity/Theater/Search filters, 3-band branching paths (`De-escalation` / `Baseline` / `Escalation`), `MAP →` theater jumps, and a platform-agnostic **`SOURCES ▾`** drawer.
- **13-Tab Consolidated Data Footprint (ARC-030 → ARC-057):** `241` Power Players · `438` Unified OSINT Hub sources (`686` total tracked incl. `248` Global Sources; ARC-042 baseline `429`/`677`) · `55` Country Profiles (`CP-01`–`CP-55`) · `79` public intel HQ reference entries (unclassified public offices only) · `43` Supply-Chain Bottlenecks (`SC-M01`–`SC-M43`) + `22` Innovation Portfolio profiles (`INN-01`–`INN-22`) · `24` Threat Vectors (`TH-01`–`TH-24`) · `14` Forecast Audit items (`n=14`; Brier: `N/A — Pending`) · `30` Defense Budgets · `30` Academia & Think Tanks · `34` Lobbying & Influence Groups · `74` Cyber Operations (`21` Blue / `12` Red / `15` White / `26` Black Hat) · `73` Gov Grants, Robotics & Academic Nexus · `54` Nuclear (`32` sites / `22` agencies) · `55` Archive revisions (`ARC-001`–`ARC-057`).
- **GeoMap & Markets:** Toggleable tactical layers, 9 global theater presets, Equity Deep-Dive drawer, mobile-first touch UX (`390×844` / `375×812`), and cookieless aggregate analytics.

## Architecture & Auto-Sync

Static ES-module web app hosted on GitHub Pages (`index.html`, `css/styles.css`, `js/*.js`, `data/snapshot.json`). Automated read-only lagged snapshot sync runs via `apps-script/Code.gs` and `.github/workflows/sync-snapshot.yml` using encrypted repository secrets — no credentials, tokens, client watchlists, or private spreadsheet IDs are ever committed to this repo.

## Disclaimers

- **Non-Advice Notice:** GTRAX is an unclassified informational research dashboard only. Nothing on this site or in any GTRAX brief constitutes investment, financial, trading, legal, regulatory, export-control (EAR/ITAR/OFAC), or operational/military advice or guarantees.
- **Unclassified OSINT & Source Rights:** All entries derive strictly from publicly accessible, lawful open-source reporting, official filings, and registries. Restricted/paywalled full text is excluded by default (citation and primary link only). Analytical estimates are probabilistic priors, not deterministic forecasts.
- **Zero Secrets in Repo:** Private backing spreadsheet IDs, API keys, tokens, and personal contact addresses are intentionally excluded from all public bundles. Report corrections or attribution inquiries to `gtrax-contact@yourdomain.com` (48-hour SLA).
