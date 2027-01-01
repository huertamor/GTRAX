// GTRAX — Core Utilities, State, DTG Formatting & Deduplication Engine
    const SPREADSHEET_ID = lsGet('gtrax_sheet_id', '');
    const getSpreadsheetUrl = () => (SPREADSHEET_ID ? `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/edit` : '');
const SPREADSHEET_URL = getSpreadsheetUrl();
    const SHEET_TABS = [
  'Start Here',
  'Weekday Monitor Feed',
  'Nuclear & Strategic Capital',
  'Strategic Scenario Modeling',
  'Country & Regional Intelligence',
  'Intelligence Archive & Change H',
  'Executive Brief (PDB)',
  'Markets & Budgets',
  'Catalysts & Forecasts',
  'Actors & Influence',
  'Threats & Cyber',
  'Tech, AI & Supply Chain',
  'Sources & OSINT Hub'
];
    const STORAGE_KEYS = {
      sheetId: 'gtrax_sheet_id',
      gasUrl: 'gdci_apps_script_url_v1',
      gasKey: 'gdci_apps_script_key_v1',
      reviewedCatalysts: 'gdci_reviewed_catalysts_v1',
      reviewedFeed: 'gdci_reviewed_feed_v1',
      autoRefresh: 'gdci_auto_refresh_v1',
      lens: 'gdci_perspective_lens_v1'
    };

    const MONTHS = { JAN:0, FEB:1, MAR:2, APR:3, MAY:4, JUN:5, JUL:6, AUG:7, SEP:8, OCT:9, NOV:10, DEC:11 };

    // Safe localStorage helpers (sandboxed previews may restrict storage)
    function lsGet(key, fallback = null) {
      try {
        const raw = window.localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch { return fallback; }
    }
    function lsSet(key, val) {
      try { window.localStorage.setItem(key, JSON.stringify(val)); } catch {}
    }


    // =========================================================================
    // 2. APPLICATION STATE
    // =========================================================================
    const state = {
      data: null,
  nuclearSearch: '', nuclearCat: 'All',
  aiSearch: '', aiCat: 'All', aiPriority: 'All',
      playerSearch: '',
      lens: lsGet('gdci_perspective_lens_v1', 'all'),
      syncMode: 'snapshot', // 'snapshot' | 'live-gviz' | 'live-gas'
      lastSyncTs: null,
      lastSyncNote: 'Verified snapshot loaded',
      activeTab: 'overview',
      search: '',
      marketsSub: 'primes', // primes | global | adjacent | contracts
      calView: 'month', // month | agenda | cards
      calYear: 2026,
      calMonth: 11, // 0-indexed (11 = December 2026)
      calCategory: 'All',
      threatsSub: 'vectors', // vectors | apts | precedents | cisa
      sourcesSub: 'blueprint', // blueprint | telegram | directory
      filters: {
        marketsRegion: 'All',
        marketsType: 'All',
        catalystStatus: 'All',
        catalystReviewed: 'All',
        feedSection: 'All',
        feedReviewed: 'All',
        playerAlign: 'All',
        playerRegion: 'All',
        playerTier: 'All',
        playerAlert: 'All',
        threatSector: 'All',
        threatSeverity: 'All',
        threatHorizon: 'All',
        threatStatus: 'All',
        aptOrigin: 'All',
        bpDomain: 'All',
        bpSphere: 'All',
        bpChannelType: 'All',
        bpPlatform: 'All',
        bpDiscipline: 'All',
        bpRegion: 'All',
        bpAccess: 'All',
        bpBias: 'All',
        srcRegion: 'All',
        srcType: 'All',
        tgRegion: 'All',
        tgCategory: 'All',
        tgVerified: 'All',
        tgBias: 'All'
      },
      sort: {
        primes: { key: 'defRev', dir: 'desc' },
        global: { key: 'defRev', dir: 'desc' },
        adjacent: { key: 'layer', dir: 'asc' },
        contracts: { key: 'date', dir: 'desc' },
        players: { key: 'defRev', dir: 'desc' },
        feed: { key: 'date', dir: 'desc' },
        threats: { key: 'id', dir: 'asc' },
        apts: { key: 'origin', dir: 'asc' },
        blueprint: { key: 'id', dir: 'asc' },
        directory: { key: 'region', dir: 'asc' },
        telegram: { key: 'name', dir: 'asc' }
      },
      reviewedCatalysts: lsGet(STORAGE_KEYS.reviewedCatalysts, {}),
      reviewedFeed: lsGet(STORAGE_KEYS.reviewedFeed, {}),
      charts: {},
      autoRefreshTimer: null
    };


    // =========================================================================
    // 3. UTILITIES & FORMATTING
    // =========================================================================
    function deepClone(obj) {
      return JSON.parse(JSON.stringify(obj));
    }
    function esc(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }
    function safeUrl(url) {
      const s = String(url || '').trim();
      return /^https?:\/\//i.test(s) ? s : '';
    }
    // Unicode-safe normalization key so Cyrillic/Persian/Arabic/Latin never collide
    function normalizeKey(s) {
      return String(s || '')
        .normalize('NFKC')
        .toLowerCase()
        .replace(/\([^)]*\)/g, '')
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim();
    }
    function extractFirstUrl(s) {
      const m = String(s || '').match(/https?:\/\/[^\s)`"']+/i);
      return m ? m[0].replace(/[.,;]+$/, '') : '';
    }
    function cleanNum(v) {
      if (v === null || v === undefined || v === '') return null;
      if (typeof v === 'number' && Number.isFinite(v)) return v;
      const cleaned = String(v).replace(/[$,%\sx]/gi, '').replace(/,/g, '').trim();
      if (!cleaned) return null;
      const n = Number(cleaned);
      return Number.isFinite(n) ? n : null;
    }
    function fmtUsd(v, digits = 2) {
      if (v === null || v === undefined || !Number.isFinite(v)) return '—';
      return '$' + v.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
    }
    function fmtPrice(v) {
      if (v === null || v === undefined || !Number.isFinite(v)) return '—';
      if (Math.abs(v) >= 10000) return v.toLocaleString('en-US', { maximumFractionDigits: 0 });
      if (Math.abs(v) >= 1000) return v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      return v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    function fmtPct(v, showSign = true, isRatio = true) {
      if (v === null || v === undefined || !Number.isFinite(v)) return '—';
      const pct = isRatio ? v * 100 : v;
      const sign = showSign && pct > 0 ? '+' : '';
      return `${sign}${pct.toFixed(2)}%`;
    }
    function fmtBillions(v) {
      if (v === null || v === undefined || !Number.isFinite(v)) return '—';
      return `$${v.toFixed(2)}B`;
    }
    function chgClass(v) {
      if (v === null || v === undefined || !Number.isFinite(v)) return 'text-slate-400';
      if (v > 0) return 'text-emerald-400';
      if (v < 0) return 'text-rose-400';
      return 'text-slate-300';
    }
    function uniqueVals(arr, key) {
      return [...new Set(arr.map(x => x[key]).filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b)));
    }
    function matchSearch(obj, q) {
      if (!q) return true;
      const needle = q.toLowerCase();
      return Object.values(obj).some(v => v !== null && v !== undefined && String(v).toLowerCase().includes(needle));
    }
    function sortRows(rows, sortCfg) {
      const { key, dir } = sortCfg;
      const mult = dir === 'asc' ? 1 : -1;
      return [...rows].sort((a, b) => {
        const av = a[key], bv = b[key];
        const aNull = av === null || av === undefined || av === '';
        const bNull = bv === null || bv === undefined || bv === '';
        if (aNull && bNull) return 0;
        if (aNull) return 1;
        if (bNull) return -1;
        if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * mult;
        return String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: 'base' }) * mult;
      });
    }
    function sortArrow(tableKey, colKey) {
      const cfg = state.sort[tableKey];
      if (!cfg || cfg.key !== colKey) return '<span class="ml-1 text-slate-600">↕</span>';
      return cfg.dir === 'asc'
        ? '<span class="ml-1 text-sky-400">↑</span>'
        : '<span class="ml-1 text-sky-400">↓</span>';
    }
    function showToast(msg, tone = 'info') {
      const bar = document.getElementById('toast-bar');
      const container = document.getElementById('toast-container');
      const border = tone === 'success' ? 'border-emerald-500/40 text-emerald-200'
        : tone === 'warn' ? 'border-amber-500/40 text-amber-200'
        : tone === 'error' ? 'border-rose-500/40 text-rose-200'
        : 'border-sky-500/40 text-sky-100';
      if (bar) {
        bar.className = `fixed bottom-5 right-5 z-50 max-w-sm rounded-lg border bg-navy-800 px-4 py-2.5 text-xs shadow-2xl fade-in ${border}`;
        bar.textContent = msg;
        clearTimeout(showToast._t);
        showToast._t = setTimeout(() => bar.classList.add('hidden'), 3600);
        return;
      }
      if (!container) return;
      const item = document.createElement('div');
      item.className = `pointer-events-auto border bg-[#0D0D10] px-3 py-2 text-[11px] font-mono shadow-xl ${border}`;
      item.textContent = msg;
      container.replaceChildren(item);
      clearTimeout(showToast._t);
      showToast._t = setTimeout(() => { if (item.parentNode === container) item.remove(); }, 3600);
    }

    // DTG Parser: "010500Z JAN 27" -> Date UTC
    function parseDtgUtc(dtgStr) {
      const m = String(dtgStr || '').toUpperCase().match(/^(\d{2})(\d{2})(\d{2})Z\s+([A-Z]{3})\s+(\d{2})$/);
      if (!m) return null;
      const day = parseInt(m[1], 10);
      const hour = parseInt(m[2], 10);
      const min = parseInt(m[3], 10);
      const mon = MONTHS[m[4]];
      const year = 2000 + parseInt(m[5], 10);
      if (mon === undefined) return null;
      return new Date(Date.UTC(year, mon, day, hour, min, 0));
    }
    function formatCountdown(targetDate) {
      if (!targetDate) return { label: 'Recurring / Continuous', tone: 'text-sky-300', isPast: false };
      const diffMs = targetDate.getTime() - Date.now();
      if (diffMs <= 0) {
        const agoHrs = Math.floor(Math.abs(diffMs) / 3600000);
        if (agoHrs < 48) return { label: `Passed ${agoHrs}h ago`, tone: 'text-slate-400', isPast: true };
        return { label: `Passed ${Math.floor(agoHrs / 24)}d ago`, tone: 'text-slate-500', isPast: true };
      }
      const totalSec = Math.floor(diffMs / 1000);
      const d = Math.floor(totalSec / 86400);
      const h = Math.floor((totalSec % 86400) / 3600);
      const m = Math.floor((totalSec % 3600) / 60);
      const s = totalSec % 60;
      const tone = d === 0 ? 'text-rose-400 font-semibold'
        : d <= 14 ? 'text-amber-300 font-medium'
        : 'text-emerald-300';
      const pad = n => String(n).padStart(2, '0');
      return {
        label: d > 0 ? `T-${d}d ${pad(h)}h ${pad(m)}m` : `T-${pad(h)}h ${pad(m)}m ${pad(s)}s`,
        tone,
        isPast: false
      };
    }

    function severityBadge(sev) {
      const s = String(sev || '');
      if (/critical/i.test(s)) return `<span class="inline-flex items-center rounded border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-300">${esc(s)}</span>`;
      if (/high/i.test(s)) return `<span class="inline-flex items-center rounded border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">${esc(s)}</span>`;
      if (/moderate|medium/i.test(s)) return `<span class="inline-flex items-center rounded border border-sky-500/35 bg-sky-500/10 px-2 py-0.5 text-[10px] font-medium text-sky-300">${esc(s)}</span>`;
      return `<span class="inline-flex items-center rounded border border-slate-600/50 bg-slate-700/30 px-2 py-0.5 text-[10px] text-slate-300">${esc(s || '—')}</span>`;
    }
    function alignBadge(a) {
      const s = String(a || '');
      if (s === 'U.S.') return `<span class="inline-flex items-center whitespace-nowrap rounded border border-sky-500/35 bg-sky-500/10 px-1.5 py-0.5 text-[10px] text-sky-300">U.S.</span>`;
      if (/ally/i.test(s)) return `<span class="inline-flex items-center whitespace-nowrap rounded border border-emerald-500/35 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] text-emerald-300">${esc(s)}</span>`;
      if (/non-aligned/i.test(s)) return `<span class="inline-flex items-center whitespace-nowrap rounded border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 text-[10px] text-amber-300">${esc(s)}</span>`;
      if (/near-peer|state/i.test(s)) return `<span class="inline-flex items-center whitespace-nowrap rounded border border-rose-500/35 bg-rose-500/10 px-1.5 py-0.5 text-[10px] text-rose-300">${esc(s)}</span>`;
      return `<span class="inline-flex items-center whitespace-nowrap rounded border border-slate-700 bg-slate-800/70 px-1.5 py-0.5 text-[10px] text-slate-300">${esc(s || '—')}</span>`;
    }
    function biasBadge(b) {
      const s = String(b || '');
      if (/official primary/i.test(s)) return `<span class="inline-flex items-center whitespace-nowrap rounded border border-emerald-500/35 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] text-emerald-300">${esc(s)}</span>`;
      if (/triangulate|partisan|noise/i.test(s)) return `<span class="inline-flex items-center whitespace-nowrap rounded border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 text-[10px] text-amber-300">${esc(s)}</span>`;
      return `<span class="inline-flex items-center whitespace-nowrap rounded border border-sky-500/25 bg-sky-500/10 px-1.5 py-0.5 text-[10px] text-sky-200">${esc(s || '—')}</span>`;
    }

    // =========================================================================
    // 4. DEDUPLICATION & NORMALIZATION ENGINE (USED ON LIVE SYNC ROWS TOO)
    // =========================================================================
    function deduplicateAndNormalize(rawData) {
      const out = deepClone(rawData);

      // Deduplicate Power Players by normalized company name
      const ppSeen = new Set();
      const ppClean = [];
      let ppDups = 0;
      for (const row of (out.powerPlayers || [])) {
        if (!row.company) continue;
        const k = normalizeKey(row.company);
        if (ppSeen.has(k)) { ppDups++; continue; }
        ppSeen.add(k);
        ppClean.push(row);
      }
      out.powerPlayers = ppClean;

      // Cross-enrich Power Players from Core Primes & Global Tech
      const ppByTicker = new Map();
      for (const p of out.powerPlayers) {
        const tk = String(p.ticker || '').split(':').pop().trim().toUpperCase();
        if (tk && tk !== 'PRIVATE') ppByTicker.set(tk, p);
      }
      let cpMerged = 0;
      for (const c of (out.corePrimes || [])) {
        const tk = String(c.ticker || '').toUpperCase();
        const match = ppByTicker.get(tk);
        if (match) {
          cpMerged++;
          match.livePrice = c.price;
          match.dailyChg = c.dailyChg;
          match.pe = c.pe;
          match.backlog = c.backlog;
          match.opMargin = c.opMargin;
          match.mergedFrom = 'Core Primes & ETFs';
        }
      }
      let gtMerged = 0;
      for (const g of (out.globalTech || [])) {
        const tk = String(g.ticker || '').split(':').pop().trim().toUpperCase();
        const match = ppByTicker.get(tk);
        if (match) {
          gtMerged++;
          match.livePrice = g.price;
          match.dailyChg = g.dailyChg;
          match.yoyGrowth = g.yoyGrowth;
          match.programs = g.programs;
          match.catalyst = g.catalyst;
          match.mergedFrom = match.mergedFrom ? `${match.mergedFrom} + Global & Defense-Tech` : 'Global & Defense-Tech';
        }
      }

      // Deduplicate Global Sources
      const srcSeen = new Set();
      out.sources = (out.sources || []).filter(s => {
        if (!s.name) return false;
        const k = `${normalizeKey(s.name)}|${String(s.url || '').toLowerCase().replace(/\/$/, '')}`;
        if (srcSeen.has(k)) return false;
        srcSeen.add(k);
        return true;
      });

      // Deduplicate Telegram OSINT channels (Unicode-safe)
      const tgSeen = new Set();
      let tgDups = 0;
      out.telegram = (out.telegram || []).filter(c => {
        if (!c.name) return false;
        const k = normalizeKey(c.name);
        if (tgSeen.has(k)) { tgDups++; return false; }
        tgSeen.add(k);
        return true;
      });

      // Deduplicate Weekday Monitor Feed by DTG + normalized headline
      const feedSeen = new Set();
      out.monitorFeed = (out.monitorFeed || []).filter(f => {
        if (!f.headline && !f.entity) return false;
        const k = `${String(f.dtg || '').trim()}|${normalizeKey(f.headline)}`;
        if (feedSeen.has(k)) return false;
        feedSeen.add(k);
        return true;
      });

      // Deduplicate Multi-Platform Intel Blueprint entries
      const bpSeen = new Set();
      let bpDups = 0;
      out.intelBlueprint = (out.intelBlueprint || []).filter(b => {
        if (!b.name) return false;
        const k = `${String(b.id || '').trim()}|${normalizeKey(b.name)}`;
        if (bpSeen.has(k)) { bpDups++; return false; }
        bpSeen.add(k);
        return true;
      });

      out.meta = out.meta || {};
      out.meta.dedupStats = {
        powerPlayersUnique: out.powerPlayers.length,
        powerPlayersDupsRemoved: ppDups,
        corePrimesMerged: cpMerged,
        globalTechMerged: gtMerged,
        telegramUnique: out.telegram.length,
        telegramDupsRemoved: tgDups,
        sourcesUnique: out.sources.length,
        blueprintUnique: out.intelBlueprint.length,
        blueprintDupsRemoved: bpDups
      };
      return out;
    }



export {
  SPREADSHEET_ID, SPREADSHEET_URL, getSpreadsheetUrl, SHEET_TABS, STORAGE_KEYS, MONTHS,
  lsGet, lsSet, state,
  deepClone, esc, safeUrl, normalizeKey, extractFirstUrl, cleanNum,
  fmtUsd, fmtPrice, fmtPct, fmtBillions, chgClass, uniqueVals, matchSearch,
  sortRows, sortArrow, showToast, parseDtgUtc, formatCountdown,
  severityBadge, alignBadge, biasBadge, deduplicateAndNormalize
};
