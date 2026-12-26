// GTRAX — Live Google Sheets Sync (Private Apps Script Web App JSON + GViz Fallback)
// Zero hardcoded secrets: Apps Script URL, ?key= secret, and Sheet ID live ONLY in localStorage.
import {
  SHEET_TABS, STORAGE_KEYS, lsGet, lsSet, state,
  deepClone, esc, normalizeKey, extractFirstUrl, cleanNum,
  deduplicateAndNormalize, showToast
} from './utils.js?v=2.30';

let _onSyncComplete = () => {};
export function registerSyncCallback(fn) {
  _onSyncComplete = typeof fn === 'function' ? fn : () => {};
}
function renderActiveTab() { _onSyncComplete(); }

    // 5. LIVE GOOGLE SHEETS SYNC (GViz JSON + OPTIONAL PRIVATE APPS SCRIPT)
    // =========================================================================
    function gvizEndpoint(tabName) {
      const sid = lsGet(STORAGE_KEYS.sheetId, '').trim();
      if (!sid) throw new Error('No Sheet ID configured in Sync Settings.');
      return `https://docs.google.com/spreadsheets/d/${encodeURIComponent(sid)}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent(tabName)}`;
    }

    function parseGvizJson(text) {
      // GViz wraps payload as: /*O_o*/\ngoogle.visualization.Query.setResponse({...});
      const start = text.indexOf('{');
      const end = text.lastIndexOf('}');
      if (start === -1 || end === -1) throw new Error('Invalid GViz JSON envelope');
      const json = JSON.parse(text.slice(start, end + 1));
      if (!json.table || !Array.isArray(json.table.rows)) return [];
      return json.table.rows.map(r => (r.c || []).map(cell => {
        if (!cell) return null;
        if (cell.f !== undefined && cell.f !== null && typeof cell.v === 'string' && cell.v.startsWith('Date(')) {
          return cell.f;
        }
        return cell.v !== undefined ? cell.v : cell.f;
      }));
    }

    function rowsToObjects(rows) {
      const cleanStr = v => (v === null || v === undefined) ? '' : String(v).trim();
      const nonEmpty = rows.filter(r => r && r.some(c => cleanStr(c) !== ''));
      return nonEmpty;
    }

    // Map raw 2D arrays (from GViz or Apps Script) into our structured dashboard schema
    function mapRawSheetsToDataset(sheetMap) {
      const base = deepClone(state.data || { meta: {} });
      const getVal = (arr, idx) => (arr && arr[idx] !== undefined && arr[idx] !== null) ? arr[idx] : null;
      const str = (arr, idx) => { const v = getVal(arr, idx); return v === null ? '' : String(v).trim(); };

      // Core Primes & ETFs
      if (Array.isArray(sheetMap['Core Primes & ETFs'])) {
        const rows = sheetMap['Core Primes & ETFs'];
        const parsed = [];
        for (const r of rows) {
          const tk = str(r, 0);
          if (!tk || tk === 'Ticker' || /summary|total|weighted|avg|count/i.test(tk)) continue;
          const typ = str(r, 2);
          if (typ !== 'Prime' && typ !== 'ETF') continue;
          parsed.push({
            ticker: tk, name: str(r, 1), type: typ,
            price: cleanNum(getVal(r, 3)), dailyChg: cleanNum(getVal(r, 4)),
            pe: cleanNum(getVal(r, 5)), divYield: cleanNum(getVal(r, 6)),
            high52w: cleanNum(getVal(r, 7)), low52w: cleanNum(getVal(r, 8)),
            defRev: cleanNum(getVal(r, 9)), totalRev: cleanNum(getVal(r, 10)),
            defPct: cleanNum(getVal(r, 11)), backlog: cleanNum(getVal(r, 12)),
            backlogToDefRev: cleanNum(getVal(r, 13)), opMargin: cleanNum(getVal(r, 14)),
            notes: str(r, 15), sourceTab: 'Core Primes & ETFs'
          });
        }
        if (parsed.length) base.corePrimes = parsed;
      }

      // Global & Defense-Tech
      if (Array.isArray(sheetMap['Global & Defense-Tech'])) {
        const parsed = [];
        for (const r of sheetMap['Global & Defense-Tech']) {
          const region = str(r, 0), company = str(r, 2);
          if (!region || !company || region === 'Region' || /rollup|total|note:/i.test(region)) continue;
          if (str(r, 3) === 'Ticker (GF)' || !str(r, 3)) continue;
          parsed.push({
            region, segment: str(r, 1), name: company, ticker: str(r, 3),
            price: cleanNum(getVal(r, 4)), dailyChg: cleanNum(getVal(r, 5)),
            defRev: cleanNum(getVal(r, 6)), yoyGrowth: cleanNum(getVal(r, 7)),
            programs: str(r, 8), catalyst: str(r, 9), sourceTab: 'Global & Defense-Tech'
          });
        }
        if (parsed.length) base.globalTech = parsed;
      }

      // Adjacent Layers & Macro
      if (Array.isArray(sheetMap['Adjacent Layers & Macro'])) {
        const parsed = [];
        for (const r of sheetMap['Adjacent Layers & Macro']) {
          const layer = str(r, 0);
          if (!layer || layer === 'Layer') continue;
          parsed.push({
            layer, subsector: str(r, 1), ticker: str(r, 2),
            price: cleanNum(getVal(r, 3)), dailyChg: cleanNum(getVal(r, 4)),
            high52w: cleanNum(getVal(r, 5)), low52w: cleanNum(getVal(r, 6)),
            leadLag: str(r, 7), mechanism: str(r, 8)
          });
        }
        if (parsed.length) base.adjacentLayers = parsed;
      }

      // Contract & Catalyst Log
      if (Array.isArray(sheetMap['Contract & Catalyst Log'])) {
        const parsed = [];
        for (const r of sheetMap['Contract & Catalyst Log']) {
          const d = str(r, 0);
          if (!d || d === 'Date' || /summary|total|item count/i.test(d)) continue;
          if (!str(r, 1) || !str(r, 5)) continue;
          parsed.push({
            date: d.slice(0, 10), entity: str(r, 1), region: str(r, 2),
            registry: str(r, 3), type: str(r, 4), details: str(r, 5),
            valueB: cleanNum(getVal(r, 6)), recipientDefRevB: cleanNum(getVal(r, 7)),
            pctAnnualRev: cleanNum(getVal(r, 8)), takeaway: str(r, 9), url: str(r, 10)
          });
        }
        if (parsed.length) base.contracts = parsed;
      }

      // Global Source Directory
      if (Array.isArray(sheetMap['Global Source Directory'])) {
        const parsed = [];
        for (const r of sheetMap['Global Source Directory']) {
          const reg = str(r, 0), name = str(r, 1), url = str(r, 3);
          if (!reg || !name || reg === 'Region / Pole' || !url || !/^https?:/i.test(url)) continue;
          parsed.push({
            region: reg, name, type: str(r, 2), url,
            frequency: str(r, 4), lagRisk: str(r, 5), signals: str(r, 6)
          });
        }
        if (parsed.length) base.sources = parsed;
      }

      // Power Players & Mailing Lists
      if (Array.isArray(sheetMap['Power Players & Mailing Lists'])) {
        const parsed = [];
        let inTable = false;
        for (const r of sheetMap['Power Players & Mailing Lists']) {
          if (str(r, 0) === 'Company' && str(r, 1).includes('Ticker')) { inTable = true; continue; }
          if (!inTable) continue;
          const company = str(r, 0);
          if (!company) continue;
          parsed.push({
            company, ticker: str(r, 1), region: str(r, 2), alignment: str(r, 3),
            tier: str(r, 4), defRev: cleanNum(getVal(r, 5)),
            irUrl: str(r, 6), newsUrl: str(r, 7), alertNotes: str(r, 8),
            subscribed: Boolean(getVal(r, 9))
          });
        }
        if (parsed.length) base.powerPlayers = parsed;
      }

      // Catalyst DTG Calendar
      if (Array.isArray(sheetMap['Catalyst DTG Calendar'])) {
        const parsed = [];
        let inTable = false;
        for (const r of sheetMap['Catalyst DTG Calendar']) {
          if (str(r, 0).includes('DTG (UTC)')) { inTable = true; continue; }
          if (!inTable) continue;
          const dtg = str(r, 0);
          if (!dtg) continue;
          const srcRaw = str(r, 6);
          parsed.push({
            dtg, localPT: str(r, 1), date: str(r, 2), event: str(r, 3),
            affected: str(r, 4), volatility: str(r, 5),
            sourceText: srcRaw.replace(/\s*\(https?:\/\/[^)]+\)/g, '').trim(),
            sourceUrl: extractFirstUrl(srcRaw),
            status: str(r, 7), reviewed: Boolean(getVal(r, 8))
          });
        }
        if (parsed.length) base.catalysts = parsed;
      }

      // Weekday Monitor Feed
      if (Array.isArray(sheetMap['Weekday Monitor Feed'])) {
        const parsed = [];
        let inTable = false;
        for (const r of sheetMap['Weekday Monitor Feed']) {
          if (str(r, 0) === 'Date' && str(r, 1).includes('DTG')) { inTable = true; continue; }
          if (!inTable) continue;
          if (!str(r, 6) && !str(r, 4)) continue;
          parsed.push({
            date: str(r, 0).slice(0, 10), dtg: str(r, 1), section: str(r, 2),
            region: str(r, 3), entity: str(r, 4), signalType: str(r, 5),
            headline: str(r, 6), keyFigures: str(r, 7), source: str(r, 8),
            takeaway: str(r, 9), reviewed: Boolean(getVal(r, 10))
          });
        }
        if (parsed.length) base.monitorFeed = parsed;
      }

      // Telegram OSINT Sources
      if (Array.isArray(sheetMap['Telegram OSINT Sources'])) {
        const parsed = [];
        let inTable = false;
        for (const r of sheetMap['Telegram OSINT Sources']) {
          if (str(r, 0) === 'Channel Name') { inTable = true; continue; }
          if (!inTable) continue;
          const name = str(r, 0);
          if (!name) continue;
          const handle = str(r, 5);
          parsed.push({
            name, region: str(r, 1), category: str(r, 2),
            verified: str(r, 3), biasTag: str(r, 4),
            handle, url: extractFirstUrl(handle), notes: str(r, 6)
          });
        }
        if (parsed.length) base.telegram = parsed;
      }

      // Multi-Platform Intel Blueprint (leaves Telegram OSINT Sources completely intact)
      if (Array.isArray(sheetMap['Multi-Platform Intel Blueprint'])) {
        const parsed = [];
        let inTable = false;
        let colOffset = 0;
        for (const r of sheetMap['Multi-Platform Intel Blueprint']) {
          const idx = r ? r.findIndex(c => String(c || '').trim() === 'Entry ID') : -1;
          if (idx !== -1) { inTable = true; colOffset = idx; continue; }
          if (!inTable) continue;
          const id = str(r, colOffset);
          const name = str(r, colOffset + 3);
          if (!id || !/^BP-\d+/i.test(id)) continue;
          const hasDomain = String(r[colOffset + 1] || '').trim() && /space|naval|territorial|cyber|cross-domain/i.test(String(r[colOffset + 1]));
          if (hasDomain) {
            const nm = str(r, colOffset + 6);
            if (!nm) continue;
            parsed.push({
              id,
              domain: str(r, colOffset + 1),
              coveredDomains: str(r, colOffset + 2),
              sphere: str(r, colOffset + 3),
              channelType: str(r, colOffset + 4),
              platform: str(r, colOffset + 5),
              name: nm,
              discipline: str(r, colOffset + 7),
              region: str(r, colOffset + 8),
              accessTier: str(r, colOffset + 9),
              biasTier: str(r, colOffset + 10),
              url: str(r, colOffset + 11),
              queryTemplate: str(r, colOffset + 12),
              signals: str(r, colOffset + 13),
              tradecraft: str(r, colOffset + 14)
            });
          } else {
            parsed.push({
              id,
              domain: 'Cross-Domain',
              coveredDomains: 'Territorial, Naval, Space, Cyber',
              sphere: 'Global / Multipolar',
              channelType: str(r, colOffset + 1),
              platform: str(r, colOffset + 2),
              name,
              discipline: str(r, colOffset + 4),
              region: str(r, colOffset + 5),
              accessTier: str(r, colOffset + 6),
              biasTier: str(r, colOffset + 7),
              url: str(r, colOffset + 8),
              queryTemplate: str(r, colOffset + 9),
              signals: str(r, colOffset + 10),
              tradecraft: str(r, colOffset + 11)
            });
          }
        }
        if (parsed.length) base.intelBlueprint = parsed;
      }

      
      // Nuclear & Strategic Capital (live gviz sync)
      if (Array.isArray(sheetMap['Nuclear & Strategic Capital'])) {
        let sec = '';
        const nEnt = [], nStates = [], nPol = [];
        for (const r of sheetMap['Nuclear & Strategic Capital']) {
          const c0 = str(r, 0), c1 = str(r, 1);
          if (c0 === 'Category' && c1 === 'Entity / Ticker') { sec = 'entities'; continue; }
          if (c0 === 'State / Bloc' && c1.includes('Warheads')) { sec = 'states'; continue; }
          if (c0 === 'Category' && c1 === 'Policy / Treaty Item') { sec = 'policies'; continue; }
          if (/^SECTION \d|^Note:/i.test(c0)) { sec = ''; continue; }
          if (!c0) continue;
          if (sec === 'entities' && c1) {
            const pRaw = str(r, 4);
            nEnt.push({
              category: c0, entity: c1, exchange: str(r, 2), gfTicker: str(r, 3),
              price: isFinite(parseFloat(pRaw)) ? parseFloat(pRaw) : null, priceDisplay: pRaw,
              dailyChg: isFinite(parseFloat(str(r, 5))) ? parseFloat(str(r, 5)) : null,
              role: str(r, 6), catalyst: str(r, 7), sourceUrl: extractFirstUrl(str(r, 8)) || str(r, 8)
            });
          } else if (sec === 'states') {
            nStates.push({
              state: c0, warheads: parseFloat(str(r, 1)) || 0, stockpile: str(r, 2),
              programs: str(r, 3), budget: str(r, 4), civilFleet: str(r, 5),
              opacity: str(r, 6), sourceUrl: extractFirstUrl(str(r, 7)) || str(r, 7)
            });
          } else if (sec === 'policies' && c1) {
            nPol.push({
              category: c0, item: c1, dtg: str(r, 2), body: str(r, 3),
              status: str(r, 4), affected: str(r, 5), impact: str(r, 6),
              sourceUrl: extractFirstUrl(str(r, 7)) || str(r, 7)
            });
          }
        }
        if (nEnt.length) base.nuclearEntities = nEnt;
        if (nStates.length) base.nuclearStates = nStates;
        if (nPol.length) base.nuclearPolicies = nPol;
      }

      // AI, Tech & IC Nexus (live gviz sync)
      if (Array.isArray(sheetMap['AI, Tech & IC Nexus'])) {
        let sec = '';
        const aEnt = [], aProg = [], aStates = [], aRecs = [];
        for (const r of sheetMap['AI, Tech & IC Nexus']) {
          const c0 = str(r, 0), c1 = str(r, 1);
          if (c0 === 'Category' && c1 === 'Entity / Ticker') { sec = 'entities'; continue; }
          if (c0 === 'Program / Directive') { sec = 'programs'; continue; }
          if (c0 === 'State / Bloc' && c1 === 'Institutional Model') { sec = 'states'; continue; }
          if (c0 === 'ID' && c1 === 'Recommendation') { sec = 'recs'; continue; }
          if (/^[1-4]\.\s/i.test(c0)) { sec = ''; continue; }
          if (!c0) continue;
          if (sec === 'entities' && c1) {
            const pRaw = str(r, 4);
            aEnt.push({
              category: c0, entity: c1, exchange: str(r, 2), gfTicker: str(r, 3),
              price: isFinite(parseFloat(pRaw)) ? parseFloat(pRaw) : null, priceDisplay: pRaw,
              dailyChg: isFinite(parseFloat(str(r, 5))) ? parseFloat(str(r, 5)) : null,
              metric: str(r, 6), defenseRole: str(r, 7), powerLink: str(r, 8),
              sourceUrl: extractFirstUrl(str(r, 9)) || str(r, 9)
            });
          } else if (sec === 'programs') {
            aProg.push({
              program: c0, agency: c1, vehicle: str(r, 2), status: str(r, 3),
              scale: str(r, 4), contractors: str(r, 5), significance: str(r, 6),
              sourceUrl: extractFirstUrl(str(r, 7)) || str(r, 7)
            });
          } else if (sec === 'states') {
            aStates.push({
              state: c0, model: c1, compute: str(r, 2), speed: str(r, 3),
              regulatory: str(r, 4), energy: str(r, 5), strengths: str(r, 6),
              vulnerabilities: str(r, 7), sourceUrl: extractFirstUrl(str(r, 8)) || str(r, 8)
            });
          } else if (sec === 'recs' && /^PR-\d+/i.test(c0)) {
            aRecs.push({
              id: c0, recommendation: c1, evidence: str(r, 2), targetBody: str(r, 3),
              priority: str(r, 4), timeframe: str(r, 5), tradeoff: str(r, 6), impact: str(r, 7)
            });
          }
        }
        if (aEnt.length) base.aiEntities = aEnt;
        if (aProg.length) base.aiPrograms = aProg;
        if (aStates.length) base.aiStates = aStates;
        if (aRecs.length) base.aiRecommendations = aRecs;
      }

      // Threat Summaries (4 sub-tables)
      if (Array.isArray(sheetMap['Threat Summaries'])) {
        let section = '';
        const threats = [], apts = [], precedents = [], cisaFeeds = [], cisaAdvisories = [];
        for (const r of sheetMap['Threat Summaries']) {
          const c0 = str(r, 0), c1 = str(r, 1);
          if (c0 === 'Threat ID') { section = 'threats'; continue; }
          if (c0 === 'Actor / Group') { section = 'apts'; continue; }
          if (c0 === 'Date' && c1 === 'Event / Actor') { section = 'precedents'; continue; }
          if (c0 === 'Feed Name') { section = 'cisaFeeds'; continue; }
          if (c0 === 'Date' && c1.includes('Advisory')) { section = 'cisaAdvisories'; continue; }
          if (!c0) continue;
          if (/International Adversarial|Historical Precedents|CISA Live Feed/i.test(c0)) { section = ''; continue; }

          if (section === 'threats' && /^TH-\d+/i.test(c0)) {
            const ref = str(r, 10).replace(/`/g, '').trim();
            threats.push({
              id: c0, sector: c1, vector: str(r, 2), probability: str(r, 3),
              severity: str(r, 4), horizon: str(r, 5), affected: str(r, 6),
              indicator: str(r, 7), mitigation: str(r, 8), upside: str(r, 9),
              reference: ref, refUrl: extractFirstUrl(ref), status: str(r, 11)
            });
          } else if (section === 'apts' && c1) {
            const src = str(r, 7);
            apts.push({
              actor: c0, origin: c1, backer: str(r, 2), infrastructure: str(r, 3),
              targets: str(r, 4), beneficiaries: str(r, 5), ttps: str(r, 6),
              source: src.replace(/\s*\(`?https?:\/\/[^)]+`?\)/g, '').trim(),
              sourceUrl: extractFirstUrl(src), marketBeneficiary: str(r, 8)
            });
          } else if (section === 'precedents' && c1) {
            const src = str(r, 4);
            precedents.push({
              date: c0.replace(/\.0$/, ''), event: c1, sectorImpact: str(r, 2),
              lesson: str(r, 3), source: src.replace(/\s*\(`?https?:\/\/[^)]+`?\)/g, '').trim(),
              sourceUrl: extractFirstUrl(src)
            });
          } else if (section === 'cisaFeeds' && str(r, 2)) {
            cisaFeeds.push({ name: c0, format: c1, url: str(r, 2), tracks: str(r, 3) });
          } else if (section === 'cisaAdvisories' && c1) {
            cisaAdvisories.push({
              date: c0, advisoryId: c1, title: str(r, 2),
              attribution: str(r, 3), relevance: str(r, 4), url: str(r, 5)
            });
          }
        }
        if (threats.length) base.threats = threats;
        if (apts.length) base.apts = apts;
        if (precedents.length) base.precedents = precedents;
        if (cisaFeeds.length) base.cisaFeeds = cisaFeeds;
        if (cisaAdvisories.length) base.cisaAdvisories = cisaAdvisories;
      }

      return deduplicateAndNormalize(base);
    }

    async function syncLiveSheet(silent = false) {
      const btn = document.getElementById('btn-sync');
      const icon = document.getElementById('sync-icon');
      if (btn) btn.disabled = true;
      if (icon) icon.classList.add('spin');

      let gasUrl = (lsGet(STORAGE_KEYS.gasUrl, '') || '').trim();
      const gasKey = (lsGet(STORAGE_KEYS.gasKey, '') || '').trim();
      if (gasUrl && gasKey && !/[?&]key=/i.test(gasUrl)) {
        gasUrl += (gasUrl.includes('?') ? '&' : '?') + 'key=' + encodeURIComponent(gasKey);
      }
      try {
        let sheetMap = {};
        let mode = 'live-gviz';

        if (!gasUrl && !lsGet(STORAGE_KEYS.sheetId, '').trim()) {
          state.syncMode = 'snapshot';
          state.lastSyncNote = 'Loaded from bundled snapshot.json';
          updateSyncIndicator();
          if (!silent) showToast('Configure a private Apps Script URL or Sheet ID in Settings to pull live rows.', 'info');
          return;
        }
        if (gasUrl && /^https:\/\//i.test(gasUrl)) {
          const resp = await fetch(gasUrl, { cache: 'no-store' });
          if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
          const payload = await resp.json();
          if (payload && payload.error) throw new Error(payload.error);
          if (payload && payload.sheets && typeof payload.sheets === 'object') {
            sheetMap = payload.sheets;
          } else if (payload && payload.sheet && Array.isArray(payload.values)) {
            sheetMap = { [payload.sheet]: payload.values };
          } else {
            sheetMap = payload || {};
          }
          mode = 'live-gas';
        } else {
          // Fetch all 11 tabs concurrently via Google Visualization JSON endpoint
          const results = await Promise.allSettled(
            SHEET_TABS.map(async tab => {
              const res = await fetch(gvizEndpoint(tab), { cache: 'no-store' });
              if (!res.ok) throw new Error(`${tab}: HTTP ${res.status}`);
              const txt = await res.text();
              return [tab, rowsToObjects(parseGvizJson(txt))];
            })
          );
          let okCount = 0;
          for (const r of results) {
            if (r.status === 'fulfilled') {
              sheetMap[r.value[0]] = r.value[1];
              okCount++;
            }
          }
          if (okCount === 0) throw new Error('Direct sheet fetch unavailable (access restricted or offline)');
        }

        state.data = mapRawSheetsToDataset(sheetMap);
        state.syncMode = mode;
        state.lastSyncTs = new Date().toISOString();
        state.lastSyncNote = mode === 'live-gas' ? 'Live via Apps Script Web App' : 'Live via Google Sheets GViz';
        updateSyncIndicator();
        renderActiveTab();
        if (!silent) showToast(`Live sheet synced (${state.data.powerPlayers.length} entities, ${state.data.telegram.length} channels).`, 'success');
      } catch (err) {
        state.syncMode = 'snapshot';
        state.lastSyncNote = 'Using embedded snapshot fallback';
        updateSyncIndicator();
        if (!silent) showToast('Live sync unavailable right now — showing verified embedded snapshot.', 'warn');
      } finally {
        if (btn) btn.disabled = false;
        if (icon) icon.classList.remove('spin');
      }
    }

    function updateSyncIndicator() {
      const pill = document.getElementById('sync-status-pill');
      const dot = document.getElementById('sync-dot');
      const txt = document.getElementById('sync-label');
      const modalMode = document.getElementById('modal-sync-mode');
      const footer = document.getElementById('footer-meta');
      const vBadge = document.getElementById('header-version-badge');
      if (vBadge && state.data?.meta?.versionBadge) vBadge.textContent = state.data.meta.versionBadge;
      const tsStr = state.lastSyncTs ? new Date(state.lastSyncTs).toLocaleString('en-US', {
        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false
      }) : 'Baseline';

      if (state.syncMode === 'live-gviz' || state.syncMode === 'live-gas') {
        if (pill) pill.className = 'inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300';
        if (dot) dot.className = 'h-1.5 w-1.5 rounded-full bg-emerald-400 live-dot';
        if (txt) txt.textContent = `Live Synced • ${tsStr}`;
        if (modalMode) modalMode.textContent = `${state.lastSyncNote} (${tsStr})`;
      } else {
        if (pill) pill.className = 'inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-300';
        if (dot) dot.className = 'h-1.5 w-1.5 rounded-full bg-amber-400';
        if (txt) txt.textContent = `Snapshot • ${tsStr}`;
        if (modalMode) modalMode.textContent = `Embedded Snapshot (${tsStr})`;
      }
      if (footer) {
        const ds = (state.data && state.data.meta && state.data.meta.dedupStats) || {};
        footer.textContent = `Source of Truth: Global Defense & Cross-Market Intelligence Tracker (${state.data.meta?.tabsRead || 13} tabs, read-only) • ${ds.powerPlayersUnique || state.data.powerPlayers.length} entities • ${ds.unifiedHub || (state.data.unifiedHub||[]).length} unified hub • ${(state.data.nuclearEntities||[]).length} nuclear • ${(state.data.aiEntities||[]).length} AI/IC • ${ds.telegramUnique || state.data.telegram.length} Telegram channels.`;
      }
    }


export { gvizEndpoint, parseGvizJson, rowsToObjects, mapRawSheetsToDataset, syncLiveSheet, updateSyncIndicator };
