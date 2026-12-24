# GTRAX — 15-Tab Google Sheet Audit & Resolution Log

**Source Sheet:** *Global Defense & Cross-Market Intelligence Tracker* (`1DC8cuIYSr5fG_r6xLyCp0eRQ-awzbuhRKBDKFhyvYCk`)  
**Audit Updated:** 2026-12-24 (post-remediation via `scripts/sync_and_audit.py`)  
**Formula Errors Across All 15 Tabs:** `0`  
**High-Severity Issues:** `2 → 0` (resolved)

---

## 1. Issues Resolved (2026-12-24)

All 26 surgical cell updates were applied to the Google Sheet, re-synced into `data/snapshot.json`, and rebuilt into `Global_Defense_Intelligence_Dashboard.html`:

1. **Contract & Catalyst Log — Primary-source URLs & exact release dates (`HIGH`, resolved):**
   - `LMT` eCASS (`2026-12-03`): replaced shared `fundz.net` link with official Lockheed Martin press release (HTTP 200).
   - `RTX` SM-6 multiyear (`2026-10-01`): replaced shared `fundz.net` link with official RTX press release (HTTP 200).
   - `COMLOG` NSPA Patriot GEM-T (`2026-12-15`): replaced shared Stocktwits/TradingView roundup with official RTX press release (HTTP 200).
   - `LMT` Guam Battle Manager (`2026-12-17`): replaced shared Stocktwits/TradingView roundup with official Lockheed Martin press release (HTTP 200).
   - `Saab` CV90 UTAAS (`2026-12-11`): replaced shared `fundz.net` link with official Saab 2026 press release (HTTP 200).
2. **Power Players & Mailing Lists — 6 generic `sec.gov/edgar` IR links replaced (`LOW`, resolved):**
   - Filled official corporate IR/alert & newsroom URLs for **Curtiss-Wright**, **Woodward**, **Moog Inc.**, **Spire Global**, **Cognyte Software**, and **Analog Devices**.
3. **Legacy `www.defense.gov/News/Contracts/` → `https://www.war.gov/News/Contracts/` (`MEDIUM`, 6/6 migrated):**
   - Updated across `Power Players & Mailing Lists` (Day & Zimmermann, AM General), `Global Source Directory`, `Multi-Platform Intel Blueprint` (`BP-13`), `Threat Summaries` (`TH-11`), and `Catalyst DTG Calendar` (`2200Z (Weekdays)`).
4. **Live `GOOGLEFINANCE` ticker fixes (5 live quotes restored):**
   - `Global & Defense-Tech`: `Embraer` updated from `NYSE:ERJ` → `NYSE:EMBJ` (ticker changed Nov 3, 2025) → **`$20.51` (+0.07%)**.
   - `Nuclear & Strategic Capital`:
     - `BAE Systems`: `LON:BA.` → `OTCMKTS:BAESY` → **`$111.27` (+0.82%)**.
     - `Honeywell`: `NYSE:HON` → `NASDAQ:HON` → **`$234.48` (+1.15%)**.
     - `Centrus Energy`: `NYSEAMERICAN:LEU` → `NYSE:LEU` → **`$79.67` (+0.23%)**.
     - `Rolls-Royce`: `LON:RR.` → `OTCMKTS:RYCEY` → **`$19.34` (+1.15%)**.
5. **Repo sync drift (`TH-23`):**
   - `Threat Summaries` synced `22 → 23` (`+TH-23`: *Autonomous Multi-Agent AI Exploitation Loops (ARTEX-Class Offensive Tooling)*).

---

## 2. Verified Intentional / Retained Items

- **`media.defense.gov` Cyber Strategy PDF (6 references):** Live test confirmed `https://media.war.gov/...` does not resolve (`code=000`), while `https://media.defense.gov/2026/Dec/24/2004050210/-1/-1/1/2026-CYBER-STRATEGY-UNCLASSIFIED-SUMMARY.PDF` remains the live CDN host (`403` to bare `curl -I`). Intentionally retained so links stay valid.
- **3 `http://` links (`eng.mod.gov.cn`, `roe.ru`, `kiwisdr.com`):** Live HTTPS tests failed (`code=000`) on all three endpoints. Intentionally retained as `http://`.

---

## 3. Remaining Optional Gaps (Future Iterations)

- **Telegram OSINT Sources:** 33 Verified / 88 Unverified; 16/121 have direct `https://t.me/` URLs (105 marked `"Check in-app (unverified public handle)"`). Batch-verify priority Tier-1 handles when ready.
- **Remaining non-U.S. / FX `GOOGLEFINANCE` gaps:**
  - `Global & Defense-Tech`: `Mitsubishi Heavy Industries` (`TYO:7011`), `Orbit Communication Systems` (`TLV:ORBI`).
  - `Nuclear & Strategic Capital`: `Kazatomprom` (`LON:KAP`).
  - `Adjacent Layers & Macro`: `Physical / Benchmark` (expected), `CURRENCY:EURUSD`, `CURRENCY:USDKRW`, `CURRENCY:USDPLN`.
- **Taxonomy cleanup (`Global Source Directory`):** 120+ freeform `type` labels across 206 rows could be grouped into ~12–15 canonical parent categories (preserving the detailed label as a `subtype`).
- **Power Players remaining newsrooms:** 8 remaining rows missing `newsUrl` (down from 14).
- **Pre-public launch checklist:**
  - Merge PR #1 and enable GitHub Pages on `main` (root `/`) — `.nojekyll` is already included.
  - Decide whether to hide or relabel the header **Live Sheet** button while the Google Sheet remains private.
  - Add a `LICENSE` file if opening the repository publicly.
