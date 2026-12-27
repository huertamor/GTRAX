# GTRAX — Global Defense & Cross-Market Intelligence Tracker

- **Live App:** [https://huertamor.github.io/GTRAX/](https://huertamor.github.io/GTRAX/)
- **Release:** `v2.45` (`13T // v2.45 // COP`)
- **Backing Model:** 13-tab unclassified OSINT workbook (`DTG 261955Z DEC 26`)
- **Archive:** `ARC-001`–`ARC-045`
- **Status:** Active

## Why I Built GTRAX

Global defense and geopolitical intelligence rarely lives in the same place as the market data it moves. Defense and intelligence reporting sits in one silo, macro and equity desks sit in another, and Washington policy, appropriations, and regulatory filings sit in a third. I built GTRAX to close those silos into a single austere open-source operating picture for **policymakers**, **capital allocators**, and **military professionals**.

**Design Philosophy:**
- **Signal over spectacle:** Flat dark-obsidian typography, tabular numerals, and hairline structure modeled after a cockpit instrument rather than a newsfeed.
- **Radical honesty about uncertainty:** Explicit Admiralty confidence ratings (`A–F`), `Unverified` tags when primary verification is absent, and `No liquid market / Unverified` odds anchors instead of fabricated precision.
- **Strictly lawful unclassified OSINT:** Publicly disclosed filings, official registries, academic/FFRDC portals, and open telemetry only.
- **Built to audit itself:** Living daily wipe-and-reconcile executive briefing (`PDB`), prior-edition delta tracking, and an immutable `ARC-*` change log.

## About the Creator

**Robert Brian Huerta** (`@huertamor`) — independent builder and analyst focused on the intersection of global security, defense industrial policy, and cross-market intelligence. Designed GTRAX with the restraint of a cockpit instrument and the rigor of an institutional brief.

*Connect:* GitHub [@huertamor](https://github.com/huertamor) · Inquiries [gtrax-contact@yourdomain.com](mailto:gtrax-contact@yourdomain.com)

## What's Inside (v2.45)

- **Autonomous Systems Leader Matrix & Cross-Cultural Matrix:** 36 verified leaders across Maritime (`16` USV/UUV), Air (`12` CCA/UAS), and Cross-Domain Autonomy Stacks & UGVs (`8`) with Domain/Ownership filters, instant search, linked `SC-M*` bottleneck tags, and explicit `correlation ≠ causation` framing — alongside an 8-pole Cross-Cultural self-reporting comparative matrix and bias-stripping rubric.

- **3-Lens Engine (`All | Policymaker | Capital | Military`):** Persists in `localStorage`, auto-configures GeoMap tactical layers, highlights priority nav tabs, and re-ranks PDB COAs, Overview alerts, Calendar DTG rail, Monitor Feed items, and Scenario cards.
- **Executive Brief (`PDB-2026-12-25-M1`):** Living daily wipe-and-reconcile cockpit with `4` reconciled delta rows, `4` BLUF priorities, `6` Domain Briefs, `5` Decision Matrix COAs, and `10` Watchlist catalysts.
- **22 Interactive Scenarios (`SC-01`–`SC-22`):** Horizon/Severity/Theater/Search filters, 3-band branching paths (`De-escalation` / `Baseline` / `Escalation`), `MAP →` theater jumps, and a single platform-agnostic **`SOURCES ▾`** drawer (News & Wire, neutral Social/Open OSINT across X, Bluesky, Instagram, TikTok, Reddit, Substack, and YouTube, OSINT Hub/Telegram refs, and Market Odds Anchor).
- **25-Tab Intelligence Coverage:** `212` Power Players (8 disaggregated alignments: `75` U.S., `91` U.S. Ally, `23` Non-Aligned/Partner, `9` China, `10` Russia, `2` Belarus, `1` Iran, `1` DPRK) · `248` Global Sources · `237` OSINT Hub · `35` Country Profiles (with unclassified IC agency columns; `12` named / `23` `Unverified` leaders) · `30` Defense Budgets · `28` Supply Chain Bottlenecks · `30` Academia & Think Tanks · `34` Lobbying & Influence Groups · `74` Cyber Operations (`21` Blue / `12` Red / `15` White / `26` Black Hat) + consolidated Section 5 (`8` 2026 incidents) & Section 6 (`10` CISA/CVE/ICSA portals & advisories) · `73` Gov Grants, Robotics & Academic Nexus (`21` Grants / `26` Robotics / `26` Academic) · `54` Nuclear (`32` sites / `22` agencies) · `28` Weekday Monitor Feed signals · `29` Archive revisions (`ARC-001`–`ARC-033`).
- **GeoMap & Markets:** `8` toggleable tactical layers (`Regions` ON by default on `All` & `Policymaker`, plus `Conflicts`, `Maritime`, `Air: Mil`, `Air: Comm`, `Nuclear`, `Cyber`, `Nexus`) and 9 global theater presets (`Global`, `E. Europe`, `Russia / Eurasia`, `Middle East`, `Indo-Pacific`, `S. Asia`, `Oceania`, `N. America / Arctic`, `S. America`), `18`-ticker Equity Deep-Dive drawer, mobile-first touch UX (`390×844` / `375×812`, `44px` tap targets, `16px` inputs), and cookieless GoatCounter analytics.

## Architecture & Auto-Sync

Static ES-module web app hosted on GitHub Pages (`index.html`, `css/styles.css`, `js/*.js`, `data/snapshot.json`). Optional read-only sync runs via `apps-script/Code.gs` and `.github/workflows/sync-snapshot.yml` using repository secrets — no credentials, tokens, or private spreadsheet IDs are ever committed to this repo.

## Disclaimers

- **Not Investment Advice:** GTRAX is an informational research dashboard, not financial, legal, or investment advice.
- **Unclassified OSINT Only:** All entries derive strictly from publicly accessible, lawful open-source reporting, official filings, and registries. Analytical estimates are probabilistic, not deterministic or classified predictions.
- **Zero Secrets in Repo:** Private backing spreadsheet IDs, API keys, tokens, and personal contact addresses are intentionally excluded from all public bundles.
