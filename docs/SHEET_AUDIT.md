# GTRAX — 15-Tab Google Sheet Audit & Expansion Roadmap

**Source Sheet:** *Global Defense & Cross-Market Intelligence Tracker* (`1DC8cuIYSr5fG_r6xLyCp0eRQ-awzbuhRKBDKFhyvYCk`)  
**Audit Generated:** 2026-12-24 (read-only via `scripts/sync_and_audit.py`)  
**Formula Errors Across All 15 Tabs:** `0`  
**Repo Sync Drift Resolved:** `threats` updated `22 → 23` (`+TH-23`: *Autonomous Multi-Agent AI Exploitation Loops (ARTEX-Class Offensive Tooling)*).

> [!NOTE]
> The live Google Sheet was **not modified** during this audit. All recommended Sheet fixes below are listed for review before updating the source workbook.

---

## 1. Snapshot Inventory (All 15 Tabs)

| # | Sheet Tab | Parsed Rows | Status | Key Notes |
|---|---|---|---|---|
| 1 | `Start Here` | KPI header + guide | Clean | Matches live counts (15 tabs, 169 entities, 121 Telegram, 23 threats, 20 APTs, 80 blueprint, 11 feed rows). |
| 2 | `Dashboard` | Formula-driven | Clean | Driven by `Power Players & Mailing Lists` and `Catalyst DTG Calendar`. |
| 3 | `Core Primes & ETFs` | 12 (8 primes, 4 ETFs) | Clean | Complete live prices, P/E, backlog, margins. |
| 4 | `Global & Defense-Tech` | 33 | Minor gaps | 3 public equities missing prices (`Mitsubishi Heavy Industries`, `Embraer`, `Orbit Communication Systems`). |
| 5 | `Adjacent Layers & Macro` | 14 | Minor gaps | 4 rows missing live prices (`Physical / Benchmark`, `EURUSD`, `USDKRW`, `USDPLN`). |
| 6 | `Contract & Catalyst Log` | 10 | **Needs fix** | **2 reused source URLs** across 5 contract rows (see §2). |
| 7 | `Global Source Directory` | 206 | Taxonomy sprawl | 120+ freeform `type` labels; 2 `http://` links; 1 `defense.gov` URL. |
| 8 | `Power Players & Mailing Lists` | 169 | Minor gaps | 0 missing `irUrl`, 14 missing `newsUrl`, 6 generic SEC EDGAR IR links, 77 missing `defRev`. |
| 9 | `Catalyst DTG Calendar` | 12 | Minor | 9 Confirmed, 2 Estimated/TBD, 1 Recurring (`defense.gov` link). |
| 10 | `Weekday Monitor Feed` | 11 | Baseline | 10 rows from `2026-12-23`, 1 from `2026-12-24`; ready for ongoing daily sweeps. |
| 11 | `Telegram OSINT Sources` | 121 | **Expansion target** | 33 Verified / 88 Unverified; **only 16/121** have direct `t.me/` URLs (105 marked `"Check in-app"`). |
| 12 | `Threat Summaries` | 23 vectors / 20 APTs / 8 precedents / 4 CISA feeds / 6 advisories | Clean (synced) | `TH-23` now synced into repo snapshot. Severity split: 7 Critical, 11 High, 5 Moderate. |
| 13 | `Multi-Platform Intel Blueprint` | 80 | Minor | 40 Cross-Domain, 16 Territorial, 10 Naval, 7 Cyber, 7 Space. 1 `http://` (`kiwisdr.com`), 1 `defense.gov`. |
| 14 | `Nuclear & Strategic Capital` | 34 entities / 10 states / 12 policies | Minor gaps | 4 public entities missing prices (`BAESY`, `KAP`, `LEU`, `RYCEY / RR.L`). Non-NATO warhead sum = `12,187`. |
| 15 | `AI, Tech & IC Nexus` | 28 entities / 9 programs / 7 states / 12 recs | Minor gaps | 2 public entities missing prices (`SMIC`, `SK hynix`); `Anduril` & `Shield AI` lack `Private` exchange tag. |

---

## 2. Prioritized Issues Found

### High Severity
1. **Reused source URL on 3 unrelated contracts (`Contract & Catalyst Log`)**
   - `https://app.fundz.net/agreements/rtx-corporation-contract-427966` is attached to:
     - `Lockheed Martin (LMT)` — Navy eCASS units (`2026-12-02`)
     - `RTX Corporation / Raytheon (RTX)` — SM-6 multiyear (`2026-12-03`)
     - `Saab AB (SAAB-B)` — CV90 UTAAS fire-control (`2026-12-20`)
   - **Action:** Replace LMT and Saab URLs with their respective official DoW/Saab primary press releases, and prefer an official Navy/RTX release over `app.fundz.net` for RTX.
