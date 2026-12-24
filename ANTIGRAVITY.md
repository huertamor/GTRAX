# ANTIGRAVITY.md — GTRAX Workspace Conventions & Guardrails

## Mission & Three-Pillar Lens
Evaluate every dataset update, source addition, and UI enhancement through GTRAX's three-pillar consulting lens:
1. **Policymakers:** Treaties, statutory deadlines, export controls, licensing, and actionable recommendations (`PR-01`–`PR-12`).
2. **Finance & Capital Power Players:** Exposure, backlog/revenue ratios, catalysts, cross-market lead/lag proxies, and capital allocation.
3. **Military Professionals:** Geostrategic posture, operational domains (Space, Naval, Territorial, Cyber, Cross-Domain), DTG precision (`DDHHMMZ MMM YY` UTC with PT equivalent), and lawful OSINT/SIGINT/HUMINT tradecraft.

## Zero-Secrets Rule
- **NEVER** commit real API keys, Apps Script secrets, OAuth tokens, private emails, private Google Sheet IDs, or raw `.xlsx`/`.env` exports into this repository.
- Keep all credentials strictly inside browser `localStorage` (`gtrax_apps_script_url`, `gtrax_apps_script_key`, `gtrax_sheet_id`) or Apps Script **Script Properties**.

## Schema & Data Guardrails
- `data/snapshot.json` is the single static snapshot consumed by `./js/app.js` via `fetch('./data/snapshot.json')`.
- Use **Unicode-safe deduplication** (`[^\w]+` / `[^\p{L}\p{N}]+/gu`) so Cyrillic, Persian, Arabic, Chinese, and Hebrew channel/entity names never collide.
- Preserve all 15 allowlisted tab names in `./js/utils.js` and `./apps-script/Code.gs`.
- Maintain strict **multipolar objectivity**: apply identical skepticism, ownership transparency, and bias/reliability tagging across Western, allied, non-aligned, and near-peer sources.
- Validate before committing:
  - `python3 -m json.tool data/snapshot.json > /dev/null`
  - `node --check js/*.js`
  - Use relative paths (`./css/styles.css`, `./js/app.js`, `./data/snapshot.json`, `./assets/favicon.svg`) so GitHub Pages subpath hosting (`/GTRAX/`) works seamlessly.