2. **Shared roundup URL on 2 contracts (`Contract & Catalyst Log`)**
   - `https://www.tradingview.com/news/stocktwits:...` is attached to both `COMLOG (RTX / MBDA JV)` (`2026-12-15`) and `Lockheed Martin (LMT)` Guam prototype (`2026-12-19`).
   - **Action:** Replace with primary NATO NSPA / RTX / Lockheed Martin / DoW contract announcement URLs.

### Medium Severity
3. **Legacy `defense.gov` domain references (12 URLs)**
   - Workbook notes in `Start Here` / `meta.legacyMigrationNotes` flag `defense.gov → war.gov`.
   - 6 URLs point to `https://www.defense.gov/News/Contracts/` (`powerPlayers` ×2, `catalysts` ×1, `sources` ×1, `threats[TH-11]`, `intelBlueprint[BP-13]`).
   - 6 URLs point to `https://media.defense.gov/2026/Dec/24/2004050210/-1/-1/1/2026-CYBER-STRATEGY-UNCLASSIFIED-SUMMARY.PDF` (`threats[TH-01]`, `threats[TH-03]`, `apts[Salt Typhoon]`, `precedents[Salt Typhoon]`, `aiPrograms[2026 DoW Cyber Strategy]`, `aiStates[United States]`).
   - **Action:** Test and migrate `www.defense.gov/News/Contracts/` to its `war.gov` equivalent where live; verify `media.defense.gov` PDF hosting before rewriting so you don't create dead links.

### Low Severity
4. **3 non-HTTPS (`http://`) URLs**
   - `http://eng.mod.gov.cn/` (`Global Source Directory`)
   - `http://roe.ru/en/` (`Global Source Directory`)
   - `http://kiwisdr.com/` (`Multi-Platform Intel Blueprint` `BP-35`)
   - **Action:** Check if HTTPS works on each endpoint and upgrade where supported.
5. **105 Telegram channels without verified public `t.me/` URLs**
   - Currently marked `"Check in-app (unverified public handle)"` (transparent and safe, so no bogus links).
   - **Action:** Batch-verify high-priority regional/official channels first (starting with Tier-1 state ministries, primes, and maritime/air trackers).
6. **Missing live market quotes**
   - `Global & Defense-Tech`: `Mitsubishi Heavy Industries`, `Embraer`, `Orbit Communication Systems`.
   - `Adjacent Layers & Macro`: `Physical / Benchmark` (expected), `CURRENCY:EURUSD`, `CURRENCY:USDKRW`, `CURRENCY:USDPLN` (check `GOOGLEFINANCE("CURRENCY:EURUSD")` formatting).
   - `Nuclear & Strategic Capital`: `BAE Systems (BAESY)` (already priced at `$111.27` in `Core Primes & ETFs`!), `Kazatomprom (KAP)`, `Centrus Energy (LEU)`, `Rolls-Royce Holdings (RYCEY / RR.L)`.
   - `AI, Tech & IC Nexus`: `SMIC`, `SK hynix` (and standardize `exchange` = `Private` for `Anduril Industries` and `Shield AI`).
7. **6 generic SEC EDGAR IR URLs (`Power Players & Mailing Lists`)**
   - `Curtiss-Wright`, `Woodward`, `Moog Inc.`, `Spire Global`, `Cognyte Software`, `Analog Devices` currently point to `https://www.sec.gov/edgar` instead of their corporate IR alert pages.
8. **14 missing `newsUrl` values (`Power Players & Mailing Lists`)**
   - Fill corporate newsroom / press-release pages for completeness.

---

## 3. Recommended Pre-Public Expansion Priorities

1. **Normalize `Global Source Directory` types:** Map the 120+ freeform `type` strings to ~12–15 canonical parent categories (keep the detailed label as a `subtype` column) so dashboard filters and charts stay crisp.
2. **Primary-source contract hygiene:** Fix the 5 reused URLs in `Contract & Catalyst Log` before going public — high-scrutiny readers notice mislinked contract citations immediately.
3. **Add `data/snapshot.json` refresh workflow:** Optionally automate `python3 scripts/sync_and_audit.py --write && python3 scripts/build_single.py` via a private GitHub Action or scheduled run (or local pre-release checklist) so the public site stays fresh without exposing the private Sheet.
4. **Public-page launch checklist:**
   - Enable GitHub Pages on `main` (root `/`) — `.nojekyll` is already in place.
   - Review whether the **Live Sheet** header button should be hidden or labeled *Internal Source Sheet* on the public page while the Google Sheet remains private.
   - Add a `LICENSE` file and a concise methodology/disclaimer section linked from the footer.
   - Verify no private/personal notes appear in any of the 15 tabs before flipping repository visibility.
