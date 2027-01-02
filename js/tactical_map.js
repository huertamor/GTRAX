// GTRAX v2.56 — Interactive Unclassified Common Operating Picture (COP) Tactical Map
// Leaflet + OpenStreetMap Dark Filter (maxZoom: 19, Zero API Keys)
// Strictly unclassified, ephemeral session state (zero credentials, zero private exports, zero street/home pins).
// Public-domain / open-license overlays with attribution:
//   - CIA World Factbook (Public Domain) · adsb.lol (ODbL 1.0) · NOAA HMS (Public Domain)
//   - FAA Boundary_Airspace (Public Domain) · DoD MIRTA (CC BY 4.0) · NGA World Port Index / NAVWARNs (Public Domain)
import { esc, state, safeUrl, parseDtgUtc, formatCountdown } from './utils.js?v=3.0b11';
import {
  getAirspaceLayerSnapshot,
  fetchAirspaceData,
  enrichAircraftDetails,
  getAircraftEnrichment,
  faaRegistryUrl,
  registerAirspaceChangeListener,
  isDcSectorPublic,
  syncAirspaceToViewport,
  getFollowMapView,
  setFollowMapView,
  activateAirspaceLayer,
} from './airspace_monitor.js?v=3.0b11';
import { parseEventSymbols, deriveFlowCompromiseAlerts, EVENT_DOMAIN_META, FLOW_TYPE_META } from './geomap_intel.js?v=3.0b11';
import { INTEL_HQ_NODES } from './intel_hqs.js?v=3.0b11';
import { fetchDossier } from './dossiers.js?v=3.0b11';
import { freshnessBadgeHtml, parseGtraxDate } from './freshness.js?v=3.0b11';
import { formatCoordBlock } from './coords.js?v=3.0b11';
import {
  getMaritimeLayerSnapshot,
  fetchMaritimeData,
  syncMaritimeToViewport,
  registerMaritimeChangeListener,
  renderMaritimeMonitor,
  formatSeenAge,
  VESSEL_CLASSES,
} from './maritime_monitor.js?v=3.0b11';

const ADSBLOL_ATTRIBUTION = 'Contains information derived from adsb.lol contributors (https://adsb.lol/), made available under ODbL 1.0.';

const GNSS_WATCH_BOXES = [
  { id: 'cuba-fl', theater: 'Florida Straits / Cuba', lat: 23.0, lon: -81.0, radiusMeters: 280000, cpId: 'CP-36', keyword: 'cuba' },
  { id: 'baltic-fi', theater: 'Baltic / Gulf of Finland', lat: 59.5, lon: 24.5, radiusMeters: 280000, cpId: 'CP-16', keyword: 'baltic' },
  { id: 'hormuz', theater: 'Strait of Hormuz / Gulf of Oman', lat: 26.2, lon: 56.2, radiusMeters: 280000, cpId: 'CP-06', keyword: 'hormuz' },
];

const tmState = {
  map: null,
  containerEl: null,
  layers: {
    countries: true,
    air: true,
    ground: true,
    chokepoints: true,
    restrictions: true,
    diplomatic: true,
    gnss: true,
    supplyChain: false,
    hqs: false,
    usBases: false,
    borderPosture: false,
    ciLayer: false,
    combatZones: false,
    nuclearLayer: false,
    impactPoints: false,
    strikeVectors: false,
    infraLinks: false,
    maritime: false,
    scenario: true,
    showInactiveRestrictions: false,
    showUnverifiedExtensions: false,
    showLegend: false,
    showRefPanel: false,
    // Public-Domain Reference Overlays (opt-in OFF by default to keep initial load fast)
    refNgaPorts: false,
    refNoaaHms: false,
    refFaaAirspace: false,
    refDodMirta: false,
  },
  timeWindow: 'all', // '7d' | '30d' | 'all'
  activeScenarioId: 'SC-23',
  activeDossier: null,
  activeCountryId: null,
  activeDrawerTab: 'all', // 'all' | 'factbook' | 'players' | 'alerts'
  osintFeeds: null,
  osintFeedsLoading: false,
  osintFeedsError: null,
  refCache: {
    ngaPortsNavwarns: null,
    noaaHms: null,
    faaAirspace: null,
    dodMirta: null,
  },
  refStatus: {
    ngaPortsNavwarns: '',
    noaaHms: '',
    faaAirspace: '',
    dodMirta: '',
  },
  // Leaflet layer groups
  countriesGroup: null,
  airGroup: null,
  airMarkers: new Map(),
  maritimeGroup: null,
  maritimeMarkers: new Map(),
  groundGroup: null,
  chokepointsGroup: null,
  diplomaticGroup: null,
  gnssGroup: null,
  supplyChainGroup: null,
  usBasesData: null,
  usBasesLoading: false,
  usBasesError: null,
  usBasesFilter: { theater: 'ALL', branch: 'ALL', cocom: 'ALL' },
  impactPointsData: null,
  impactPointsLoading: false,
  strikeWavesData: null,
  strikeWavesLoading: false,
  strikeWaveFilter: 'ALL',
  strikeVectorsGroup: null,
  infraLinksGroup: null,
  impactPointsGroup: null,
  impactMarkers: new Map(),
  usBasesGroup: null,
  borderPostureData: null,
  borderPostureLoading: false,
  borderPostureError: null,
  borderPostureFilter: 'ALL',
  borderPostureGroup: null,
  ciData: null,
  ciLoading: false,
  ciError: null,
  ciFilter: 'ALL',
  ciGroup: null,
  combatZonesData: null,
  combatZonesLoading: false,
  combatZonesGroup: null,
  nuclearData: null,
  nuclearLoading: false,
  nuclearGroup: null,
  hqGroup: null,
  scenarioGroup: null,
  restrictionsGroup: null,
  refNgaGroup: null,
  refNoaaGroup: null,
  refFaaGroup: null,
  refMirtaGroup: null,
  restrictionsTimerId: null,
  lastCenter: null,
  lastZoom: null,
  listenerBound: false,
  maritimeListenerBound: false,
  escBound: false,
  moveDebounceId: null,
  maritimeMoveDebounceId: null,
  suppressMoveSyncUntil: 0,
  viewportLabel: '',
};

// ============================================================================
// SHARED EVIDENCE, FRESHNESS, CATALYST & MARKET HELPERS
// ============================================================================

function getResponsivePopupWidth(desktopMax = 320) {
  try {
    const w = window.innerWidth || 1024;
    return w < 520 ? Math.max(230, w - 56) : desktopMax;
  } catch (_) {
    return desktopMax;
  }
}

function getSnapshotAnchorMs() {
  const ts = parseGtraxDate(state.data?.meta?.snapshotTimestamp || state.data?.meta?.updatedAt || state.data?.meta?.blufTearline?.icodUtc);
  const snapMs = ts ? ts.getTime() : Date.now();
  return Math.max(Date.now(), snapMs);
}

function getIcodDtg() {
  return state.data?.meta?.blufTearline?.icodDtg || state.data?.meta?.lastSyncedDtg || state.data?.meta?.dtg || 'ICOD N/A';
}

function normalizeEvidenceGrade(raw) {
  const s = String(raw || '').toLowerCase();
  if (/unverified|rumor|speculat|single-source|unconfirmed|pending independent/.test(s)) {
    return {
      label: 'Unverified Claim',
      short: 'UNVERIFIED CLAIM',
      color: '#ff8a8e',
      border: 'rgba(255,90,95,0.75)',
      bg: '#241013',
    };
  }
  if (/official claim|claimed|statement|ministry|spokesperson|kremlin|tehran claimed|houthi/.test(s)) {
    return {
      label: 'Official Claim',
      short: 'OFFICIAL CLAIM',
      color: '#f5c542',
      border: 'rgba(245,197,66,0.75)',
      bg: '#221B0A',
    };
  }
  return {
    label: 'Documented',
    short: 'DOCUMENTED',
    color: '#43d98a',
    border: 'rgba(67,217,138,0.70)',
    bg: '#0D1E16',
  };
}

function formatAgeLabel(rawTs, nowMs = Date.now()) {
  const dt = typeof rawTs === 'number' ? new Date(rawTs) : parseGtraxDate(rawTs);
  if (!dt || Number.isNaN(dt.getTime())) return 'Age: N/A';
  const diffMs = Math.max(0, nowMs - dt.getTime());
  const hrs = Math.floor(diffMs / 3600000);
  if (hrs < 1) return '<1h ago';
  if (hrs < 48) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function passesTimeWindow(rawTs, nowMs = getSnapshotAnchorMs()) {
  const tw = tmState.timeWindow || 'all';
  if (tw === 'all') return true;
  if (!rawTs) return true;
  const dt = typeof rawTs === 'number' ? new Date(rawTs) : parseGtraxDate(rawTs);
  if (!dt || Number.isNaN(dt.getTime())) return true;
  const days = tw === '7d' ? 7 : 30;
  return (nowMs - dt.getTime()) <= days * 86400000;
}

function extractCorrelatedAssets(text, explicitList = []) {
  const out = [];
  const seen = new Set();
  const push = (item) => {
    const clean = String(item || '').trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push(clean);
  };
  (explicitList || []).forEach(push);

  const src = String(text || '');
  // Match well-known defense/macro tickers, FX pairs, or commodities mentioned in snapshot text
  const knownAssets = [
    'LMT', 'RTX', 'NOC', 'GD', 'LHX', 'HII', 'BA', 'PLTR', 'KTOS', 'RKLB', 'AVAV',
    'RHM.DE', 'RHM', 'SAAB-B.ST', 'SAAB', 'BA.L', 'BAE', 'SAF.PA', 'HO.PA', 'LDO.MI', 'KOG.OL',
    'NVDA', 'TSM', 'ASML', 'SOXX', 'MP', 'REMX', 'LYC', 'PPTA', 'CCJ', 'URA',
    'AAL', 'DAL', 'UAL', 'LUV', 'JBLU', 'CCL', 'RCL', 'ZIM', 'BWET', 'FRO', 'COIN',
    'ITA', 'PPA', 'XLE', 'USO', 'GLD', 'UUP', 'VIX', 'DXY', 'EURUSD', 'USDKRW', 'USDJPY', 'USDTWD',
    'S.TO', 'Brent', 'WTI',
  ];
  knownAssets.forEach(sym => {
    const escaped = sym.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(?:^|[^A-Za-z0-9])${escaped}(?:$|[^A-Za-z0-9])`);
    if (re.test(src)) push(sym);
  });

  // Contextual commodity/FX mapping if no explicit ticker matched
  const lo = src.toLowerCase();
  if (out.length === 0) {
    if (/hormuz|oil|tanker|crude|opec|saudi|iran|bahrain|kuwait|oman/.test(lo)) {
      push('Brent Crude'); push('WTI'); push('BWET'); push('XLE');
    } else if (/red sea|houthi|mokha|mandeb|suez|yemen/.test(lo)) {
      push('ZIM'); push('Brent Crude'); push('USD/EGP');
    } else if (/cuba|havana|mufh|notam|florida|caribbean/.test(lo)) {
      push('AAL'); push('DAL'); push('LUV'); push('CCL'); push('S.TO');
    } else if (/taiwan|chip|hbm|semiconductor|tsmc|lithography/.test(lo)) {
      push('TSM'); push('NVDA'); push('SOXX'); push('ASML');
    } else if (/rare earth|magnet|gallium|germanium|antimony|cobalt|lithium|nickel|uranium/.test(lo)) {
      push('MP'); push('REMX'); push('CCJ');
    } else if (/ukraine|russia|finland|baltic|nato|poland|ceasefire/.test(lo)) {
      push('RHM.DE'); push('SAAB-B.ST'); push('RTX'); push('EUR/USD');
    }
  }
  return out.slice(0, 7);
}

function findLinkedCatalyst(hints = []) {
  const cats = Array.isArray(state.data?.catalysts) ? state.data.catalysts : [];
  if (!cats.length) return null;
  const terms = hints
    .flatMap(h => String(h || '').split(/[,/|;]+/))
    .map(t => t.trim().toLowerCase())
    .filter(t => t.length >= 3 && !['the', 'and', 'for', 'with', 'all', 'global', 'active', 'united'].includes(t));
  if (!terms.length) return null;

  const nowMs = Date.now();
  const scored = [];
  for (const c of cats) {
    const hay = `${c.event || ''} ${c.affected || ''} ${c.sourceText || ''}`.toLowerCase();
    let score = 0;
    for (const term of terms) {
      if (hay.includes(term)) score += term.length >= 5 ? 3 : 2;
    }
    if (score === 0) continue;
    const dt = parseDtgUtc(c.dtg) || parseGtraxDate(c.date);
    const ts = dt ? dt.getTime() : 0;
    const isFuture = ts >= nowMs - 86400000;
    scored.push({ c, score: score + (isFuture ? 5 : 0), ts, isFuture });
  }
  if (!scored.length) return null;
  scored.sort((a, b) => {
    if (b.isFuture !== a.isFuture) return b.isFuture ? 1 : -1;
    if (b.score !== a.score) return b.score - a.score;
    return a.ts - b.ts;
  });
  const best = scored[0].c;
  const dt = parseDtgUtc(best.dtg) || parseGtraxDate(best.date);
  const cd = dt ? formatCountdown(dt) : null;
  return {
    dtg: best.dtg || best.date || 'TBD',
    date: best.date || '',
    event: best.event || '',
    countdown: cd?.label || '',
    sourceUrl: safeUrl(best.sourceUrl || ''),
  };
}

function buildEvidenceCardHtml({
  categoryLabel = 'OSINT MARKER',
  accentColor = '#00d4ff',
  title = '',
  evidenceGrade = 'Documented',
  dtg = '',
  timestamp = null,
  summary = '',
  metaRows = [],
  sources = [],
  correlatedAssets = [],
  catalyst = null,
  cpId = '',
  attribution = '',
  footerNote = '',
  extraActionHtml = '',
}) {
  const eg = normalizeEvidenceGrade(evidenceGrade);
  const freshSource = timestamp || dtg;
  const freshBadge = freshSource ? freshnessBadgeHtml(freshSource, { compact: true }) : '';
  const ageStr = freshSource ? formatAgeLabel(freshSource) : '';
  const validSources = (sources || [])
    .map(s => (typeof s === 'string' ? { label: 'Primary Source', url: safeUrl(s) } : { label: s.label || 'Primary Source', url: safeUrl(s.url || '') }))
    .filter(s => s.url);

  const cpObj = cpId ? (state.data?.countryProfiles || []).find(c => c.id === cpId) : null;

  return `
    <div style="font-family:'JetBrains Mono',monospace;font-size:10px;color:#E8E8EC;min-width:240px;max-width:315px;line-height:1.42;">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:4px;border-bottom:1px solid #2A2A32;padding-bottom:4px;margin-bottom:5px;">
        <span style="padding:1px 5px;border:1px solid ${eg.border};background:${eg.bg};color:${eg.color};font-size:8.5px;font-weight:700;letter-spacing:0.04em;">${esc(eg.short)}</span>
        <span style="color:${accentColor};font-size:8.5px;font-weight:600;text-transform:uppercase;">${esc(categoryLabel)}</span>
      </div>
      <div style="font-weight:700;font-size:11px;color:#FFFFFF;margin-bottom:4px;line-height:1.3;">${esc(title)}</div>
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin-bottom:4px;color:#9EB8D4;font-size:9px;">
        <span>DTG: <strong style="color:#E8E8EC;">${esc(dtg || getIcodDtg())}</strong></span>
        ${freshBadge}
        ${ageStr ? `<span style="color:#8E8E98;">(${esc(ageStr)})</span>` : ''}
      </div>
      ${summary ? `<div style="color:#C7C7CF;font-size:9.5px;margin-bottom:5px;line-height:1.38;">${esc(summary)}</div>` : ''}
      ${metaRows.length ? `<div style="border-top:1px solid #1E1E24;padding-top:4px;margin-bottom:5px;space-y:2px;">${metaRows.map(([k, v]) => `<div><span style="color:#6E6E7A;">${esc(k)}:</span> <span style="color:#D8D8E0;">${esc(v)}</span></div>`).join('')}</div>` : ''}
      ${correlatedAssets.length ? `
        <div style="border:1px solid #2A2A32;background:#08080A;padding:4px 5px;margin-bottom:5px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;margin-bottom:3px;">
            <span style="color:#C2994A;font-size:8px;font-weight:700;letter-spacing:0.04em;">MARKET / COMMODITY / FX REF</span>
            <span style="color:#E6C987;border:1px solid rgba(194,153,74,0.5);padding:0 3px;font-size:7.5px;">CORRELATION ≠ CAUSATION</span>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:3px;">
            ${correlatedAssets.map(a => `<span style="padding:1px 4px;border:1px solid #2A2A32;background:#101116;color:#E8E8EC;font-size:8.5px;">${esc(a)}</span>`).join('')}
          </div>
        </div>` : ''}
      ${catalyst ? `
        <div style="border:1px solid rgba(0,212,255,0.35);background:#071319;padding:4px 5px;margin-bottom:5px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
            <span style="color:#00d4ff;font-size:8px;font-weight:700;">LINKED CATALYST · ${esc(catalyst.dtg)}</span>
            ${catalyst.countdown ? `<span style="color:#f5c542;font-size:8px;">${esc(catalyst.countdown)}</span>` : ''}
          </div>
          <div style="color:#D4E6F0;font-size:9px;margin-top:2px;">${esc(catalyst.event.slice(0, 125))}${catalyst.event.length > 125 ? '…' : ''}</div>
        </div>` : ''}
      ${validSources.length ? `
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px;padding-top:4px;border-top:1px solid #1E1E24;">
          ${validSources.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" style="color:#8BB4D9;text-decoration:underline;font-size:9px;">${esc(s.label)} ↗</a>`).join('')}
        </div>` : ''}
      ${attribution ? `<div style="margin-top:4px;color:#8E8E98;font-size:8px;line-height:1.3;">${esc(attribution)}</div>` : ''}
      <div style="margin-top:5px;padding-top:4px;border-top:1px solid #1E1E24;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;">
        <span style="color:#43d98a;font-size:8px;">${esc(footerNote || 'UNCLASSIFIED // OSINT')}</span>
        <div style="display:flex;align-items:center;gap:6px;">
          ${extraActionHtml}
          ${cpObj ? `<button type="button" onclick="window.__gtraxOpenCountryDossier && window.__gtraxOpenCountryDossier('${esc(cpObj.id)}')" style="color:#00d4ff;background:#071A21;border:1px solid rgba(0,212,255,0.55);padding:1px 6px;cursor:pointer;font-family:inherit;font-size:8.5px;">${esc(cpObj.country)} Dossier →</button>` : ''}
        </div>
      </div>
    </div>
  `;
}

// ============================================================================
// COUNTRY DOSSIER SIDE DRAWER (MODULE 1)
// ============================================================================

function getCountryKeywords(cp) {
  const kws = new Set();
  const baseName = String(cp.country || '').replace(/\(.*?\)/g, '').trim();
  baseName.split(/[\/,&–-]+/).forEach(part => {
    const t = part.trim().toLowerCase();
    if (t.length >= 3) kws.add(t);
  });
  if (cp.isoCode && cp.isoCode.length >= 3) kws.add(cp.isoCode.toLowerCase());
  const aliases = {
    'CP-01': ['united states', 'u.s.', 'pentagon', 'washington', 'white house', 'florida', 'mar-a-lago'],
    'CP-02': ['china', 'prc', 'beijing', 'mofcom', 'pla'],
    'CP-03': ['russia', 'moscow', 'kremlin', 'putin'],
    'CP-04': ['ukraine', 'kyiv', 'zelensky'],
    'CP-05': ['israel', 'tel aviv', 'idf', 'eisenkot', 'bank of israel'],
    'CP-06': ['iran', 'tehran', 'hormuz', 'irgc'],
    'CP-07': ['taiwan', 'taipei', 'tsmc', 'bashi'],
    'CP-08': ['japan', 'tokyo'],
    'CP-09': ['south korea', 'seoul', 'sk hynix', 'korea'],
    'CP-13': ['saudi', 'riyadh', 'jeddah', 'bahrain', 'manama'],
    'CP-16': ['canada', 'finland', 'arctic', 'norway', 'sweden', 'baltic'],
    'CP-18': ['drc', 'congo', 'lobito', 'cobalt'],
    'CP-28': ['egypt', 'suez', 'cairo'],
    'CP-36': ['cuba', 'havana', 'mufh', 'guantánamo', 'guantanamo', 'a0060', 'sc-23'],
    'CP-37': ['united kingdom', 'uk ', 'britain', 'london', 'v0040'],
    'CP-38': ['france', 'paris', 'f2654'],
    'CP-39': ['germany', 'berlin', 'rheinmetall'],
    'CP-41': ['uae', 'abu dhabi', 'dubai', 'fujairah'],
    'CP-47': ['panama', 'canal', 'gatun'],
    'CP-48': ['north korea', 'dprk', 'pyongyang'],
    'CP-51': ['yemen', 'houthi', 'mokha', 'bab el-mandeb', 'red sea', 'aden'],
    'CP-52': ['myanmar', 'burma', 'kachin'],
  };
  (aliases[cp.id] || []).forEach(a => kws.add(a));
  return [...kws];
}

function matchesCountryText(text, keywords) {
  const hay = ` ${String(text || '').toLowerCase()} `;
  return keywords.some(kw => kw.length >= 3 && hay.includes(kw));
}

function getDefenseBudgetForCountry(cp) {
  const budgets = Array.isArray(state.data?.defenseBudgets) ? state.data.defenseBudgets : [];
  const kws = getCountryKeywords(cp);
  return budgets.find(b => {
    const bc = String(b.country || '').toLowerCase();
    return bc === String(cp.country || '').toLowerCase() || kws.some(kw => kw.length >= 4 && bc.includes(kw));
  }) || null;
}

function getCountryFilteredIntel(cp) {
  const kws = getCountryKeywords(cp);
  const mf = (state.data?.monitorFeed || [])
    .map((row, idx) => ({ ...row, rowRef: `R${11 + idx}` }))
    .filter(r => matchesCountryText(`${r.region || ''} ${r.entity || ''} ${r.headline || ''} ${r.takeaway || ''}`, kws))
    .reverse()
    .slice(0, 12);

  const cats = (state.data?.catalysts || [])
    .filter(c => matchesCountryText(`${c.event || ''} ${c.affected || ''} ${c.sourceText || ''}`, kws))
    .slice(0, 10);

  const dipAlerts = (state.data?.copDiplomaticAlerts || [])
    .filter(a => a.cpId === cp.id || matchesCountryText(`${a.mission} ${a.country} ${a.headline}`, kws));

  const restrs = (state.data?.restrictionsOverlay?.items || [])
    .filter(r => {
      const ev = evaluateRestrictionState(r);
      return ev.bucket === 'active' && matchesCountryText(`${r.title} ${r.code} ${r.notes}`, kws);
    });

  const scNodes = (state.data?.supplyChain || []).filter(sc => {
    const geo = state.data?.copSupplyChainGeo?.[sc.id];
    return (geo && geo.cpId === cp.id) || matchesCountryText(`${sc.countries || ''} ${sc.component || ''}`, kws);
  });

  const corpPlayers = (state.data?.powerPlayers || [])
    .filter(p => matchesCountryText(`${p.region || ''} ${p.alignment || ''} ${p.company || ''}`, kws))
    .slice(0, 8);

  return { mf, cats, dipAlerts, restrs, scNodes, corpPlayers };
}

function ensureCountryDrawerDom() {
  let backdrop = document.getElementById('tm-country-drawer-backdrop');
  let drawer = document.getElementById('tm-country-drawer');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.id = 'tm-country-drawer-backdrop';
    backdrop.className = 'hidden fixed inset-0 z-[1090] bg-black/75';
    backdrop.addEventListener('click', closeCountryDossierDrawer);
    document.body.appendChild(backdrop);
  }
  if (!drawer) {
    drawer = document.createElement('aside');
    drawer.id = 'tm-country-drawer';
    drawer.setAttribute('aria-label', 'Country Dossier Drawer');
    drawer.className = 'hidden fixed top-0 right-0 z-[1100] h-full w-full max-w-xl bg-[#08080A] border-l border-[#2A2A32] flex flex-col max-sm:top-auto max-sm:bottom-0 max-sm:left-0 max-sm:h-[88dvh] max-sm:max-w-full max-sm:border-l-0 max-sm:border-t';
    document.body.appendChild(drawer);
  }
  if (!tmState.escBound) {
    tmState.escBound = true;
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeCountryDossierDrawer();
    });
  }
  return { backdrop, drawer };
}

export function closeCountryDossierDrawer() {
  tmState.activeCountryId = null;
  document.getElementById('tm-country-drawer-backdrop')?.classList.add('hidden');
  document.getElementById('tm-country-drawer')?.classList.add('hidden');
}

export function openCountryDossierDrawer(cpId, tab = 'all') {
  const cp = (state.data?.countryProfiles || []).find(c => c.id === cpId);
  if (!cp) return;
  tmState.activeCountryId = cp.id;
  tmState.activeDrawerTab = tab || 'all';

  const { backdrop, drawer } = ensureCountryDrawerDom();
  const fb = cp.factbook || {};
  const players = Array.isArray(cp.keyPowerPlayers) ? cp.keyPowerPlayers : [];
  const adminPrincipals = cp.id === 'CP-01' && Array.isArray(state.data?.adminPrincipals) ? state.data.adminPrincipals : [];
  const budget = getDefenseBudgetForCountry(cp);
  const intel = getCountryFilteredIntel(cp);
  const totalAlerts = intel.mf.length + intel.dipAlerts.length + intel.restrs.length;
  const totalPlayers = players.length + adminPrincipals.length;

  const showFactbook = tmState.activeDrawerTab === 'all' || tmState.activeDrawerTab === 'factbook';
  const showPlayers = tmState.activeDrawerTab === 'all' || tmState.activeDrawerTab === 'players';
  const showAlerts = tmState.activeDrawerTab === 'all' || tmState.activeDrawerTab === 'alerts';

  const fbItems = [
    ['GDP (PPP)', fb.gdpPpp || 'Public baseline pending'],
    ['Public Debt % GDP', fb.debtPctGdp || '—'],
    ['FX Reserves', fb.fxReserves || '—'],
    ['Inflation (CPI)', fb.inflation || '—'],
    ['Current Account', fb.currentAccount || '—'],
    ['Military Spend % GDP', fb.milSpendPctGdp || (budget ? `${budget.pctGdp || budget.gdpPct} ($${budget.expenditureB || budget.budget || '—'}B)` : '—')],
    ['Net Energy Balance', fb.netEnergyBalance || cp.energy || '—'],
    ['Critical Minerals', fb.criticalMinerals || cp.supplyChain || '—'],
  ];
  const fbWide = [
    ['Top Export Commodities & Partner Concentration', fb.topExports || '—'],
    ['Top Import Commodities & Partner Concentration', fb.topImports || '—'],
    ['Ports / Rail / Pipelines Infrastructure', fb.portsRailPipelines || '—'],
  ];

  const fbUrl = safeUrl(fb.sourceUrl || 'https://www.cia.gov/the-world-factbook/');

  drawer.innerHTML = `
    <div class="sticky top-0 z-10 bg-[#08080A] border-b border-[#1E1E24] px-4 py-3 flex items-start justify-between gap-2">
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-1.5 mb-1">
          <span class="px-1.5 py-0.5 border border-[#00d4ff]/60 bg-[#071A21] font-mono text-[9px] text-[#00d4ff] font-semibold">${esc(cp.id)} · ${esc(cp.isoCode || '—')}</span>
          <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] font-mono text-[9px] text-[#9EB8D4]">${esc(cp.theater || 'Global')}</span>
          <span class="px-1.5 py-0.5 border border-[#43d98a]/50 bg-[#0D1E16] font-mono text-[8.5px] text-[#43d98a]">UNCLASSIFIED // OSINT</span>
          ${freshnessBadgeHtml(state.data?.meta?.snapshotTimestamp || getIcodDtg(), { prefix: 'ICOD', compact: true })}
        </div>
        <h2 class="text-sm font-semibold text-[#FFFFFF] tracking-wide uppercase truncate">${esc(cp.country)} — Country Dossier</h2>
        <div class="text-[10px] font-mono text-[#8E8E98] mt-0.5">
          Vintage: <span class="text-[#C7C7CF]">${esc(fb.vintage || 'GTRAX Country Profile Baseline (Public-Domain Archive · Jan 2026)')}</span>
        </div>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        ${Number.isFinite(Number(cp.lat)) && Number.isFinite(Number(cp.lon)) ? `<button type="button" id="tm-drawer-pan" class="px-2 py-1 border border-[#5D7F9E] bg-[#0D131B] text-[#9EB8D4] hover:text-white font-mono text-[9.5px] uppercase cursor-pointer" title="Pan map to ${esc(cp.country)}">Center ⌖</button>` : ''}
        <button type="button" id="tm-drawer-close" aria-label="Close Country Dossier" class="min-w-[36px] min-h-[36px] px-2 py-1 border border-[#2A2A32] bg-[#0D0D10] text-[#8E8E98] hover:text-white font-mono text-base leading-none cursor-pointer">&times;</button>
      </div>
    </div>

    <!-- Drawer Section Tabs -->
    <div class="px-4 py-1.5 border-b border-[#1E1E24] bg-[#0A0A0D] flex items-center gap-1 overflow-x-auto no-scrollbar font-mono text-[9.5px]">
      ${[
        ['all', 'All Sections'],
        ['factbook', 'Profile Baseline'],
        ['players', `Power Players (${totalPlayers})`],
        ['alerts', `Alerts (${totalAlerts}) & Catalysts (${intel.cats.length})`],
      ].map(([k, lbl]) => `
        <button type="button" data-drawer-tab="${k}" class="px-2 py-1 border whitespace-nowrap uppercase cursor-pointer ${tmState.activeDrawerTab === k ? 'border-[#00d4ff] bg-[#071A21] text-[#00d4ff]' : 'border-[#2A2A32] bg-[#0D0D10] text-[#8E8E98] hover:text-[#E8E8EC]'}">${esc(lbl)}</button>
      `).join('')}
    </div>

    <!-- Scrollable Drawer Body -->
    <div class="flex-1 overflow-y-auto thin-scroll px-4 py-3 space-y-4 text-xs">
      ${showFactbook ? `
        <section class="space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E1E24] pb-1">
            <span class="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#00d4ff]">1. GTRAX Country Profile Baseline</span>
            <div class="flex items-center gap-2 font-mono text-[9px]">
              <span class="text-[#43d98a]">Public Domain</span>
              ${fbUrl ? `<a href="${esc(fbUrl)}" target="_blank" rel="noopener noreferrer" class="text-[#8BB4D9] underline">Baseline Archive ↗</a>` : ''}
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            ${fbItems.map(([k, v]) => `
              <div class="border border-[#1E1E24] bg-[#0D0D10] p-2">
                <div class="font-mono text-[9px] uppercase tracking-wider text-[#6E6E7A]">${esc(k)}</div>
                <div class="mt-0.5 text-[11px] text-[#E8E8EC] leading-snug">${esc(v)}</div>
              </div>
            `).join('')}
          </div>
          <div class="space-y-1.5">
            ${fbWide.map(([k, v]) => `
              <div class="border border-[#1E1E24] bg-[#0D0D10] p-2">
                <div class="font-mono text-[9px] uppercase tracking-wider text-[#6E6E7A]">${esc(k)}</div>
                <div class="mt-0.5 text-[11px] text-[#D4D4DC] leading-snug">${esc(v)}</div>
              </div>
            `).join('')}
          </div>
          <!-- GTRAX Strategic & IC Baseline -->
          <div class="border border-[#1E1E24] bg-[#0A0B0F] p-2.5 space-y-1.5">
            <div class="font-mono text-[9px] uppercase tracking-wider text-[#9EB8D4]">GTRAX Strategic &amp; Unclassified IC Context (${esc(cp.confidence || 'Baseline')} Confidence)</div>
            <div class="text-[11px] text-[#C7C7CF] space-y-1 leading-snug">
              <div><span class="text-[#6E6E7A] font-mono">Stability:</span> ${esc(cp.stability || '—')}</div>
              <div><span class="text-[#6E6E7A] font-mono">DIB / Capabilities:</span> ${esc(cp.dib || '—')} — ${esc(cp.capabilities || '—')}</div>
              <div><span class="text-[#6E6E7A] font-mono">Alliances / Sanctions:</span> ${esc(cp.alliances || '—')} | ${esc(cp.sanctions || '—')}</div>
              <div><span class="text-[#6E6E7A] font-mono">Flashpoints:</span> <span class="text-[#E6C987]">${esc(cp.flashpoints || '—')}</span></div>
              ${cp.intelAgencies ? `<div><span class="text-[#6E6E7A] font-mono">Public IC Agencies:</span> ${esc(cp.intelAgencies)}</div>` : ''}
              ${cp.intelLeadership ? `<div><span class="text-[#6E6E7A] font-mono">Public Official Leadership:</span> ${esc(cp.intelLeadership)}</div>` : ''}
            </div>
          </div>
        </section>
      ` : ''}

      ${showPlayers ? `
        <section class="space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E1E24] pb-1">
            <span class="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#C2994A]">2. Key Power Players (Public Official Roles Only)</span>
            <span class="font-mono text-[8.5px] text-[#6E6E7A]">ZERO PRIVATE DATA</span>
          </div>
          ${players.length ? players.map(p => {
            const eg = normalizeEvidenceGrade(p.evidenceGrade);
            const pUrl = safeUrl(p.sourceUrl || '');
            return `
              <div class="border border-[#1E1E24] bg-[#0D0D10] p-2.5 space-y-1.5">
                <div class="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div class="text-[12px] font-semibold text-[#FFFFFF]">${esc(p.name)}</div>
                    <div class="font-mono text-[9.5px] text-[#9EB8D4]">${esc(p.role)}</div>
                  </div>
                  <span class="px-1.5 py-0.5 border font-mono text-[8px] font-semibold" style="border-color:${eg.border};background:${eg.bg};color:${eg.color}">${esc(eg.short)}</span>
                </div>
                <div class="text-[11px] text-[#C7C7CF] space-y-1 leading-snug">
                  <div><span class="font-mono text-[9.5px] text-[#6E6E7A]">Incentives:</span> ${esc(p.incentives || '—')}</div>
                  <div><span class="font-mono text-[9.5px] text-[#6E6E7A]">Stated Priorities:</span> ${esc(p.priorities || '—')}</div>
                  <div><span class="font-mono text-[9.5px] text-[#6E6E7A]">Alliances / Friction:</span> ${esc(p.alliancesFriction || '—')}</div>
                  <div><span class="font-mono text-[9.5px] text-[#6E6E7A]">Last Official Appearance:</span> <span class="text-[#E8E8EC]">${esc(p.lastOfficialAppearance || '—')}</span></div>
                  <div><span class="font-mono text-[9.5px] text-[#6E6E7A]">Next Term / Catalyst:</span> <span class="text-[#00d4ff]">${esc(p.nextCatalystWindow || '—')}</span></div>
                </div>
                ${pUrl ? `<div class="pt-1 border-t border-[#1E1E24]"><a href="${esc(pUrl)}" target="_blank" rel="noopener noreferrer" class="font-mono text-[9.5px] text-[#8BB4D9] underline">Official Public Portal ↗</a></div>` : ''}
              </div>
            `;
          }).join('') : `<div class="border border-[#1E1E24] bg-[#0D0D10] p-2.5 font-mono text-[10px] text-[#8E8E98]">No country-specific official profile entries logged yet.</div>`}

          ${adminPrincipals.length ? `
            <div class="border border-[#1E1E24] bg-[#0A0B0F] p-2.5 space-y-1.5">
              <div class="font-mono text-[9px] uppercase tracking-wider text-[#9EB8D4]">Documented U.S. Executive Principals (Public Official Schedules)</div>
              <div class="space-y-1.5">
                ${adminPrincipals.slice(0, 6).map(ap => {
                  const eg = normalizeEvidenceGrade(ap.evidenceGrade);
                  return `
                    <div class="border-l-2 border-[#2A2A32] pl-2 text-[10.5px]">
                      <div class="flex items-center justify-between gap-2">
                        <strong class="text-[#E8E8EC]">${esc(ap.principal)}</strong>
                        <span class="font-mono text-[8px]" style="color:${eg.color}">${esc(eg.short)}</span>
                      </div>
                      <div class="text-[#8E8E98] font-mono text-[9px]">${esc(ap.dateCategory || '')} · ${esc(ap.observation || '')}</div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          ` : ''}

          ${intel.corpPlayers.length ? `
            <div class="border border-[#1E1E24] bg-[#0A0B0F] p-2.5 space-y-1.5">
              <div class="flex items-center justify-between gap-2">
                <span class="font-mono text-[9px] uppercase tracking-wider text-[#C2994A]">Linked Defense-Industrial Power Players</span>
                <span class="font-mono text-[8px] text-[#E6C987] border border-[#9E7A38]/50 px-1">CORRELATION ≠ CAUSATION</span>
              </div>
              <div class="flex flex-wrap gap-1.5">
                ${intel.corpPlayers.map(p => `<span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] font-mono text-[9.5px] text-[#E8E8EC]">${esc(p.company)}${p.ticker ? ` <span class="text-[#54A47D]">(${esc(p.ticker)})</span>` : ''}</span>`).join('')}
              </div>
            </div>
          ` : ''}
        </section>
      ` : ''}

      ${showAlerts ? `
        <section class="space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E1E24] pb-1">
            <span class="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#ff8a8e]">3. Active Alerts &amp; Upcoming Catalysts</span>
            <span class="font-mono text-[9px] text-[#8E8E98]">Filtered to ${esc(cp.country)}</span>
          </div>

          ${intel.dipAlerts.length ? `
            <div class="space-y-1.5">
              <div class="font-mono text-[9px] uppercase text-[#ff8a8e]">Diplomatic &amp; Security Alerts (${intel.dipAlerts.length})</div>
              ${intel.dipAlerts.map(a => {
                const eg = normalizeEvidenceGrade(a.evidenceGrade);
                const u = safeUrl(a.sourceUrl);
                return `
                  <div class="border border-[#9E3A41]/60 bg-[#180C0E] p-2 space-y-1">
                    <div class="flex flex-wrap items-center justify-between gap-1 font-mono text-[8.5px]">
                      <span class="font-semibold text-[#ff8a8e]">${esc(a.mission)}</span>
                      <div class="flex items-center gap-1">
                        <span style="color:${eg.color}">${esc(eg.short)}</span>
                        ${freshnessBadgeHtml(a.updatedUtc || a.dtg, { compact: true })}
                      </div>
                    </div>
                    <div class="text-[11px] font-semibold text-[#FFFFFF]">${esc(a.headline)}</div>
                    <div class="text-[10px] text-[#C7C7CF]">${esc(a.summary)}</div>
                    ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" class="font-mono text-[9px] text-[#8BB4D9] underline">${esc(a.sourceLabel || 'Official Alert')} ↗</a>` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          ` : ''}

          ${intel.restrs.length ? `
            <div class="space-y-1.5">
              <div class="font-mono text-[9px] uppercase text-[#E09F3E]">Active Airspace / Maritime Restrictions (${intel.restrs.length})</div>
              ${intel.restrs.map(r => `
                <div class="border border-[#9E7A38]/55 bg-[#191308] p-2 text-[10.5px]">
                  <div class="font-mono text-[9px] text-[#f5c542] font-semibold">${esc(r.code || r.domain)} · ${esc(r.windowLabel || '')}</div>
                  <div class="text-[#E8E8EC] font-medium">${esc(r.title)}</div>
                  <div class="text-[#A0A0AC] text-[10px]">${esc(r.altitudeOrScope || '')}</div>
                </div>
              `).join('')}
            </div>
          ` : ''}

          <div class="space-y-1.5">
            <div class="font-mono text-[9px] uppercase text-[#00d4ff]">Upcoming &amp; Dated Catalysts (${intel.cats.length})</div>
            ${intel.cats.length ? intel.cats.map(c => {
              const dt = parseDtgUtc(c.dtg) || parseGtraxDate(c.date);
              const cd = dt ? formatCountdown(dt) : null;
              const u = safeUrl(c.sourceUrl);
              const assets = extractCorrelatedAssets(`${c.affected || ''} ${c.event || ''}`);
              return `
                <div class="border border-[#1E1E24] bg-[#0D0D10] p-2 space-y-1">
                  <div class="flex items-center justify-between gap-2 font-mono text-[9px]">
                    <span class="text-[#00d4ff] font-semibold">${esc(c.dtg || c.date || 'TBD')}</span>
                    ${cd ? `<span class="${esc(cd.tone || 'text-[#f5c542]')}">${esc(cd.label)}</span>` : ''}
                  </div>
                  <div class="text-[11px] text-[#E8E8EC] leading-snug">${esc(c.event)}</div>
                  ${assets.length ? `<div class="flex flex-wrap items-center gap-1 pt-0.5"><span class="font-mono text-[8px] text-[#E6C987]">CORRELATION ≠ CAUSATION:</span>${assets.map(a => `<span class="px-1 border border-[#2A2A32] bg-[#08080A] font-mono text-[8.5px] text-[#C7C7CF]">${esc(a)}</span>`).join('')}</div>` : ''}
                  ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" class="font-mono text-[9px] text-[#8BB4D9] underline">${esc(c.sourceText || 'Primary Source')} ↗</a>` : ''}
                </div>
              `;
            }).join('') : `<div class="border border-[#1E1E24] bg-[#0D0D10] p-2 font-mono text-[10px] text-[#8E8E98]">No country-specific catalysts matched in current snapshot.</div>`}
          </div>

          <div class="space-y-1.5">
            <div class="font-mono text-[9px] uppercase text-[#E09F3E]">Weekday Monitor Feed Alerts (${intel.mf.length})</div>
            ${intel.mf.length ? intel.mf.map(m => {
              const eg = normalizeEvidenceGrade(`${m.takeaway || ''} ${m.signalType || ''}`);
              const urlMatch = String(m.source || '').match(/https?:\/\/[^\s)>,]+/);
              const u = safeUrl(urlMatch ? urlMatch[0] : '');
              return `
                <div class="border border-[#1E1E24] bg-[#0D0D10] p-2 space-y-1">
                  <div class="flex flex-wrap items-center justify-between gap-1 font-mono text-[8.5px]">
                    <span class="text-[#9EB8D4]">${esc(m.rowRef)} · ${esc(m.dtg || m.date || '—')}</span>
                    <div class="flex items-center gap-1">
                      <span style="color:${eg.color}">${esc(eg.short)}</span>
                      ${freshnessBadgeHtml(m.dtg || m.date, { compact: true })}
                    </div>
                  </div>
                  <div class="text-[11px] font-medium text-[#FFFFFF] leading-snug">${esc(m.headline)}</div>
                  ${m.takeaway ? `<div class="text-[10px] text-[#A0A0AC] leading-snug">${esc(String(m.takeaway).slice(0, 220))}</div>` : ''}
                  ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" class="font-mono text-[9px] text-[#8BB4D9] underline">Primary Source ↗</a>` : ''}
                </div>
              `;
            }).join('') : `<div class="border border-[#1E1E24] bg-[#0D0D10] p-2 font-mono text-[10px] text-[#8E8E98]">No recent Monitor Feed alerts matched for ${esc(cp.country)}.</div>`}
          </div>

          ${intel.scNodes.length ? `
            <div class="space-y-1.5">
              <div class="font-mono text-[9px] uppercase text-[#B280D9]">Linked Critical-Mineral / Supply-Chain Nodes (${intel.scNodes.length})</div>
              <div class="space-y-1">
                ${intel.scNodes.map(sc => `
                  <div class="border border-[#1E1E24] bg-[#0D0D10] p-2 text-[10.5px]">
                    <div class="flex items-center justify-between font-mono text-[9px]">
                      <span class="text-[#B280D9] font-semibold">${esc(sc.id)} · ${esc(sc.category)}</span>
                      <span class="${Number(sc.vulnerability) >= 5 ? 'text-[#ff8a8e]' : 'text-[#f5c542]'}">VULN ${esc(sc.vulnerability)}/5</span>
                    </div>
                    <div class="text-[#E8E8EC] font-medium">${esc(sc.component)}</div>
                    <div class="text-[9.5px] text-[#8E8E98]">${esc(sc.concentration || '')}</div>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </section>
      ` : ''}
    </div>
  `;

  drawer.querySelector('#tm-drawer-close')?.addEventListener('click', closeCountryDossierDrawer);
  drawer.querySelector('#tm-drawer-pan')?.addEventListener('click', () => {
    const lat = Number(cp.lat);
    const lon = Number(cp.lon);
    if (tmState.map && Number.isFinite(lat) && Number.isFinite(lon)) {
      tmState.suppressMoveSyncUntil = Date.now() + 900;
      tmState.viewportLabel = cp.country;
      tmState.map.setView([lat, lon], Math.max(tmState.map.getZoom(), 5), { animate: true });
    }
  });
  drawer.querySelectorAll('[data-drawer-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      openCountryDossierDrawer(cp.id, btn.dataset.drawerTab);
    });
  });

  backdrop.classList.remove('hidden');
  drawer.classList.remove('hidden');
}
window.__gtraxOpenCountryDossier = openCountryDossierDrawer;

// ============================================================================
// VIEWPORT SYNC & LIVE ADS-B / AIS LAYERS (EXISTING PRESERVED)
// ============================================================================

function computeViewportSyncParams(map) {
  if (!map) return null;
  const center = map.getCenter();
  const bounds = map.getBounds();
  if (!center || !bounds) return null;
  const ne = bounds.getNorthEast();
  const meters = map.distance(center, ne);
  const rawNm = Number.isFinite(meters) ? meters / 1852 : 35;
  const distNm = Math.min(250, Math.max(10, Math.round(rawNm / 5) * 5));
  return { lat: center.lat, lon: center.lng, distNm };
}

function scheduleViewportAirSync({ label = '', force = false, delayMs = 600 } = {}) {
  if (!tmState.map || !tmState.layers.air) return;
  if (!force && !getFollowMapView()) return;
  if (!force && Date.now() < tmState.suppressMoveSyncUntil) return;
  if (tmState.moveDebounceId) clearTimeout(tmState.moveDebounceId);
  const run = () => {
    tmState.moveDebounceId = null;
    if (!tmState.map || !tmState.layers.air) return;
    const p = computeViewportSyncParams(tmState.map);
    if (!p) return;
    if (label) tmState.viewportLabel = label;
    syncAirspaceToViewport(p.lat, p.lon, p.distNm, {
      label: label || tmState.viewportLabel || 'Observed Map Area',
      force,
    });
  };
  if (delayMs <= 0) run();
  else tmState.moveDebounceId = setTimeout(run, delayMs);
}

function updateAirHudOverlay() {
  const snap = getAirspaceLayerSnapshot();
  const countEl = document.getElementById('tm-air-count');
  if (countEl) countEl.textContent = String(snap.filtered.length);

  const followBtn = document.getElementById('tm-follow-btn');
  if (followBtn) {
    followBtn.textContent = snap.followMapView ? 'FOLLOW VIEW: ON' : 'FOLLOW VIEW: OFF';
    followBtn.className = `px-2 py-0.5 border text-[9px] font-mono uppercase transition ${snap.followMapView ? 'border-[#54A47D] bg-[#102019] text-[#54A47D]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}`;
  }

  const hud = document.getElementById('tm-air-hud');
  if (!hud) return;
  if (!tmState.layers.air) {
    hud.innerHTML = '';
    return;
  }
  if (snap.loading) {
    hud.innerHTML = `<div class="px-2 py-1 border border-[#5D7F9E]/70 bg-[#08080A]/90 text-[9px] font-mono text-[#A9B4DF]">SYNCING LIVE ADS-B · ${snap.dist} NM…</div>`;
  } else if (snap.errorKind === 'cors_needs_proxy') {
    hud.innerHTML = `<button type="button" id="tm-hud-connect-btn" class="px-2 py-1 border border-[#5D7F9E] bg-[#0D131B]/95 text-[9px] font-mono text-[#E8E8EC] hover:border-[#54A47D] cursor-pointer">ADS-B PROXY REQUIRED · <span class="text-[#54A47D] underline">Connect →</span></button>`;
    document.getElementById('tm-hud-connect-btn')?.addEventListener('click', () => {
      const inp = document.getElementById('am-proxy-input');
      if (inp) { inp.focus(); inp.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      else document.getElementById('btn-sync-settings')?.click();
    });
  } else if (snap.error) {
    hud.innerHTML = `<button type="button" id="tm-hud-retry-btn" class="px-2 py-1 border border-[#9E7A38] bg-[#221B10]/95 text-[9px] font-mono text-[#E6C987] hover:text-[#FFFFFF] cursor-pointer">ADS-B FEED ISSUE · Retry ↻</button>`;
    document.getElementById('tm-hud-retry-btn')?.addEventListener('click', () => fetchAirspaceData());
  } else if (snap.lastFetchUtc) {
    hud.innerHTML = `<div class="px-2 py-1 border border-[#2F7D57]/80 bg-[#08080A]/90 text-[9px] font-mono text-[#E8E8EC] flex items-center gap-1.5"><span class="inline-block w-1.5 h-1.5 rounded-full bg-[#54A47D]"></span><span>LIVE ADS-B · <strong class="text-[#54A47D]">${snap.filtered.length}</strong> AC · ${snap.dist} NM · ${esc(snap.lastFetchUtc)}</span></div>`;
  } else {
    hud.innerHTML = `<div class="px-2 py-1 border border-[#2A2A32] bg-[#08080A]/90 text-[9px] font-mono text-[#8E8E98]">ADS-B READY · ${snap.dist} NM</div>`;
  }
}

function aircraftColor(ac) {
  if (ac.isSquawkAlert) return '#E37A80';
  if (ac.isMil) return '#A9B4DF';
  if (ac.isSlow) return '#C2994A';
  if (ac.isLow) return '#54A47D';
  return '#8E8E98';
}

function planeSizeForZoom(z) {
  if (z <= 7) return 10;
  if (z <= 10) return 14;
  return 18;
}

function buildPlaneIcon(ac, zoom) {
  const col = aircraftColor(ac);
  const rot = Number.isFinite(ac.track) ? ac.track : 0;
  const sz = planeSizeForZoom(zoom);
  const box = sz + 4;
  const half = Math.round(box / 2);
  const showLabel = zoom >= 11;
  const labelHtml = showLabel
    ? `<div style="position:absolute;left:${sz + 2}px;top:-4px;white-space:nowrap;background:rgba(8,8,10,0.88);border:1px solid ${col};color:#E8E8EC;font:10px/1.2 'JetBrains Mono',monospace;padding:1px 4px;pointer-events:none;">${esc(ac.callsign)} · ${esc(ac.altLabel)}</div>`
    : '';
  return window.L.divIcon({
    className: 'gtrax-tm-plane-icon',
    html: `<div style="position:relative;width:${box}px;height:${box}px;display:flex;align-items:center;justify-content:center;">
      <svg width="${sz}" height="${sz}" viewBox="0 0 24 24" style="transform:rotate(${rot}deg);filter:drop-shadow(0 0 2px #000);">
        <path d="M12 2L14.5 9.5L21 13V15L14.2 13L13.5 18.5L16 20.5V22L12 21L8 22V20.5L10.5 18.5L9.8 13L3 15V13L9.5 9.5L12 2Z" fill="${col}" stroke="#050507" stroke-width="1"/>
      </svg>${labelHtml}
    </div>`,
    iconSize: [box, box],
    iconAnchor: [half, half],
    popupAnchor: [0, -half],
  });
}

function buildAircraftPopupHtml(ac) {
  const enr = getAircraftEnrichment(ac.hex);
  const owner = ac.ownOp || enr?.owner || (enr?.loading ? 'Looking up…' : '—');
  const desc = ac.desc || enr?.typeDesc || ac.type || '—';
  const route = enr?.route || (enr?.loading ? 'Looking up…' : 'Unfiled / Local');
  const faaUrl = faaRegistryUrl(ac.reg);
  const faUrl = ac.callsign && ac.callsign !== ac.hex ? `https://www.flightaware.com/live/flight/${encodeURIComponent(ac.callsign)}` : '';
  const adsbxUrl = ac.hex ? `https://globe.adsbexchange.com/?icao=${encodeURIComponent(ac.hex.toLowerCase())}` : '';
  return `
    <div style="font-family:'JetBrains Mono',monospace;font-size:10px;color:#E8E8EC;min-width:230px;line-height:1.45;">
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #2A2A32;padding-bottom:3px;margin-bottom:4px;">
        <strong style="font-size:12px;color:${aircraftColor(ac)};">${esc(ac.callsign)}</strong>
        <span style="color:#8E8E98;">${esc(ac.reg)} · ${esc(ac.hex)}</span>
      </div>
      ${ac.isSquawkAlert ? `<div style="margin-bottom:4px;padding:1px 4px;border:1px solid #9E3A41;background:#1A0D10;color:#E37A80;font-weight:700;">SQK ${esc(ac.squawk)} ALERT</div>` : ''}
      <div><span style="color:#5E5E68;">Owner/Op:</span> <span>${esc(owner)}</span></div>
      <div><span style="color:#5E5E68;">Type:</span> <span>${esc(desc)}</span></div>
      <div><span style="color:#5E5E68;">Route:</span> <span style="color:#A9B4DF;">${esc(route)}</span></div>
      <div><span style="color:#5E5E68;">Alt/Spd/Hdg:</span> <span>${esc(ac.altLabel)} ft · ${ac.gsKt ?? '—'} kt · ${ac.track !== null ? ac.track + '°' : '—'}</span></div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;padding-top:4px;border-top:1px solid #1E1E24;">
        ${faaUrl ? `<a href="${esc(faaUrl)}" target="_blank" rel="noopener noreferrer" style="color:#54A47D;text-decoration:underline;">FAA Registry ↗</a>` : ''}
        ${faUrl ? `<a href="${esc(faUrl)}" target="_blank" rel="noopener noreferrer" style="color:#5D7F9E;text-decoration:underline;">FlightAware ↗</a>` : ''}
        ${adsbxUrl ? `<a href="${esc(adsbxUrl)}" target="_blank" rel="noopener noreferrer" style="color:#C2994A;text-decoration:underline;">ADSBx ↗</a>` : ''}
      </div>
    </div>
  `;
}

function getGroundAdvisoryLinks(isDc) {
  const links = [
    { label: 'CHP Traffic ↗', url: 'https://cad.chp.ca.gov/' },
    { label: 'Caltrans QuickMap ↗', url: 'https://quickmap.dot.ca.gov/' },
  ];
  if (isDc) {
    links.push({ label: 'VDOT 511 ↗', url: 'https://511virginia.org/' });
  }
  links.push(
    { label: 'NotifyLA / Nixle ↗', url: 'https://www.nixle.com/' },
    { label: 'FAA TFRs ↗', url: 'https://tfr.faa.gov/' },
    { label: 'FAA NAS Status ↗', url: 'https://nasstatus.faa.gov/' },
  );
  return links;
}

function scheduleViewportMaritimeSync({ label = '', force = false, delayMs = 700 } = {}) {
  if (!tmState.map || !tmState.layers.maritime) return;
  if (!force && !getFollowMapView()) return;
  if (!force && Date.now() < tmState.suppressMoveSyncUntil) return;
  if (tmState.maritimeMoveDebounceId) clearTimeout(tmState.maritimeMoveDebounceId);
  const run = () => {
    tmState.maritimeMoveDebounceId = null;
    if (!tmState.map || !tmState.layers.maritime) return;
    syncMaritimeToViewport(tmState.map.getBounds(), {
      label: label || tmState.viewportLabel || 'Observed Map Area',
      force,
    });
  };
  if (delayMs <= 0) run();
  else tmState.maritimeMoveDebounceId = setTimeout(run, delayMs);
}

function updateMaritimeHudOverlay() {
  const snap = getMaritimeLayerSnapshot();
  const countEl = document.getElementById('tm-ais-count');
  if (countEl) countEl.textContent = String(snap.filtered.length);

  const hud = document.getElementById('tm-ais-hud');
  if (!hud) return;
  if (!tmState.layers.maritime) {
    hud.innerHTML = '';
    return;
  }
  if (snap.loading) {
    hud.innerHTML = `<div class="px-2 py-1 border border-[#4aa3ff]/70 bg-[#08080A]/90 text-[9px] font-mono text-[#A9D0FF]">SYNCING LIVE AIS…</div>`;
  } else if (snap.errorKind === 'cors_needs_proxy') {
    hud.innerHTML = `<div class="px-2 py-1 border border-[#C2994A] bg-[#1B1508]/95 text-[9px] font-mono text-[#E6C987]">AIS PROXY NEEDED · <span class="underline cursor-pointer" id="tm-ais-hud-focus">See below</span></div>`;
    document.getElementById('tm-ais-hud-focus')?.addEventListener('click', () => {
      document.getElementById('mm-proxy-input')?.focus();
    });
  } else if (snap.errorKind === 'rate_limited') {
    hud.innerHTML = `<div class="px-2 py-1 border border-[#9E7A38] bg-[#221B10]/95 text-[9px] font-mono text-[#E6C987]">AIS 429 COOLDOWN (~${snap.retryAfterSec}s)</div>`;
  } else if (snap.error) {
    hud.innerHTML = `<button type="button" id="tm-ais-hud-retry" class="px-2 py-1 border border-[#9E7A38] bg-[#221B10]/95 text-[9px] font-mono text-[#E6C987] cursor-pointer">AIS FEED ISSUE · Retry ↻</button>`;
    document.getElementById('tm-ais-hud-retry')?.addEventListener('click', () => fetchMaritimeData({ force: true }));
  } else if (snap.lastFetchUtc) {
    hud.innerHTML = `<div class="px-2 py-1 border border-[#4aa3ff]/80 bg-[#08080A]/90 text-[9px] font-mono text-[#E8E8EC] flex items-center gap-1.5"><span class="inline-block w-1.5 h-1.5 rounded-full bg-[#4aa3ff]"></span><span>AIS-REPORTED · <strong class="text-[#4aa3ff]">${snap.filtered.length}</strong> VSL · ${esc(snap.lastFetchUtc)}</span></div>`;
  } else {
    hud.innerHTML = `<div class="px-2 py-1 border border-[#2A2A32] bg-[#08080A]/90 text-[9px] font-mono text-[#8E8E98]">AIS READY · ABSENCE ≠ CLEAR</div>`;
  }
}

function vesselColor(v) {
  return VESSEL_CLASSES[v.vesselClass]?.color || '#f5c542';
}

function buildVesselIcon(v, zoom) {
  const col = vesselColor(v);
  const sz = zoom <= 7 ? 10 : zoom <= 10 ? 14 : 18;
  const box = sz + 6;
  const half = Math.round(box / 2);
  const hasRot = Number.isFinite(v.rotCourse);
  const rotStyle = hasRot ? `transform:rotate(${v.rotCourse}deg);` : '';
  let shapeSvg = '';
  if (v.vesselClass === 'mil_gov') {
    shapeSvg = `<rect x="3" y="5" width="18" height="14" rx="2" fill="${col}" fill-opacity="0.30" stroke="${col}" stroke-width="2"/><polygon points="12,1 15,5 9,5" fill="${col}"/>`;
  } else if (v.vesselClass === 'commercial') {
    shapeSvg = `<rect x="4" y="4" width="16" height="16" fill="${col}" fill-opacity="0.28" stroke="${col}" stroke-width="1.9"/><polygon points="12,1 14.5,4 9.5,4" fill="${col}"/>`;
  } else if (v.vesselClass === 'private') {
    shapeSvg = `<polygon points="12,3 21,12 12,21 3,12" fill="${col}" fill-opacity="0.28" stroke="${col}" stroke-width="1.8"/><circle cx="12" cy="12" r="2" fill="${col}"/>`;
  } else {
    shapeSvg = `<circle cx="12" cy="12" r="8" fill="${col}" fill-opacity="0.20" stroke="${col}" stroke-width="1.8" stroke-dasharray="3 2"/><circle cx="12" cy="12" r="2" fill="${col}"/>`;
  }
  const showLabel = zoom >= 11;
  const labelHtml = showLabel
    ? `<div style="position:absolute;left:${sz + 4}px;top:-4px;white-space:nowrap;background:rgba(8,8,10,0.88);border:1px solid ${col};color:#E8E8EC;font:9px/1.2 'JetBrains Mono',monospace;padding:1px 4px;pointer-events:none;">${esc(v.name)}</div>`
    : '';
  return window.L.divIcon({
    className: 'gtrax-tm-plane-icon',
    html: `<div style="position:relative;width:${box}px;height:${box}px;display:flex;align-items:center;justify-content:center;">
      <svg width="${sz}" height="${sz}" viewBox="0 0 24 24" style="${rotStyle}filter:drop-shadow(0 0 2px #000);">${shapeSvg}</svg>${labelHtml}
    </div>`,
    iconSize: [box, box],
    iconAnchor: [half, half],
    popupAnchor: [0, -half],
  });
}

function buildVesselPopupHtml(v) {
  const col = vesselColor(v);
  const clsLabel = VESSEL_CLASSES[v.vesselClass]?.label || 'Unknown';
  const mtUrl = v.mmsi ? `https://www.marinetraffic.com/en/ais/details/ships/mmsi:${encodeURIComponent(v.mmsi)}` : '';
  const vfUrl = v.mmsi ? `https://www.vesselfinder.com/vessels/details/${encodeURIComponent(v.mmsi)}` : '';
  const courseStr = v.heading !== null ? `${v.heading}° (HDG)` : (v.cog !== null ? `${v.cog.toFixed(0)}° (COG)` : '—');
  return `
    <div style="font-family:'JetBrains Mono',monospace;font-size:10px;color:#E8E8EC;min-width:235px;line-height:1.45;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;border-bottom:1px solid #2A2A32;padding-bottom:3px;margin-bottom:4px;">
        <strong style="font-size:11px;color:${col};">${esc(v.name)}</strong>
        <span style="display:flex;gap:3px;align-items:center;">
          <span style="color:#C2994A;border:1px solid rgba(194,153,74,0.5);padding:0 3px;font-size:8px;">${esc(v.echelonBadge || 'OPS')}</span>
          <span style="color:${col};border:1px solid ${col};padding:0 3px;font-size:8px;">${esc(clsLabel)}</span>
        </span>
      </div>
      <div><span style="color:#5E5E68;">MMSI / IMO:</span> <span>${esc(v.mmsi || '—')}${v.imo ? ` / ${esc(v.imo)}` : ''}</span></div>
      <div><span style="color:#5E5E68;">Callsign / Flag:</span> <span>${esc(v.callsign || '—')}${v.flag ? ` · ${esc(v.flag)}` : ''}</span></div>
      <div><span style="color:#5E5E68;">Type:</span> <span>${esc(v.typeLabel)}${v.typeCode ? ` (AIS ${v.typeCode})` : ''}${v.heuristic ? ' *' : ''}</span></div>
      <div><span style="color:#5E5E68;">Spd / Crs:</span> <span>${v.sog !== null ? `${v.sog.toFixed(1)} kt` : '—'} · ${esc(courseStr)}</span></div>
      <div><span style="color:#5E5E68;">Dest / ETA:</span> <span style="color:#A9B4DF;">${esc(v.destination || '—')}${v.eta ? ` (${esc(v.eta)})` : ''}</span></div>
      <div><span style="color:#5E5E68;">Seen:</span> <span>${esc(formatSeenAge(v.seen))}${v.seen ? ` · ${esc(v.seen.replace('T', ' ').slice(0, 19))}` : ''}</span></div>
      <div style="margin-top:5px;padding-top:4px;border-top:1px solid #1E1E24;display:flex;justify-content:space-between;align-items:center;gap:6px;">
        <span style="color:#E6C987;font-size:8px;">AIS-REPORTED ONLY</span>
        <span style="display:flex;gap:6px;">
          ${mtUrl ? `<a href="${esc(mtUrl)}" target="_blank" rel="noopener noreferrer" style="color:#5D7F9E;text-decoration:underline;">MT ↗</a>` : ''}
          ${vfUrl ? `<a href="${esc(vfUrl)}" target="_blank" rel="noopener noreferrer" style="color:#4aa3ff;text-decoration:underline;">VF ↗</a>` : ''}
        </span>
      </div>
    </div>
  `;
}

function renderMaritimeLayer() {
  updateMaritimeHudOverlay();
  if (!tmState.map || !tmState.maritimeGroup) return;
  tmState.maritimeGroup.clearLayers();
  tmState.maritimeMarkers.clear();
  if (!tmState.layers.maritime) return;

  const snap = getMaritimeLayerSnapshot();
  const curZoom = tmState.map.getZoom();
  snap.filtered.forEach(v => {
    if (!Number.isFinite(v.lat) || !Number.isFinite(v.lon)) return;
    const marker = window.L.marker([v.lat, v.lon], {
      icon: buildVesselIcon(v, curZoom),
      zIndexOffset: v.vesselClass === 'mil_gov' ? 500 : (v.vesselClass === 'commercial' ? 150 : 80),
    });
    marker.bindPopup(() => buildVesselPopupHtml(v), { className: 'gtrax-tm-popup', maxWidth: getResponsivePopupWidth(300) });
    marker.addTo(tmState.maritimeGroup);
    if (v.mmsi) tmState.maritimeMarkers.set(v.mmsi, marker);
  });
}

function mountMaritimeMonitorPanel() {
  if (!tmState.layers.maritime) return;
  renderMaritimeMonitor({
    hostId: 'maritime-monitor-root',
    onSelectPreset: preset => {
      if (tmState.map && preset) {
        tmState.suppressMoveSyncUntil = Date.now() + 900;
        tmState.viewportLabel = preset.label;
        tmState.map.setView([preset.lat, preset.lon], preset.zoom || 8, { animate: true });
      }
    },
    onUseCurrentView: () => {
      if (tmState.map) {
        syncMaritimeToViewport(tmState.map.getBounds(), { label: 'Observed Map Area', force: true });
      } else {
        fetchMaritimeData({ force: true });
      }
    },
  });
}

function renderAirLayer() {
  updateAirHudOverlay();
  if (!tmState.map || !tmState.airGroup) return;
  tmState.airGroup.clearLayers();
  tmState.airMarkers.clear();
  if (!tmState.layers.air) return;

  const snap = getAirspaceLayerSnapshot();
  const curZoom = tmState.map.getZoom();

  if (Number.isFinite(snap.lat) && Number.isFinite(snap.lon)) {
    window.L.circle([snap.lat, snap.lon], {
      radius: (Number(snap.dist) || 35) * 1852,
      color: '#54A47D',
      weight: 1,
      opacity: 0.38,
      fillColor: '#54A47D',
      fillOpacity: 0.03,
      dashArray: '4 4',
      interactive: false,
    }).addTo(tmState.airGroup);
  }

  snap.filtered.forEach(ac => {
    if (!Number.isFinite(ac.lat) || !Number.isFinite(ac.lon)) return;
    const marker = window.L.marker([ac.lat, ac.lon], {
      icon: buildPlaneIcon(ac, curZoom),
      zIndexOffset: ac.isSquawkAlert ? 1000 : (ac.isMil ? 600 : 100),
    });
    marker.bindPopup(() => buildAircraftPopupHtml(ac), { className: 'gtrax-tm-popup', maxWidth: getResponsivePopupWidth(300) });
    marker.on('popupopen', async () => {
      await enrichAircraftDetails(ac.hex);
      if (marker.isPopupOpen()) {
        marker.setPopupContent(buildAircraftPopupHtml(ac));
      }
    });
    marker.addTo(tmState.airGroup);
    if (ac.hex) tmState.airMarkers.set(ac.hex, marker);
  });
}

export function focusAircraftOnTacticalMap(hex) {
  if (!tmState.map || !hex) return false;
  const key = String(hex).toUpperCase();
  const marker = tmState.airMarkers.get(key);
  if (!marker) return false;
  const ll = marker.getLatLng();
  tmState.suppressMoveSyncUntil = Date.now() + 900;
  tmState.map.setView(ll, Math.max(tmState.map.getZoom(), 11), { animate: true });
  setTimeout(() => { try { marker.openPopup(); } catch (_) {} }, 250);
  return true;
}

// ============================================================================
// COP LAYERS: COUNTRIES, EVENTS, CHOKEPOINTS, DIPLOMATIC, GNSS, SUPPLY CHAIN
// ============================================================================

function renderCountriesLayer() {
  if (!tmState.map || !tmState.countriesGroup) return;
  tmState.countriesGroup.clearLayers();
  const cps = Array.isArray(state.data?.countryProfiles) ? state.data.countryProfiles : [];
  const countEl = document.getElementById('tm-countries-count');
  if (countEl) countEl.textContent = String(cps.length);
  if (!tmState.layers.countries) return;

  const zoom = tmState.map.getZoom();
  const showCodePill = zoom >= 3;

  cps.forEach(cp => {
    const lat = Number(cp.lat);
    const lon = Number(cp.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
    const iso = cp.isoCode || cp.id;
    const icon = window.L.divIcon({
      className: 'gtrax-tm-plane-icon',
      html: `<div style="display:inline-flex;align-items:center;gap:3px;padding:1px 4px;border:1px solid rgba(93,127,158,0.8);background:rgba(8,12,18,0.88);color:#9EB8D4;font-family:'JetBrains Mono',monospace;font-size:${showCodePill ? '8.5px' : '7.5px'};white-space:nowrap;cursor:pointer;" title="${esc(cp.country)} — Click for Country Dossier">
        <span style="width:5px;height:5px;background:#00d4ff;display:inline-block;"></span>
        <span>${esc(iso)}</span>
      </div>`,
      iconSize: [0, 0],
      iconAnchor: [14, 8],
    });
    const m = window.L.marker([lat, lon], { icon, zIndexOffset: 220 });
    m.bindTooltip(`${cp.country} (${cp.id}) — Click to open Country Profile Baseline & Power Players Dossier`, { direction: 'top', offset: [0, -8] });
    m.on('click', () => {
      openCountryDossierDrawer(cp.id, 'all');
    });
    m.addTo(tmState.countriesGroup);
  });
}

function renderGroundLayer() {
  if (!tmState.map || !tmState.groundGroup) return;
  tmState.groundGroup.clearLayers();
  const events = parseEventSymbols(state.data || {});
  const anchorMs = getSnapshotAnchorMs();
  const filtered = events.filter(ev => passesTimeWindow(ev.ts || ev.dtg, anchorMs));
  const countEl = document.getElementById('tm-events-count');
  if (countEl) countEl.textContent = String(filtered.length);
  if (!tmState.layers.ground) return;

  filtered.forEach(ev => {
    if (!Number.isFinite(ev.lat) || !Number.isFinite(ev.lon)) return;
    const domMeta = EVENT_DOMAIN_META[ev.domain] || { color: '#E09F3E', short: 'EVT' };
    const col = domMeta.color || '#E09F3E';
    const assets = extractCorrelatedAssets(`${ev.headline || ''} ${ev.takeaway || ''} ${ev.keyFigures || ''} ${ev.location || ''}`);
    const catalyst = findLinkedCatalyst([ev.location, ev.entity, ev.headline, ...assets]);
    const popupHtml = buildEvidenceCardHtml({
      categoryLabel: `${ev.domain || 'EVENT'} · ${ev.rowRef || ev.id}`,
      accentColor: col,
      title: ev.headline || ev.id,
      evidenceGrade: ev.evidenceGrade,
      dtg: ev.dtg,
      timestamp: ev.ts,
      summary: ev.takeaway,
      metaRows: [
        ['Location', ev.location || '—'],
        ...(ev.entity ? [['Entity', ev.entity]] : []),
        ...(ev.keyFigures ? [['Key Figures', String(ev.keyFigures).slice(0, 110)]] : []),
      ],
      sources: ev.url ? [{ label: ev.sourceLabel || 'Primary Source', url: ev.url }] : [],
      correlatedAssets: assets,
      catalyst,
      cpId: ev.cpId || '',
      footerNote: `${ev.sourceType || 'Monitor Feed'} · UNCLASSIFIED // OSINT`,
    });

    const m = window.L.circleMarker([ev.lat, ev.lon], {
      radius: 5.5,
      color: col,
      weight: 1.6,
      fillColor: col,
      fillOpacity: 0.35,
    });
    m.bindTooltip(`${ev.rowRef || ev.id}: ${(ev.headline || '').slice(0, 64)}`, { sticky: true });
    m.bindPopup(popupHtml, { className: 'gtrax-tm-popup', maxWidth: getResponsivePopupWidth(330) });
    m.addTo(tmState.groundGroup);
  });
}

function buildChokepointIcon(chk) {
  const col = chk.status === 'Compromised' ? '#ff5a5f' : chk.status === 'Elevated Risk' ? '#E09F3E' : '#43d98a';
  return window.L.divIcon({
    className: 'gtrax-tm-plane-icon',
    html: `<div style="display:flex;align-items:center;gap:4px;white-space:nowrap;">
      <svg width="18" height="18" viewBox="0 0 24 24" style="filter:drop-shadow(0 0 2px #000);flex-shrink:0;">
        <polygon points="12,2 22,12 12,22 2,12" fill="${col}" fill-opacity="0.28" stroke="${col}" stroke-width="2" stroke-dasharray="3 1.5"/>
        <circle cx="12" cy="12" r="2.3" fill="${col}"/>
      </svg>
      <span style="background:rgba(8,8,10,0.92);border:1px solid ${col};color:${col};font-family:'JetBrains Mono',monospace;font-size:8.5px;padding:1px 4px;font-weight:700;">${esc(chk.name.split('/')[0].trim())}</span>
    </div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    popupAnchor: [0, -10],
  });
}

function renderChokepointsLayer() {
  if (!tmState.map || !tmState.chokepointsGroup) return;
  tmState.chokepointsGroup.clearLayers();
  const chokepoints = Array.isArray(state.data?.copChokepoints) ? state.data.copChokepoints : [];
  const flows = deriveFlowCompromiseAlerts(state.data || {});
  const anchorMs = getSnapshotAnchorMs();
  const filteredFlows = flows.filter(fl => passesTimeWindow(fl.ts || fl.dtg, anchorMs));
  const countEl = document.getElementById('tm-choke-count');
  if (countEl) countEl.textContent = String(chokepoints.length + filteredFlows.length);
  if (!tmState.layers.chokepoints) return;

  // 1. Named Strategic Chokepoints (Hormuz, Bab el-Mandeb, Panama Canal, Taiwan Strait, Havana/Caribbean, Suez, Malacca)
  chokepoints.forEach(chk => {
    if (!Number.isFinite(chk.lat) || !Number.isFinite(chk.lon)) return;
    const col = chk.status === 'Compromised' ? '#ff5a5f' : chk.status === 'Elevated Risk' ? '#E09F3E' : '#43d98a';
    const catalyst = findLinkedCatalyst([chk.catalystKeyword, chk.name, ...(chk.correlatedAssets || [])]);
    const popupHtml = buildEvidenceCardHtml({
      categoryLabel: `CHOKEPOINT // ${chk.status}`,
      accentColor: col,
      title: chk.name,
      evidenceGrade: chk.evidenceGrade || 'Documented',
      dtg: chk.dtg,
      timestamp: chk.updatedUtc || chk.dtg,
      summary: chk.summary,
      metaRows: [
        ['Global Flow Share', chk.flowShare || '—'],
        ['Severity', chk.severity || 'HIGH'],
      ],
      sources: chk.sources || [],
      correlatedAssets: chk.correlatedAssets || [],
      catalyst,
      cpId: chk.cpId || '',
      footerNote: 'MIL-STD-2525D/E CHOKEPOINT · UNCLASSIFIED',
    });
    const m = window.L.marker([chk.lat, chk.lon], { icon: buildChokepointIcon(chk), zIndexOffset: 420 });
    m.bindPopup(popupHtml, { className: 'gtrax-tm-popup', maxWidth: getResponsivePopupWidth(330) });
    m.addTo(tmState.chokepointsGroup);
  });

  // 2. Dynamic Flow-Compromise Alert Corridors
  filteredFlows.forEach(fl => {
    if (!Array.isArray(fl.from) || fl.from.length !== 2 || !Array.isArray(fl.to) || fl.to.length !== 2) return;
    const fm = FLOW_TYPE_META[fl.flowType] || { color: '#D64550' };
    const col = fl.status === 'Compromised' ? '#D64550' : (fm.color || '#E09F3E');
    const pts = [[fl.from[1], fl.from[0]], [fl.to[1], fl.to[0]]];
    const assets = extractCorrelatedAssets(`${fl.marketCorollary || ''} ${fl.title || ''} ${fl.headline || ''}`);
    const catalyst = findLinkedCatalyst([fl.title, fl.headline, ...assets]);
    const popupHtml = buildEvidenceCardHtml({
      categoryLabel: `FLOW ALERT // ${fl.status}`,
      accentColor: col,
      title: fl.title || fl.headline || fl.id,
      evidenceGrade: fl.evidenceGrade,
      dtg: fl.dtg,
      timestamp: fl.ts,
      summary: fl.headline,
      metaRows: [
        ['Flow Domain', fl.flowType || '—'],
        ['Trigger Row', fl.rowRef || 'Snapshot'],
        ...(fl.marketCorollary ? [['Mechanism', fl.marketCorollary]] : []),
      ],
      sources: fl.url ? [{ label: fl.sourceLabel || 'Primary Source', url: fl.url }] : [],
      correlatedAssets: assets,
      catalyst,
      cpId: fl.cpId || '',
      footerNote: 'FLOW-COMPROMISE CORRIDOR · UNCLASSIFIED',
    });
    const line = window.L.polyline(pts, {
      color: col,
      weight: 2.2,
      opacity: 0.78,
      dashArray: '6 5',
    });
    line.bindTooltip(`FLOW ALERT (${fl.status}): ${fl.title}`, { sticky: true });
    line.bindPopup(popupHtml, { className: 'gtrax-tm-popup', maxWidth: getResponsivePopupWidth(330) });
    line.addTo(tmState.chokepointsGroup);
  });
}

function renderDiplomaticLayer() {
  if (!tmState.map || !tmState.diplomaticGroup) return;
  tmState.diplomaticGroup.clearLayers();

  const staticAlerts = Array.isArray(state.data?.copDiplomaticAlerts) ? state.data.copDiplomaticAlerts : [];
  const seenRefs = new Set(staticAlerts.map(a => a.rowRef).filter(Boolean));

  // Auto-detect any newly synced diplomatic/embassy security alerts from Weekday Monitor Feed
  const dynamicAlerts = [];
  (state.data?.monitorFeed || []).forEach((row, idx) => {
    const rowRef = `R${11 + idx}`;
    if (seenRefs.has(rowRef)) return;
    const hay = `${row.signalType || ''} ${row.headline || ''} ${row.entity || ''}`;
    if (!/(?:u\.s\.|allied|embassy|mission|consulate|travel alert).*(?:security alert|travel alert|threat|evacuat)/i.test(hay)) return;
    const evs = parseEventSymbols({ monitorFeed: [row], cyberIncidents: [] });
    const g = evs[0];
    if (!g || !Number.isFinite(g.lat) || !Number.isFinite(g.lon)) return;
    dynamicAlerts.push({
      id: `DIP-AUTO-${rowRef}`,
      mission: row.entity || row.region || 'Diplomatic Mission Alert',
      country: row.region || g.location,
      cpId: g.cpId || '',
      lat: g.lat,
      lon: g.lon,
      alertType: row.signalType || 'Diplomatic Security Alert',
      severity: 'HIGH',
      status: 'ACTIVE',
      dtg: row.dtg || row.date || '—',
      updatedUtc: row.date || row.dtg,
      evidenceGrade: g.evidenceGrade,
      rowRef,
      headline: row.headline,
      summary: g.takeaway,
      sourceLabel: g.sourceLabel,
      sourceUrl: g.url,
      correlatedAssets: extractCorrelatedAssets(`${row.headline || ''} ${row.takeaway || ''}`),
      catalystKeyword: row.region || '',
    });
  });

  const anchorMs = getSnapshotAnchorMs();
  const allAlerts = [...staticAlerts, ...dynamicAlerts].filter(a => passesTimeWindow(a.updatedUtc || a.dtg, anchorMs));
  const countEl = document.getElementById('tm-dip-count');
  if (countEl) countEl.textContent = String(allAlerts.length);
  if (!tmState.layers.diplomatic) return;

  allAlerts.forEach(a => {
    if (!Number.isFinite(a.lat) || !Number.isFinite(a.lon)) return;
    const col = a.severity === 'CRITICAL' ? '#ff5a5f' : '#4aa3ff';
    const icon = window.L.divIcon({
      className: 'gtrax-tm-plane-icon',
      html: `<div style="display:flex;align-items:center;justify-content:center;width:22px;height:22px;">
        <svg width="20" height="20" viewBox="0 0 24 24" style="filter:drop-shadow(0 0 2px #000);">
          <path d="M12 2L20 5.5V11.5C20 16.5 16.6 20.6 12 22C7.4 20.6 4 16.5 4 11.5V5.5L12 2Z" fill="${col}" fill-opacity="0.28" stroke="${col}" stroke-width="2"/>
          <text x="12" y="15" text-anchor="middle" fill="#FFFFFF" font-size="10" font-family="JetBrains Mono,monospace" font-weight="700">!</text>
        </svg>
      </div>`,
      iconSize: [22, 22],
      iconAnchor: [11, 11],
      popupAnchor: [0, -11],
    });
    const catalyst = findLinkedCatalyst([a.catalystKeyword, a.country, a.mission, ...(a.correlatedAssets || [])]);
    const popupHtml = buildEvidenceCardHtml({
      categoryLabel: `DIPLOMATIC // ${a.alertType || 'SECURITY ALERT'}`,
      accentColor: col,
      title: a.headline || a.mission,
      evidenceGrade: a.evidenceGrade || 'Documented',
      dtg: a.dtg,
      timestamp: a.updatedUtc || a.dtg,
      summary: a.summary,
      metaRows: [
        ['Mission', a.mission || '—'],
        ['Status / Ref', `${a.status || 'ACTIVE'} · ${a.rowRef || 'Official'}`],
      ],
      sources: a.sourceUrl ? [{ label: a.sourceLabel || 'Official Mission Advisory', url: a.sourceUrl }] : [],
      correlatedAssets: a.correlatedAssets || [],
      catalyst,
      cpId: a.cpId || '',
      footerNote: 'U.S./ALLIED OFFICIAL SECURITY ALERT · UNCLASSIFIED',
    });
    const m = window.L.marker([a.lat, a.lon], { icon, zIndexOffset: 520 });
    m.bindTooltip(`${a.mission} — ${a.alertType} (${a.dtg})`, { sticky: true });
    m.bindPopup(popupHtml, { className: 'gtrax-tm-popup', maxWidth: getResponsivePopupWidth(330) });
    m.addTo(tmState.diplomaticGroup);
  });
}

async function ensureOsintFeedsLoaded() {
  if (tmState.osintFeeds || tmState.osintFeedsLoading) return;
  tmState.osintFeedsLoading = true;
  try {
    const resp = await fetch('./data/osint_feeds.json?v=3.0b11', { cache: 'no-store' });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    tmState.osintFeeds = await resp.json();
    tmState.osintFeedsError = null;
  } catch (err) {
    tmState.osintFeedsError = String(err?.message || err);
  } finally {
    tmState.osintFeedsLoading = false;
    renderGnssLayer();
  }
}

function renderGnssLayer() {
  if (!tmState.map || !tmState.gnssGroup) return;
  tmState.gnssGroup.clearLayers();

  const feeds = tmState.osintFeeds;
  const gpsItems = Array.isArray(feeds?.items) ? feeds.items.filter(it => it.source === 'gps_quality_daily') : [];
  const gpsHealth = Array.isArray(feeds?.feedHealth) ? feeds.feedHealth.find(h => h.sourceId === 'gps_quality_daily') : null;
  const swpcAlerts = Array.isArray(feeds?.items) ? feeds.items.filter(it => it.source === 'noaa_swpc') : [];

  const countEl = document.getElementById('tm-gnss-count');
  if (countEl) countEl.textContent = String(gpsItems.length);
  updateRefAttributionHud();
  if (!tmState.layers.gnss) return;

  if (!feeds && !tmState.osintFeedsLoading && !tmState.osintFeedsError) {
    ensureOsintFeedsLoaded();
  }

  const swpcSummary = swpcAlerts.length
    ? `${swpcAlerts.length} active NOAA SWPC alert(s) (latest: ${swpcAlerts[0].title})`
    : 'No active NOAA SWPC geomagnetic alerts in sweep';

  GNSS_WATCH_BOXES.forEach(box => {
    const matched = gpsItems.find(it => String(it.theater || '').toLowerCase().includes(box.keyword) || String(it.id || '').includes(box.id));
    const hasFlag = Boolean(matched);
    const col = hasFlag ? (matched.severity === 'PRIORITY' ? '#ff5a5f' : '#f5c542') : '#5D7F9E';

    const circle = window.L.circle([box.lat, box.lon], {
      radius: box.radiusMeters,
      color: col,
      weight: hasFlag ? 1.8 : 1.1,
      opacity: hasFlag ? 0.85 : 0.45,
      fillColor: col,
      fillOpacity: hasFlag ? 0.14 : 0.03,
      dashArray: hasFlag ? '5 3' : '3 6',
    });

    const catalyst = findLinkedCatalyst([box.theater, box.keyword]);
    const assets = extractCorrelatedAssets(box.theater);
    const popupHtml = buildEvidenceCardHtml({
      categoryLabel: hasFlag ? 'GNSS INTERFERENCE / SPOOFING FLAG' : 'GNSS INTEGRITY WATCH-BOX (NOMINAL)',
      accentColor: col,
      title: matched ? matched.title : `adsb.lol GNSS Watch-Box: ${box.theater}`,
      evidenceGrade: hasFlag ? 'Documented' : 'Documented',
      dtg: (matched?.detectedAtUtc || feeds?.generatedAtUtc || getIcodDtg()).replace('T', ' ').slice(0, 19) + 'Z',
      timestamp: matched?.detectedAtUtc || feeds?.generatedAtUtc,
      summary: matched
        ? matched.summary
        : `No elevated ≥2% GNSS degradation cluster or spoofing candidate flagged in latest sweep. ${gpsHealth?.note || '5-rule OS-284 noise filter active (min 10 AC/cell, ≥2 degraded, steep-turn roll >20° / track-rate >1.5°/s dropped).'}`,
      metaRows: [
        ['OS-284 Filter', gpsHealth?.note || 'Min 10 AC / ≥2 degraded per ~28×28 km cell; steep turns dropped'],
        ['SWPC Kp Context', swpcSummary],
        ['Attribution Policy', 'NON-ATTRIBUTIVE — No perpetrator attributed; cross-check Kp & GNSS NOTAMs'],
      ],
      sources: [
        { label: 'adsb.lol (ODbL 1.0)', url: 'https://adsb.lol/' },
        { label: 'NOAA SWPC Alerts', url: 'https://www.swpc.noaa.gov/products/alerts-watches-and-warnings' },
      ],
      correlatedAssets: assets,
      catalyst,
      cpId: box.cpId,
      attribution: ADSBLOL_ATTRIBUTION,
      footerNote: 'OS-284 · Admiralty B/2 · ODbL 1.0',
    });

    circle.bindTooltip(
      hasFlag
        ? `GNSS FLAG (adsb.lol ODbL 1.0): ${matched.title}`
        : `GNSS Watch-Box (${box.theater}): Nominal · adsb.lol ODbL 1.0`,
      { sticky: true }
    );
    circle.bindPopup(popupHtml, { className: 'gtrax-tm-popup', maxWidth: getResponsivePopupWidth(335) });
    circle.addTo(tmState.gnssGroup);
  });
}

function renderSupplyChainLayer() {
  if (!tmState.map || !tmState.supplyChainGroup) return;
  tmState.supplyChainGroup.clearLayers();
  const nodes = Array.isArray(state.data?.supplyChain) ? state.data.supplyChain : [];
  const geoMap = state.data?.copSupplyChainGeo || {};
  const countEl = document.getElementById('tm-sc-count');
  if (countEl) countEl.textContent = String(nodes.length);
  if (!tmState.layers.supplyChain) return;

  nodes.forEach(sc => {
    const g = geoMap[sc.id];
    if (!g || !Number.isFinite(g.lat) || !Number.isFinite(g.lon)) return;
    const vuln = Number(sc.vulnerability) || 3;
    const col = vuln >= 5 ? '#ff5a5f' : vuln >= 4 ? '#C2994A' : '#B280D9';
    const icon = window.L.divIcon({
      className: 'gtrax-tm-plane-icon',
      html: `<div style="display:flex;align-items:center;justify-content:center;width:16px;height:16px;">
        <svg width="15" height="15" viewBox="0 0 24 24" style="filter:drop-shadow(0 0 2px #000);">
          <polygon points="12,2 21,7 21,17 12,22 3,17 3,7" fill="${col}" fill-opacity="0.30" stroke="${col}" stroke-width="2"/>
          <circle cx="12" cy="12" r="2.2" fill="${col}"/>
        </svg>
      </div>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8],
      popupAnchor: [0, -8],
    });
    const assets = extractCorrelatedAssets(`${sc.tickers || ''} ${sc.component || ''}`, String(sc.tickers || '').split(/[,\s]+/).filter(Boolean));
    const catalyst = findLinkedCatalyst([g.catalystKeyword, sc.component, sc.category, ...assets]);
    const popupHtml = buildEvidenceCardHtml({
      categoryLabel: `${sc.id} // ${sc.category || 'SUPPLY CHAIN'}`,
      accentColor: col,
      title: sc.component || sc.id,
      evidenceGrade: 'Documented',
      dtg: getIcodDtg(),
      timestamp: state.data?.meta?.snapshotTimestamp,
      summary: `Primary Node: ${g.primaryNode}. ${sc.concentration || ''}`,
      metaRows: [
        ['Vulnerability', `${vuln}/5 · Lead Time: ${sc.leadTimeMo || '—'} mo`],
        ['Countries', sc.countries || '—'],
        ['Key Suppliers', String(sc.suppliers || '—').slice(0, 110)],
        ['Substitution', `${sc.substitutionDifficulty || '—'}${sc.alternatives ? ` (${String(sc.alternatives).slice(0, 80)})` : ''}`],
        ...(sc.restrictions ? [['Export Curbs', String(sc.restrictions).slice(0, 110)]] : []),
        ...(sc.programs ? [['Defense Programs', String(sc.programs).slice(0, 110)]] : []),
      ],
      sources: [{ label: 'USGS / DoD Supply-Chain Baseline', url: 'https://www.usgs.gov/centers/national-minerals-information-center' }],
      correlatedAssets: assets,
      catalyst,
      cpId: g.cpId || '',
      footerNote: 'CRITICAL-MINERAL & SUPPLY-CHAIN NODE · UNCLASSIFIED',
    });
    const m = window.L.marker([g.lat, g.lon], { icon, zIndexOffset: 280 });
    m.bindTooltip(`${sc.id}: ${sc.component} (Vuln ${vuln}/5)`, { sticky: true });
    m.bindPopup(popupHtml, { className: 'gtrax-tm-popup', maxWidth: getResponsivePopupWidth(335) });
    m.addTo(tmState.supplyChainGroup);
  });
}

// ============================================================================
// PUBLIC-DOMAIN REFERENCE OVERLAYS (MODULE 4 — GRACEFUL OFFLINE/THROTTLE FALLBACK)
// ============================================================================

async function fetchJsonWithTimeout(url, timeoutMs = 4500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const resp = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    return await resp.json();
  } finally {
    clearTimeout(timer);
  }
}

function updateRefAttributionHud() {
  const hud = document.getElementById('tm-ref-hud');
  if (!hud) return;
  const pills = [];
  if (tmState.layers.countries) {
    pills.push(`<span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A]/90 text-[#9EB8D4]">GTRAX Profile Baseline (PD Archive)</span>`);
  }
  if (tmState.layers.gnss) {
    pills.push(`<span class="px-1.5 py-0.5 border border-[#9E7A38]/60 bg-[#08080A]/90 text-[#E6C987]" title="${esc(ADSBLOL_ATTRIBUTION)}">adsb.lol (ODbL 1.0)</span>`);
  }
  if (tmState.layers.refNgaPorts) {
    pills.push(`<span class="px-1.5 py-0.5 border border-[#4aa3ff]/60 bg-[#08080A]/90 text-[#A9D0FF]">NGA WPI/NAVWARNs: ${esc(tmState.refStatus.ngaPortsNavwarns || 'BASELINE')}</span>`);
  }
  if (tmState.layers.refNoaaHms) {
    pills.push(`<span class="px-1.5 py-0.5 border border-[#E09F3E]/60 bg-[#08080A]/90 text-[#E09F3E]">NOAA HMS: ${esc(tmState.refStatus.noaaHms || 'READY')}</span>`);
  }
  if (tmState.layers.refFaaAirspace) {
    pills.push(`<span class="px-1.5 py-0.5 border border-[#5D7F9E]/60 bg-[#08080A]/90 text-[#9EB8D4]">FAA Airspace: ${esc(tmState.refStatus.faaAirspace || 'BASELINE')}</span>`);
  }
  if (tmState.layers.refDodMirta) {
    pills.push(`<span class="px-1.5 py-0.5 border border-[#43d98a]/60 bg-[#08080A]/90 text-[#43d98a]">DoD MIRTA (CC BY 4.0): ${esc(tmState.refStatus.dodMirta || 'BASELINE')}</span>`);
  }
  hud.innerHTML = pills.join('');
}

async function renderRefNgaPortsLayer() {
  if (!tmState.map || !tmState.refNgaGroup) return;
  tmState.refNgaGroup.clearLayers();
  if (!tmState.layers.refNgaPorts) {
    tmState.refStatus.ngaPortsNavwarns = '';
    updateRefAttributionHud();
    return;
  }
  const cfg = state.data?.copReferenceOverlays?.overlays?.ngaPortsNavwarns;
  if (!cfg) return;

  // Try optional live NGA MSI broadcast-warn JSON once; fall back gracefully to curated World Port Index baseline
  if (!tmState.refCache.ngaPortsNavwarns) {
    tmState.refStatus.ngaPortsNavwarns = 'LOADING…';
    updateRefAttributionHud();
    try {
      const live = await fetchJsonWithTimeout(cfg.liveEndpoint, 4200);
      const warns = Array.isArray(live?.['broadcast-warn']) ? live['broadcast-warn'].slice(0, 25) : [];
      tmState.refCache.ngaPortsNavwarns = { mode: warns.length ? 'LIVE + WPI' : 'WPI BASELINE', liveCount: warns.length };
    } catch (_) {
      tmState.refCache.ngaPortsNavwarns = { mode: 'OFFLINE WPI FALLBACK', liveCount: 0 };
    }
  }
  if (!tmState.layers.refNgaPorts || !tmState.map) return;

  tmState.refStatus.ngaPortsNavwarns = tmState.refCache.ngaPortsNavwarns.mode;
  updateRefAttributionHud();

  (cfg.fallbackPorts || []).forEach(p => {
    if (!Number.isFinite(p.lat) || !Number.isFinite(p.lon)) return;
    const m = window.L.circleMarker([p.lat, p.lon], {
      radius: 5,
      color: '#4aa3ff',
      weight: 1.5,
      fillColor: '#0E1824',
      fillOpacity: 0.85,
    });
    const popupHtml = buildEvidenceCardHtml({
      categoryLabel: `NGA WORLD PORT INDEX · ${p.navarea}`,
      accentColor: '#4aa3ff',
      title: p.name,
      evidenceGrade: 'Documented',
      dtg: getIcodDtg(),
      summary: p.status,
      metaRows: [
        ['NAVAREA', p.navarea || '—'],
        ['Charted Depth Ref', p.depth || '—'],
        ['Overlay Mode', `${tmState.refStatus.ngaPortsNavwarns}${tmState.refCache.ngaPortsNavwarns?.liveCount ? ` (${tmState.refCache.ngaPortsNavwarns.liveCount} active NAVWARNs)` : ''}`],
      ],
      sources: [{ label: 'NGA Maritime Safety (NAVWARNs)', url: cfg.portalUrl }],
      cpId: p.cpId || '',
      attribution: cfg.attribution,
      footerNote: 'PUBLIC DOMAIN · NOT FOR NAVIGATION',
    });
    m.bindTooltip(`NGA WPI: ${p.name} (${p.navarea})`, { sticky: true });
    m.bindPopup(popupHtml, { className: 'gtrax-tm-popup', maxWidth: getResponsivePopupWidth(320) });
    m.addTo(tmState.refNgaGroup);
  });
}

async function renderRefNoaaHmsLayer() {
  if (!tmState.map || !tmState.refNoaaGroup) return;
  tmState.refNoaaGroup.clearLayers();
  if (!tmState.layers.refNoaaHms) {
    tmState.refStatus.noaaHms = '';
    updateRefAttributionHud();
    return;
  }
  const cfg = state.data?.copReferenceOverlays?.overlays?.noaaHms;
  if (!cfg) return;

  if (!tmState.refCache.noaaHms) {
    tmState.refStatus.noaaHms = 'FETCHING…';
    updateRefAttributionHud();
    try {
      const geo = await fetchJsonWithTimeout(cfg.liveEndpoint, 4500);
      const features = Array.isArray(geo?.features) ? geo.features.slice(0, 100) : [];
      tmState.refCache.noaaHms = { ok: true, features };
    } catch (_) {
      tmState.refCache.noaaHms = { ok: false, features: [] };
    }
  }
  if (!tmState.layers.refNoaaHms || !tmState.map) return;

  const cached = tmState.refCache.noaaHms;
  if (cached.ok && cached.features.length > 0) {
    tmState.refStatus.noaaHms = `LIVE (${cached.features.length} pts)`;
    updateRefAttributionHud();
    window.L.geoJSON({ type: 'FeatureCollection', features: cached.features }, {
      pointToLayer: (feat, latlng) => window.L.circleMarker(latlng, {
        radius: 4.5,
        color: '#E09F3E',
        weight: 1.2,
        fillColor: '#ff5a5f',
        fillOpacity: 0.45,
      }),
      style: () => ({ color: '#E09F3E', weight: 1, fillColor: '#E09F3E', fillOpacity: 0.14 }),
      onEachFeature: (feat, layer) => {
        const props = feat.properties || {};
        layer.bindPopup(buildEvidenceCardHtml({
          categoryLabel: 'NOAA HMS FIRE / SMOKE',
          accentColor: '#E09F3E',
          title: props.Satellite || props.Density || 'NOAA HMS Detection',
          evidenceGrade: 'Documented',
          dtg: props.End || props.Start || getIcodDtg(),
          summary: 'Public-domain NOAA OSPO Hazard Mapping System satellite thermal/smoke detection.',
          sources: [{ label: 'NOAA OSPO HMS Portal', url: cfg.portalUrl }],
          attribution: cfg.attribution,
          footerNote: 'PUBLIC DOMAIN · NOAA OSPO',
        }), { className: 'gtrax-tm-popup', maxWidth: getResponsivePopupWidth(300) });
      },
    }).addTo(tmState.refNoaaGroup);
  } else {
    // Graceful empty/offline fallback — zero errors, zero breakage
    tmState.refStatus.noaaHms = cached.ok ? '0 ACTIVE IN WINDOW' : 'OFFLINE / THROTTLED (SAFE FALLBACK)';
    updateRefAttributionHud();
  }
}

async function renderRefFaaAirspaceLayer() {
  if (!tmState.map || !tmState.refFaaGroup) return;
  tmState.refFaaGroup.clearLayers();
  if (!tmState.layers.refFaaAirspace) {
    tmState.refStatus.faaAirspace = '';
    updateRefAttributionHud();
    return;
  }
  const cfg = state.data?.copReferenceOverlays?.overlays?.faaAirspace;
  if (!cfg) return;

  if (!tmState.refCache.faaAirspace) {
    tmState.refStatus.faaAirspace = 'FETCHING…';
    updateRefAttributionHud();
    try {
      const geo = await fetchJsonWithTimeout(cfg.liveEndpoint, 4500);
      const features = Array.isArray(geo?.features) ? geo.features.slice(0, 40) : [];
      tmState.refCache.faaAirspace = { ok: features.length > 0, features };
    } catch (_) {
      tmState.refCache.faaAirspace = { ok: false, features: [] };
    }
  }
  if (!tmState.layers.refFaaAirspace || !tmState.map) return;

  const cached = tmState.refCache.faaAirspace;
  if (cached.ok && cached.features.length > 0) {
    tmState.refStatus.faaAirspace = `LIVE ADDS (${cached.features.length})`;
    updateRefAttributionHud();
    window.L.geoJSON({ type: 'FeatureCollection', features: cached.features }, {
      style: () => ({ color: '#5D7F9E', weight: 1.2, dashArray: '5 5', fillColor: '#5D7F9E', fillOpacity: 0.05 }),
      onEachFeature: (feat, layer) => {
        const p = feat.properties || {};
        layer.bindPopup(buildEvidenceCardHtml({
          categoryLabel: `FAA BOUNDARY_AIRSPACE · ${p.TYPE_CODE || 'FIR'}`,
          accentColor: '#5D7F9E',
          title: `${p.IDENT || ''} ${p.NAME || 'FAA Airspace Boundary'}`.trim(),
          evidenceGrade: 'Documented',
          dtg: getIcodDtg(),
          metaRows: [['Altitude', `${p.LOWER_VAL || 'SFC'} – ${p.UPPER_VAL || 'UNL'}`]],
          sources: [{ label: 'FAA ADDS Open Data', url: cfg.portalUrl }],
          attribution: cfg.attribution,
          footerNote: 'PUBLIC DOMAIN · NOT FOR NAVIGATION',
        }), { className: 'gtrax-tm-popup', maxWidth: getResponsivePopupWidth(300) });
      },
    }).addTo(tmState.refFaaGroup);
  } else {
    tmState.refStatus.faaAirspace = 'FIR FALLBACK REF';
    updateRefAttributionHud();
    (cfg.fallbackPolygons || []).forEach(poly => {
      if (!Array.isArray(poly.coords) || poly.coords.length < 3) return;
      const layer = window.L.polygon(poly.coords, {
        color: '#5D7F9E',
        weight: 1.3,
        dashArray: '6 5',
        fillColor: '#5D7F9E',
        fillOpacity: 0.05,
      });
      layer.bindTooltip(`FAA/FIR Ref: ${poly.ident} — ${poly.name}`, { sticky: true });
      layer.bindPopup(buildEvidenceCardHtml({
        categoryLabel: `FAA BOUNDARY_AIRSPACE (${poly.type})`,
        accentColor: '#5D7F9E',
        title: `${poly.ident} — ${poly.name}`,
        evidenceGrade: 'Documented',
        dtg: getIcodDtg(),
        summary: 'Approximate public-domain FIR boundary fallback rendered cleanly when upstream FAA ADDS endpoint is throttled or offline.',
        metaRows: [['Altitude', poly.altitude || 'SFC – UNL']],
        sources: [{ label: 'FAA ADDS Open Data', url: cfg.portalUrl }],
        cpId: poly.cpId || '',
        attribution: cfg.attribution,
        footerNote: 'PUBLIC DOMAIN · APPROX. REF · NOT FOR NAVIGATION',
      }), { className: 'gtrax-tm-popup', maxWidth: getResponsivePopupWidth(315) });
      layer.addTo(tmState.refFaaGroup);
    });
  }
}

async function renderRefDodMirtaLayer() {
  if (!tmState.map || !tmState.refMirtaGroup) return;
  tmState.refMirtaGroup.clearLayers();
  if (!tmState.layers.refDodMirta) {
    tmState.refStatus.dodMirta = '';
    updateRefAttributionHud();
    return;
  }
  const cfg = state.data?.copReferenceOverlays?.overlays?.dodMirta;
  if (!cfg) return;

  if (!tmState.refCache.dodMirta) {
    tmState.refStatus.dodMirta = 'FETCHING…';
    updateRefAttributionHud();
    try {
      const geo = await fetchJsonWithTimeout(cfg.liveEndpoint, 4500);
      const features = Array.isArray(geo?.features) ? geo.features.slice(0, 60) : [];
      tmState.refCache.dodMirta = { ok: features.length > 0, features };
    } catch (_) {
      tmState.refCache.dodMirta = { ok: false, features: [] };
    }
  }
  if (!tmState.layers.refDodMirta || !tmState.map) return;

  const cached = tmState.refCache.dodMirta;
  if (cached.ok && cached.features.length > 0) {
    tmState.refStatus.dodMirta = `LIVE (${cached.features.length})`;
    updateRefAttributionHud();
    window.L.geoJSON({ type: 'FeatureCollection', features: cached.features }, {
      style: () => ({ color: '#43d98a', weight: 1.3, dashArray: '4 4', fillColor: '#43d98a', fillOpacity: 0.10 }),
      onEachFeature: (feat, layer) => {
        const p = feat.properties || {};
        layer.bindPopup(buildEvidenceCardHtml({
          categoryLabel: 'DoD MIRTA RANGE / INSTALLATION',
          accentColor: '#43d98a',
          title: p.SITE_NAME || 'DoD MIRTA Site',
          evidenceGrade: 'Documented',
          dtg: getIcodDtg(),
          metaRows: [
            ['Component', p.COMPONENT || 'U.S. DoD'],
            ['Status', p.OPER_STAT || 'Active'],
          ],
          sources: [{ label: 'BTS NTAD / DoD MIRTA', url: cfg.portalUrl }],
          attribution: cfg.attribution,
          footerNote: 'DoD MIRTA · CC BY 4.0 · UNCLASSIFIED',
        }), { className: 'gtrax-tm-popup', maxWidth: getResponsivePopupWidth(315) });
      },
    }).addTo(tmState.refMirtaGroup);
  } else {
    tmState.refStatus.dodMirta = 'MIRTA FALLBACK REF';
    updateRefAttributionHud();
    (cfg.fallbackSites || []).forEach(site => {
      if (!Number.isFinite(site.lat) || !Number.isFinite(site.lon)) return;
      const circle = window.L.circle([site.lat, site.lon], {
        radius: site.radiusMeters || 15000,
        color: '#43d98a',
        weight: 1.4,
        dashArray: '4 3',
        fillColor: '#43d98a',
        fillOpacity: 0.10,
      });
      circle.bindTooltip(`DoD MIRTA (CC BY 4.0): ${site.name}`, { sticky: true });
      circle.bindPopup(buildEvidenceCardHtml({
        categoryLabel: 'DoD MIRTA INSTALLATION / RANGE',
        accentColor: '#43d98a',
        title: site.name,
        evidenceGrade: 'Documented',
        dtg: getIcodDtg(),
        summary: 'Unclassified public-domain / CC BY 4.0 reference anchor rendered with graceful offline fallback.',
        metaRows: [
          ['Component', site.component || 'U.S. DoD'],
          ['Status', site.status || 'Active'],
        ],
        sources: [{ label: 'BTS NTAD / DoD MIRTA', url: cfg.portalUrl }],
        cpId: site.cpId || '',
        attribution: cfg.attribution,
        footerNote: 'DoD MIRTA · CC BY 4.0 · NOT FOR NAVIGATION',
      }), { className: 'gtrax-tm-popup', maxWidth: getResponsivePopupWidth(315) });
      circle.addTo(tmState.refMirtaGroup);
    });
  }
}

// ============================================================================
// EXISTING SCENARIO NODES, INTEL HQs & RESTRICTIONS OVERLAYS (UPGRADED CARDS)
// ============================================================================

function build2525Icon(node) {
  const aff = String(node.affiliation || 'unknown').toLowerCase();
  let svg = '';
  if (aff === 'friendly') {
    svg = `<svg width="20" height="16" viewBox="0 0 24 18" style="filter:drop-shadow(0 0 2px #000);"><rect x="2" y="2" width="20" height="14" rx="2" fill="#4aa3ff" fill-opacity="0.26" stroke="#4aa3ff" stroke-width="2"/><circle cx="12" cy="9" r="2.2" fill="#4aa3ff"/></svg>`;
  } else if (aff === 'hostile') {
    svg = `<svg width="20" height="20" viewBox="0 0 24 24" style="filter:drop-shadow(0 0 2px #000);"><polygon points="12,2 22,12 12,22 2,12" fill="#ff5a5f" fill-opacity="0.26" stroke="#ff5a5f" stroke-width="2"/><circle cx="12" cy="12" r="2" fill="#ff5a5f"/></svg>`;
  } else if (aff === 'neutral') {
    svg = `<svg width="18" height="18" viewBox="0 0 24 24" style="filter:drop-shadow(0 0 2px #000);"><rect x="4" y="4" width="16" height="16" fill="#43d98a" fill-opacity="0.22" stroke="#43d98a" stroke-width="1.8" stroke-dasharray="${node.kind === 'chokepoint' ? '3 2' : 'none'}"/><circle cx="12" cy="12" r="1.8" fill="#43d98a"/></svg>`;
  } else {
    svg = `<svg width="20" height="20" viewBox="0 0 24 24" style="filter:drop-shadow(0 0 2px #000);"><circle cx="12" cy="12" r="8" fill="#f5c542" fill-opacity="0.20" stroke="#f5c542" stroke-width="1.8" stroke-dasharray="3 2"/><circle cx="12" cy="12" r="2" fill="#f5c542"/></svg>`;
  }
  return window.L.divIcon({
    className: 'gtrax-tm-plane-icon',
    html: `<div style="display:flex;align-items:center;justify-content:center;">${svg}</div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
    popupAnchor: [0, -10],
  });
}

function renderScenarioNodesLayer() {
  if (!tmState.map || !tmState.scenarioGroup) return;
  tmState.scenarioGroup.clearLayers();
  if (!tmState.layers.scenario || !tmState.activeDossier) return;
  const d = tmState.activeDossier;

  if (Array.isArray(d.aoBounds) && d.aoBounds.length === 2) {
    window.L.rectangle(d.aoBounds, {
      color: '#4aa3ff',
      weight: 1.2,
      opacity: 0.65,
      fillColor: '#4aa3ff',
      fillOpacity: 0.03,
      dashArray: '6 5',
      interactive: false,
    }).addTo(tmState.scenarioGroup);
  }

  (d.flowAlerts || []).forEach(fl => {
    if (!Array.isArray(fl.from) || !Array.isArray(fl.to)) return;
    const col = fl.color || '#D64550';
    const line = window.L.polyline([[fl.from[1], fl.from[0]], [fl.to[1], fl.to[0]]], {
      color: col,
      weight: 2.2,
      opacity: 0.85,
      dashArray: '5 4',
    });
    line.bindPopup(`<div style="font-family:'JetBrains Mono',monospace;font-size:10px;color:#E8E8EC;max-width:250px;line-height:1.4;">
      <div style="color:${col};font-weight:700;">SLOC FLOW ALERT // ${esc(fl.status)}</div>
      <div style="font-weight:600;margin:2px 0;">${esc(fl.label)}</div>
      <div style="color:#8E8E98;">${esc(fl.flowType)} · ${esc(fl.grade)}</div>
      <button type="button" onclick="window.__gtraxOpenDossier && window.__gtraxOpenDossier('${esc(d.id)}','${esc(fl.tab || 'marketsTickers')}')" style="margin-top:5px;color:#4aa3ff;text-decoration:underline;background:none;border:none;padding:0;cursor:pointer;font-family:inherit;font-size:10px;">Jump to Dossier →</button>
    </div>`, { className: 'gtrax-tm-popup', maxWidth: getResponsivePopupWidth(300) });
    line.addTo(tmState.scenarioGroup);
  });

  (d.airspaceRestrictions || []).forEach(ar => {
    const col = ar.color || '#ff5a5f';
    let cdStr = '';
    if (ar.expiryIso) {
      const diffMs = Date.parse(ar.expiryIso) - Date.now();
      if (Number.isFinite(diffMs)) {
        if (diffMs > 0) {
          const hrs = Math.floor(diffMs / 3600000);
          const mins = Math.floor((diffMs % 3600000) / 60000);
          cdStr = `T-${hrs}h ${mins}m remaining`;
        } else {
          cdStr = 'WINDOW EXPIRED — CHECK FOR EXTENSION';
        }
      }
    }
    const popupHtml = `<div style="font-family:'JetBrains Mono',monospace;font-size:10px;color:#E8E8EC;max-width:270px;line-height:1.45;">
      <div style="color:${col};font-weight:700;border-bottom:1px solid #2A2A32;padding-bottom:3px;margin-bottom:3px;">${esc(ar.name)}</div>
      <div><span style="color:#5E5E68;">Status:</span> <strong style="color:${col};">${esc(ar.status || '')}</strong></div>
      ${cdStr ? `<div><span style="color:#5E5E68;">Countdown:</span> <span style="color:#f5c542;">${esc(cdStr)}</span></div>` : ''}
      ${ar.notamId ? `<div><span style="color:#5E5E68;">NOTAM:</span> <strong style="color:#00d4ff;">${esc(ar.notamId)}</strong></div>` : ''}
      ${ar.easaBulletin ? `<div><span style="color:#5E5E68;">EASA:</span> <span style="color:#f5c542;">${esc(ar.easaBulletin)}</span></div>` : ''}
      <div><span style="color:#5E5E68;">Altitude:</span> ${esc(ar.altitude || '—')}</div>
      <div><span style="color:#5E5E68;">Window:</span> ${esc(ar.window || '—')}</div>
      <div style="color:#C7C7CF;margin-top:3px;">${esc(ar.appliesTo || '')}</div>
      <div style="margin-top:5px;padding-top:4px;border-top:1px solid #1E1E24;display:flex;justify-content:space-between;align-items:center;">
        <span style="color:#43d98a;font-size:8.5px;">${esc(ar.grade || 'A-1')} · OSINT</span>
        <button type="button" onclick="window.__gtraxOpenDossier && window.__gtraxOpenDossier('${esc(d.id)}','${esc(ar.tab || 'marketsTickers')}')" style="color:#4aa3ff;text-decoration:underline;background:none;border:none;padding:0;cursor:pointer;font-family:inherit;font-size:9.5px;">Dossier →</button>
      </div>
    </div>`;
    let layer = null;
    if (ar.type === 'polygon' && Array.isArray(ar.coords) && ar.coords.length >= 3) {
      layer = window.L.polygon(ar.coords, {
        color: col, weight: 1.8, opacity: 0.85, fillColor: col, fillOpacity: 0.08, dashArray: '6 4',
      });
    } else if (ar.type === 'circle' && Number.isFinite(ar.lat) && Number.isFinite(ar.lon)) {
      layer = window.L.circle([ar.lat, ar.lon], {
        radius: ar.radiusMeters || 22500, color: col, weight: 1.8, opacity: 0.9, fillColor: col, fillOpacity: 0.10, dashArray: '4 3',
      });
    }
    if (layer) {
      layer.bindTooltip(`${esc(ar.name)}${cdStr ? ` · ${esc(cdStr)}` : ''}`, { sticky: true });
      layer.bindPopup(popupHtml, { className: 'gtrax-tm-popup', maxWidth: getResponsivePopupWidth(300) });
      layer.addTo(tmState.scenarioGroup);
    }
  });

  (d.strikeZones || []).forEach(sz => {
    if (!Number.isFinite(sz.lat) || !Number.isFinite(sz.lon)) return;
    const zoneCircle = window.L.circle([sz.lat, sz.lon], {
      radius: sz.radiusMeters || 1200,
      color: '#ff5a5f',
      weight: 2.2,
      opacity: 0.95,
      fillColor: '#ff5a5f',
      fillOpacity: 0.22,
      dashArray: '4 3',
    });
    const freshBadge = freshnessBadgeHtml(sz.lastUpdated || sz.strikeDtg, { compact: true });
    const szPopup = `<div style="font-family:'JetBrains Mono',monospace;font-size:10px;color:#E8E8EC;min-width:250px;max-width:300px;line-height:1.45;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;border-bottom:1px solid #ff5a5f;padding-bottom:3px;margin-bottom:4px;">
        <strong style="color:#ff8a8e;">${esc(sz.name)}</strong>
        ${freshBadge}
      </div>
      <div style="background:#241013;border:1px solid rgba(255,90,95,0.75);padding:5px 6px;margin-bottom:5px;">
        <div style="color:#ff8a8e;font-size:8.5px;font-weight:700;letter-spacing:0.04em;">CONFIRMED CASUALTY COUNT</div>
        <div style="color:#FFFFFF;font-size:11px;font-weight:700;margin:1px 0;">${esc(sz.casualtyHeadline || 'Pending official count')}</div>
        <div style="color:#f5c542;font-size:8px;font-weight:600;">${esc(sz.casualtyBanner || 'PENDING INDEPENDENT VERIFICATION')}</div>
        <div style="color:#C7C7CF;font-size:8px;margin-top:2px;">${esc(sz.casualtySource || '')}</div>
      </div>
      <div style="color:#f5c542;font-size:8.5px;margin-bottom:3px;">⚠ ${esc(sz.precisionLabel || 'APPROX. OSINT ZONE')}</div>
      <div style="color:#C7C7CF;margin-bottom:3px;">${esc(sz.detail || '')}</div>
      <div><span style="color:#5E5E68;">BDA:</span> <span style="color:#E6C987;">${esc(sz.bdaStatus || 'Pending BDA')}</span></div>
      ${sz.oobSummary ? `<div style="margin-top:2px;"><span style="color:#5E5E68;">OOB (OSINT):</span> <span style="color:#A9B4DF;">${esc(sz.oobSummary)}</span></div>` : ''}
      <div><span style="color:#5E5E68;">Strike DTG:</span> <span>${esc(sz.strikeDtg || '—')}</span> · <span style="color:#54A47D;">${esc(sz.evidenceGrade || '—')}</span></div>
      <div style="margin-top:6px;padding-top:4px;border-top:1px solid #1E1E24;display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <button type="button" onclick="window.__gtraxOpenCountryDossier && window.__gtraxOpenCountryDossier('CP-36')" style="color:#00d4ff;background:#071A21;border:1px solid rgba(0,212,255,0.55);padding:2px 6px;cursor:pointer;font-family:inherit;font-size:9px;">Cuba Dossier</button>
        <button type="button" onclick="window.__gtraxOpenDossier && window.__gtraxOpenDossier('${esc(d.id)}','${esc(sz.tab || 'defenseTerrain')}')" style="color:#4aa3ff;text-decoration:underline;background:none;border:none;padding:0;cursor:pointer;font-family:inherit;font-size:9.5px;">Open SC-23 →</button>
      </div>
    </div>`;
    zoneCircle.bindTooltip(`STRIKE ZONE (APPROX. OSINT) · ${esc(sz.casualtyHeadline || '')} · ${esc(sz.casualtyBanner || '')}`, { sticky: true });
    zoneCircle.bindPopup(szPopup, { className: 'gtrax-tm-popup', maxWidth: getResponsivePopupWidth(320) });
    zoneCircle.addTo(tmState.scenarioGroup);
  });

  (d.nodes || []).forEach(n => {
    if (!Number.isFinite(n.lat) || !Number.isFinite(n.lon)) return;
    const marker = window.L.marker([n.lat, n.lon], { icon: build2525Icon(n) });
    marker.bindPopup(`<div style="font-family:'JetBrains Mono',monospace;font-size:10px;color:#E8E8EC;min-width:225px;line-height:1.45;">
      <div style="display:flex;justify-content:space-between;gap:6px;border-bottom:1px solid #2A2A32;padding-bottom:3px;margin-bottom:3px;">
        <strong style="color:#E8E8EC;">${esc(n.name)}</strong>
        <span style="display:flex;gap:4px;align-items:center;"><span style="color:#C2994A;border:1px solid rgba(194,153,74,0.5);padding:0 3px;font-size:8px;">${esc(n.echelonBadge || 'OPS')}</span><span style="color:#43d98a;font-size:9px;">${esc(n.jpTag || 'NAI')}</span></span>
      </div>
      <div style="color:#C7C7CF;margin-bottom:3px;">${esc(n.role || '')}</div>
      <div><span style="color:#5E5E68;">Status:</span> <span>${esc(n.status || '—')}</span> · <span style="color:#54A47D;">${esc(n.grade || '—')}</span></div>
      <div><span style="color:#5E5E68;">DIME / PMESII:</span> <span style="color:#A9B4DF;">${esc(n.dime || '—')}</span> / <span>${esc(n.pmesii || '—')}</span></div>
      <div><span style="color:#5E5E68;">DTG:</span> <span>${esc(n.dtg || d.asOfDtg || '—')}</span> · <span style="color:#8E8E98;">${n.lat.toFixed(2)}, ${n.lon.toFixed(2)}</span></div>
      <div style="margin-top:5px;padding-top:4px;border-top:1px solid #1E1E24;display:flex;justify-content:space-between;align-items:center;">
        <span style="color:#43d98a;font-size:9px;">UNCLASSIFIED // OSINT</span>
        <button type="button" onclick="window.__gtraxOpenDossier && window.__gtraxOpenDossier('${esc(d.id)}','${esc(n.tab || 'defenseTerrain')}')" style="color:#4aa3ff;text-decoration:underline;background:none;border:none;padding:0;cursor:pointer;font-family:inherit;font-size:10px;">Jump to Dossier →</button>
      </div>
    </div>`, { className: 'gtrax-tm-popup', maxWidth: getResponsivePopupWidth(295) });
    marker.addTo(tmState.scenarioGroup);
  });
}

function renderHqsLayer() {
  if (!tmState.map || !tmState.hqGroup) return;
  tmState.hqGroup.clearLayers();
  if (!tmState.layers.hqs) return;

  (INTEL_HQ_NODES || []).forEach(hq => {
    if (!Number.isFinite(hq.lat) || !Number.isFinite(hq.lon)) return;
    const m = window.L.circleMarker([hq.lat, hq.lon], {
      radius: 5,
      color: '#C47E2C',
      weight: 1.2,
      fillColor: '#C47E2C',
      fillOpacity: 0.5,
    });
    const url = safeUrl(hq.url || '');
    m.bindPopup(`
      <div style="font-family:'JetBrains Mono',monospace;font-size:10px;color:#E8E8EC;max-width:250px;">
        <div style="color:#C47E2C;font-weight:700;">${esc(hq.agency || hq.name || 'HQ')}</div>
        <div style="color:#C7C7CF;">${esc(hq.country || '')}${hq.city ? ` · ${esc(hq.city)}` : ''}</div>
        ${hq.role ? `<div style="color:#8E8E98;margin-top:2px;">${esc(hq.role)}</div>` : ''}
        ${url ? `<div style="margin-top:4px;"><a href="${esc(url)}" target="_blank" rel="noopener noreferrer" style="color:#5D7F9E;text-decoration:underline;">Official Site ↗</a></div>` : ''}
      </div>
    `, { className: 'gtrax-tm-popup', maxWidth: getResponsivePopupWidth(280) });
    m.addTo(tmState.hqGroup);
  });
}

const INACTIVE_RESTRICTION_STATUSES = new Set(['inactive', 'expired', 'superseded']);

function evaluateRestrictionState(item, nowMs = Date.now()) {
  if (!item) return { bucket: 'inactive', label: 'Inactive' };
  const st = String(item.status || '').toLowerCase();
  if (st === 'unverified_extension' || item.isExtensionWarningOnly) {
    return { bucket: 'unverified_ext', label: 'Unverified Extension' };
  }
  if (INACTIVE_RESTRICTION_STATUSES.has(st)) {
    return { bucket: 'inactive', label: st.toUpperCase() };
  }
  const fromMs = item.validFromUtc ? Date.parse(item.validFromUtc) : NaN;
  const untilMs = item.validUntilUtc ? Date.parse(item.validUntilUtc) : NaN;
  if (Number.isFinite(fromMs) && nowMs < fromMs) {
    return { bucket: 'inactive', label: 'SCHEDULED / NOT YET ACTIVE' };
  }
  if (Number.isFinite(untilMs) && nowMs > untilMs) {
    return { bucket: 'inactive', label: 'EXPIRED' };
  }
  const labelMap = {
    active: 'ACTIVE',
    advisory: 'ADVISORY',
    warning_area: 'WARNING AREA',
  };
  return { bucket: 'active', label: labelMap[st] || 'ACTIVE' };
}

function getRestrictionsOverlayCounts(nowMs = Date.now()) {
  const ov = state.data?.restrictionsOverlay;
  const items = Array.isArray(ov?.items) ? ov.items : [];
  let active = 0, inactive = 0, unverifiedExt = 0;
  items.forEach(item => {
    const ev = evaluateRestrictionState(item, nowMs);
    if (ev.bucket === 'active') active += 1;
    else if (ev.bucket === 'unverified_ext') unverifiedExt += 1;
    else inactive += 1;
  });
  return { active, inactive, unverifiedExt, total: items.length };
}

function buildRestrictionPopupHtml(item, evalState, disclaimer) {
  const badgeColor =
    evalState.bucket === 'unverified_ext' ? '#f5c542' :
    evalState.bucket === 'inactive' ? '#8E8E98' :
    item.status === 'advisory' ? '#e09f3e' :
    item.status === 'warning_area' ? '#f5c542' : '#ff5a5f';
  const assets = extractCorrelatedAssets(`${item.title || ''} ${item.code || ''} ${item.notes || ''} ${(item.carrierStatus || []).join(' ')}`);
  const catalyst = findLinkedCatalyst([item.code, item.title, ...assets]);
  const cpId = /cuba|mufh|havana|guant/i.test(`${item.title} ${item.id}`) ? 'CP-36'
    : /hormuz/i.test(`${item.title} ${item.id}`) ? 'CP-06'
    : /florida|w-174/i.test(`${item.title} ${item.id}`) ? 'CP-01' : '';
  const metaRows = [
    ['Status', `${evalState.label} (${item.domain || 'overlay'})`],
    ['Scope / Alt', item.altitudeOrScope || 'N/A'],
    ['Valid Window', item.windowLabel || `${item.validFromUtc || '?'} → ${item.validUntilUtc || 'OPEN'}`],
  ];
  if (Array.isArray(item.carrierStatus) && item.carrierStatus.length) {
    metaRows.push(['Operator Impact', item.carrierStatus.slice(0, 2).join(' · ')]);
  }
  return buildEvidenceCardHtml({
    categoryLabel: `NOTAM / RESTRICTION // ${evalState.label}`,
    accentColor: badgeColor,
    title: item.title || item.code || 'Restriction',
    evidenceGrade: evalState.bucket === 'unverified_ext' ? 'Unverified Claim' : 'Documented',
    dtg: item.validFromUtc ? item.validFromUtc.replace('T', ' ').slice(0, 16) + 'Z' : getIcodDtg(),
    timestamp: item.validFromUtc || item.validUntilUtc,
    summary: item.notes || '',
    metaRows,
    sources: item.sourceUrl ? [{ label: item.sourceLabel || 'Primary NOTAM Source', url: item.sourceUrl }] : [],
    correlatedAssets: assets,
    catalyst,
    cpId,
    footerNote: `APPROX. OSINT ZONE — ${disclaimer || 'NOT FOR NAVIGATION'}`,
  });
}

function renderRestrictionsLayer() {
  if (!tmState.map || !tmState.restrictionsGroup) return;
  tmState.restrictionsGroup.clearLayers();
  const countEl = document.getElementById('tm-restr-count');
  const nowMs = Date.now();
  const counts = getRestrictionsOverlayCounts(nowMs);
  if (countEl) countEl.textContent = String(counts.active);
  if (!tmState.layers.restrictions) return;

  const ov = state.data?.restrictionsOverlay;
  const items = Array.isArray(ov?.items) ? ov.items : [];
  const disclaimer = ov?.disclaimer || 'NOT FOR NAVIGATION';
  let mufhVisible = false;

  items.forEach(item => {
    const ev = evaluateRestrictionState(item, nowMs);
    if (ev.bucket === 'inactive' && !tmState.layers.showInactiveRestrictions) return;
    if (ev.bucket === 'inactive' && !passesTimeWindow(item.validUntilUtc || item.validFromUtc, getSnapshotAnchorMs())) return;
    if (ev.bucket === 'unverified_ext' && !tmState.layers.showUnverifiedExtensions) return;
    if (item.id === 'mufh-kicz-a0060-26' || item.id === 'mufh-kicz-a0059-26') mufhVisible = true;

    const strokeColor =
      ev.bucket === 'inactive' ? '#6E6E7A' :
      ev.bucket === 'unverified_ext' ? '#f5c542' :
      (item.color || '#ff5a5f');
    const dash =
      ev.bucket === 'inactive' ? '3,5' :
      ev.bucket === 'unverified_ext' ? '4,4' :
      (item.dashArray || '6,4');
    const fillOp = ev.bucket === 'inactive' ? 0.06 : (item.fillOpacity ?? 0.14);
    const popupHtml = buildRestrictionPopupHtml(item, ev, disclaimer);

    let layer = null;
    if (item.geometryType === 'polygon' && Array.isArray(item.coords) && item.coords.length >= 3) {
      layer = window.L.polygon(item.coords, {
        color: strokeColor,
        weight: ev.bucket === 'inactive' ? 1 : 1.75,
        dashArray: dash,
        fillColor: strokeColor,
        fillOpacity: fillOp,
      });
    } else if (item.geometryType === 'circle' && Number.isFinite(item.lat) && Number.isFinite(item.lon)) {
      layer = window.L.circle([item.lat, item.lon], {
        radius: item.radiusMeters || 22530,
        color: strokeColor,
        weight: ev.bucket === 'inactive' ? 1 : 1.5,
        dashArray: dash,
        fillColor: strokeColor,
        fillOpacity: fillOp,
      });
    } else if (Number.isFinite(item.lat) && Number.isFinite(item.lon)) {
      const icon = window.L.divIcon({
        className: 'gtrax-tm-plane-icon',
        html: `<div style="display:inline-flex;align-items:center;gap:4px;padding:1px 5px;border:1px ${ev.bucket === 'unverified_ext' ? 'dashed' : 'solid'} ${strokeColor};background:rgba(13,13,16,0.92);color:${strokeColor};font-family:'JetBrains Mono',monospace;font-size:8.5px;white-space:nowrap;">${esc(item.code || 'NOTE')}</div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });
      layer = window.L.marker([item.lat, item.lon], { icon });
    }
    if (layer) {
      layer.bindPopup(popupHtml, { className: 'gtrax-tm-popup', maxWidth: getResponsivePopupWidth(335) });
      layer.addTo(tmState.restrictionsGroup);
    }
  });

  if (mufhVisible && Array.isArray(ov?.corridors)) {
    ov.corridors.forEach(cor => {
      if (!Array.isArray(cor.coords) || cor.coords.length < 2) return;
      const isDirect = cor.type === 'direct';
      window.L.polyline(cor.coords, {
        color: isDirect ? '#4aa3ff' : '#f5c542',
        weight: isDirect ? 1.2 : 1.0,
        opacity: isDirect ? 0.65 : 0.45,
        dashArray: isDirect ? '4,4' : '2,5',
      }).bindTooltip(`${cor.name} (approx. OSINT corridor)`, { sticky: true }).addTo(tmState.restrictionsGroup);
    });
  }
}

// ============================================================================
// SYNC, DESTROY & TOOLBAR STYLE HELPERS
// ============================================================================




function buildCurvedArc(lat1, lon1, lat2, lon2, segments = 24, bend = 0.16) {
  const pts = [];
  const dLat = lat2 - lat1;
  const dLon = lon2 - lon1;
  const midLat = (lat1 + lat2) / 2 - dLon * bend;
  const midLon = (lon1 + lon2) / 2 + dLat * bend;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const inv = 1 - t;
    pts.push([
      inv * inv * lat1 + 2 * inv * t * midLat + t * t * lat2,
      inv * inv * lon1 + 2 * inv * t * midLon + t * t * lon2,
    ]);
  }
  return pts;
}

async function ensureStrikeWavesLoaded() {
  if (tmState.strikeWavesData || tmState.strikeWavesLoading) return;
  tmState.strikeWavesLoading = true;
  try {
    const resp = await fetch('./data/strike_waves.json?v=3.0b11', { cache: 'no-cache' });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    tmState.strikeWavesData = await resp.json();
  } catch (_) {
    tmState.strikeWavesData = { vectors: [], patrolZones: [], infraLinks: [], waves: [] };
  } finally {
    tmState.strikeWavesLoading = false;
    if (tmState.layers.strikeVectors) renderStrikeVectorsLayer();
    if (tmState.layers.infraLinks) renderInfraLinksLayer();
  }
}

function renderStrikeVectorsLayer() {
  if (!tmState.map || !tmState.strikeVectorsGroup) return;
  tmState.strikeVectorsGroup.clearLayers();
  if (!tmState.layers.strikeVectors) return;
  if (!tmState.strikeWavesData) {
    ensureStrikeWavesLoaded();
    return;
  }
  const vecs = (tmState.strikeWavesData.vectors || []).filter(v =>
    tmState.strikeWaveFilter === 'ALL' || v.wave === tmState.strikeWaveFilter
  );
  const cntEl = document.getElementById('tm-vectors-count');
  if (cntEl) cntEl.textContent = String(vecs.length);

  for (const pz of (tmState.strikeWavesData.patrolZones || [])) {
    window.L.circle([pz.lat, pz.lon], {
      radius: (pz.radiusKm || 80) * 1000,
      color: '#4aa3ff',
      weight: 1.2,
      opacity: 0.65,
      fillColor: '#4aa3ff',
      fillOpacity: 0.06,
      dashArray: '6 5',
    }).bindTooltip(`${pz.label} [DASHED = INFERRED]`, { sticky: true }).addTo(tmState.strikeVectorsGroup);
  }

  for (const v of vecs) {
    const isDoc = /^documented$/i.test(v.confidence || '');
    const isUnv = /unverified/i.test(v.confidence || '');
    const col = isDoc ? '#00d4ff' : isUnv ? '#E37A80' : '#E6C987';
    const arc = buildCurvedArc(v.originLat, v.originLon, v.targetLat, v.targetLon);
    const line = window.L.polyline(arc, {
      color: col,
      weight: isDoc ? 2.6 : 2.0,
      opacity: isDoc ? 0.92 : 0.80,
      dashArray: isDoc ? undefined : '7 5',
    });
    const url = safeUrl(v.sourceUrl || '');
    const popupHtml = `
      <div class="font-mono text-[10px] leading-snug space-y-1 min-w-[230px] max-w-[300px] text-[#E8E8EC]">
        <div class="flex items-center justify-between gap-2 border-b border-[#2A2A32] pb-1">
          <span class="px-1 py-0.5 border text-[7.5px] uppercase" style="border-color:${col};color:${col};">${esc(v.confidence)}</span>
          <span class="text-[#8E8E98] text-[8px]">${esc(v.wave)} · ${esc(v.dtg)}</span>
        </div>
        <div class="text-[11px] font-semibold text-[#E8E8EC]">${esc(v.label)}</div>
        <div class="text-[9px] text-[#C7C7CF]">${esc(v.originName)} → ${esc(v.targetName)}</div>
        <div class="text-[9px] text-[#E6C987]">Weapon Class: ${esc(v.weaponClass)} · Dir: ${esc(v.direction)}</div>
        <div class="text-[8px] text-[#8E8E98]">Line Style: ${isDoc ? 'SOLID (Documented)' : 'DASHED (Inference / Unverified Claim)'}</div>
        <div class="pt-1 border-t border-[#1E1E24] flex items-center justify-between gap-2 text-[8.5px]">
          <span class="text-[#6E6E7A] truncate">${esc(v.sourceLabel)}</span>
          ${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="text-[#5D7F9E] underline shrink-0">Src ↗</a>` : ''}
        </div>
      </div>`;
    line.bindTooltip(`${v.id} · ${v.wave}: ${v.label} [${v.confidence}]`, { sticky: true });
    line.bindPopup(popupHtml, { maxWidth: 320, className: 'tm-dark-popup' });
    line.addTo(tmState.strikeVectorsGroup);

    window.L.circleMarker([v.originLat, v.originLon], {
      radius: 4, color: col, fillColor: col, fillOpacity: 0.7, weight: 1,
    }).bindTooltip(`Origin: ${v.originName}`).addTo(tmState.strikeVectorsGroup);
    window.L.circleMarker([v.targetLat, v.targetLon], {
      radius: 5, color: col, fillColor: '#050507', fillOpacity: 0.9, weight: 2,
    }).bindTooltip(`Target: ${v.targetName}`).addTo(tmState.strikeVectorsGroup);
  }
}

function infraStatusColor(status) {
  const s = String(status || '').toUpperCase();
  if (s.includes('SEVERED') || s.includes('OUTAGE')) return '#E37A80';
  if (s.includes('DEGRADED')) return '#E6C987';
  if (s.includes('NORMAL')) return '#54A47D';
  return '#8BB4D9';
}

function renderInfraLinksLayer() {
  if (!tmState.map || !tmState.infraLinksGroup) return;
  tmState.infraLinksGroup.clearLayers();
  if (!tmState.layers.infraLinks) return;
  if (!tmState.strikeWavesData) {
    ensureStrikeWavesLoaded();
    return;
  }
  const links = tmState.strikeWavesData.infraLinks || [];
  const cntEl = document.getElementById('tm-infra-count');
  if (cntEl) cntEl.textContent = String(links.length);

  for (const inf of links) {
    const col = infraStatusColor(inf.status);
    const isDoc = /^documented$/i.test(inf.confidence || '');
    const line = window.L.polyline([[inf.fromLat, inf.fromLon], [inf.toLat, inf.toLon]], {
      color: col,
      weight: 3,
      opacity: 0.9,
      dashArray: isDoc ? undefined : '6 5',
    });
    const url = safeUrl(inf.sourceUrl || '');
    const popupHtml = `
      <div class="font-mono text-[10px] leading-snug space-y-1 min-w-[230px] max-w-[300px] text-[#E8E8EC]">
        <div class="flex items-center justify-between gap-2 border-b border-[#2A2A32] pb-1">
          <span class="px-1 py-0.5 border text-[7.5px] uppercase" style="border-color:${col};color:${col};">${esc(inf.status)}</span>
          <span class="text-[#8E8E98] text-[8px]">${esc(inf.id)} · ${esc(inf.confidence)}</span>
        </div>
        <div class="text-[11px] font-semibold text-[#E8E8EC]">${esc(inf.label)}</div>
        <div class="text-[9px] text-[#C7C7CF]">${esc(inf.fromName)} ↔ ${esc(inf.toName)}</div>
        <div class="font-sans text-[10px] text-[#C7C7CF]">${esc(inf.impact)}</div>
        <div class="pt-1 border-t border-[#1E1E24] flex items-center justify-between gap-2 text-[8.5px]">
          <span class="text-[#6E6E7A] truncate">${esc(inf.sourceLabel)}</span>
          ${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="text-[#5D7F9E] underline shrink-0">Src ↗</a>` : ''}
        </div>
      </div>`;
    line.bindTooltip(`${inf.id} · ${inf.status}: ${inf.label}`, { sticky: true });
    line.bindPopup(popupHtml, { maxWidth: 320, className: 'tm-dark-popup' });
    line.addTo(tmState.infraLinksGroup);

    window.L.circleMarker([inf.fromLat, inf.fromLon], { radius: 4.5, color: col, fillColor: col, fillOpacity: 0.75, weight: 1 }).addTo(tmState.infraLinksGroup);
    window.L.circleMarker([inf.toLat, inf.toLon], { radius: 4.5, color: col, fillColor: col, fillOpacity: 0.75, weight: 1 }).addTo(tmState.infraLinksGroup);
  }
}

if (typeof window !== 'undefined') {
  window.__gtraxSetStrikeWaveFilter = (wave = 'ALL', enableLayer = false) => {
    tmState.strikeWaveFilter = wave || 'ALL';
    if (enableLayer) tmState.layers.strikeVectors = true;
    const host = document.getElementById('tactical-map-panel')?.parentElement;
    if (host) applyTmLayerButtonStyles(host);
    renderStrikeVectorsLayer();
  };
}

function precisionStyle(tag) {
  const s = String(tag || '').toUpperCase();
  if (s.includes('EXACT')) return { color: '#00d4ff', fill: 'rgba(0,212,255,0.20)', dash: '' };
  if (s.includes('NEAR') || s.includes('APPROX')) return { color: '#E6C987', fill: 'rgba(230,201,135,0.16)', dash: '5 4' };
  return { color: '#E37A80', fill: 'rgba(227,122,128,0.14)', dash: '3 4' };
}

function makeImpactIcon(precisionTag) {
  const st = precisionStyle(precisionTag);
  const html = `
    <div style="width:20px;height:20px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 0 2px rgba(0,0,0,0.9));">
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
        <polygon points="12,2 22,12 12,22 2,12" fill="${st.fill}" stroke="${st.color}" stroke-width="1.6" stroke-dasharray="${st.dash || 'none'}"/>
        <line x1="12" y1="6" x2="12" y2="18" stroke="${st.color}" stroke-width="1"/>
        <line x1="6" y1="12" x2="18" y2="12" stroke="${st.color}" stroke-width="1"/>
        <circle cx="12" cy="12" r="2" fill="${st.color}"/>
      </svg>
    </div>`;
  return window.L.divIcon({
    className: 'tm-impact-icon',
    html,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
    popupAnchor: [0, -10],
  });
}

async function ensureImpactPointsLoaded() {
  if (tmState.impactPointsData || tmState.impactPointsLoading) return;
  tmState.impactPointsLoading = true;
  try {
    const resp = await fetch('./data/impact_points.json?v=3.0b11', { cache: 'no-cache' });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    tmState.impactPointsData = await resp.json();
  } catch (_) {
    tmState.impactPointsData = { points: [] };
  } finally {
    tmState.impactPointsLoading = false;
    if (tmState.layers.impactPoints) renderImpactPointsLayer();
  }
}

function renderImpactPointsLayer() {
  if (!tmState.map || !tmState.impactPointsGroup) return;
  tmState.impactPointsGroup.clearLayers();
  tmState.impactMarkers.clear();
  if (!tmState.layers.impactPoints) return;
  if (!tmState.impactPointsData) {
    ensureImpactPointsLoaded();
    return;
  }
  const pts = tmState.impactPointsData.points || [];
  const cntEl = document.getElementById('tm-impact-count');
  if (cntEl) cntEl.textContent = String(pts.length);
  for (const p of pts) {
    if (!Number.isFinite(p.lat) || !Number.isFinite(p.lon)) continue;
    const st = precisionStyle(p.precisionTag);
    const cb = formatCoordBlock(p.lat, p.lon);
    if (Number.isFinite(p.radiusKm) && p.radiusKm > 0) {
      window.L.circle([p.lat, p.lon], {
        radius: p.radiusKm * 1000,
        color: st.color,
        weight: 1,
        opacity: 0.7,
        fillColor: st.color,
        fillOpacity: 0.08,
        dashArray: st.dash || undefined,
      }).addTo(tmState.impactPointsGroup);
    }
    const marker = window.L.marker([p.lat, p.lon], {
      icon: makeImpactIcon(p.precisionTag),
      title: `${p.id}: ${p.name} [${p.precisionTag}]`,
    });
    const url = safeUrl(p.sourceUrl || '');
    const popupHtml = `
      <div class="font-mono text-[10px] leading-snug space-y-1 min-w-[235px] max-w-[310px] text-[#E8E8EC]">
        <div class="flex items-center justify-between gap-2 border-b border-[#2A2A32] pb-1">
          <span class="px-1 py-0.5 border text-[7.5px] uppercase" style="border-color:${st.color};color:${st.color};">${esc(p.precisionTag)}</span>
          <span class="text-[#8E8E98] text-[8px]">${esc(p.id)} · ${esc(p.scenarioId || '')}</span>
        </div>
        <div class="text-[11.5px] font-semibold text-[#E8E8EC]">${esc(p.name)}</div>
        <div class="bg-[#050507] border border-[#1E1E24] px-2 py-1 space-y-0.5 text-[9px]">
          <div><span class="text-[#6E6E7A]">DD:</span> <span class="text-[#E8E8EC]">${esc(cb.dd)}</span></div>
          <div><span class="text-[#6E6E7A]">DMS:</span> <span class="text-[#C7C7CF]">${esc(cb.dms)}</span></div>
          <div><span class="text-[#6E6E7A]">MGRS:</span> <span class="text-[#00d4ff]">${esc(cb.mgrs)}</span></div>
        </div>
        <div class="text-[9px] text-[#E6C987]">BDA / Status: ${esc(p.bdaStatus)}</div>
        <div class="text-[9px] text-[#8E8E98]">Type: ${esc(p.facilityType)} · DTG: ${esc(p.dtg)}</div>
        <div class="font-sans text-[10px] text-[#C7C7CF]">${esc(p.notes)}</div>
        <div class="pt-1 border-t border-[#1E1E24] flex items-center justify-between gap-2 text-[8.5px]">
          <span class="text-[#6E6E7A] truncate" title="${esc(p.source)}">${esc(p.source)}</span>
          ${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="text-[#5D7F9E] underline shrink-0">Src ↗</a>` : ''}
        </div>
      </div>`;
    marker.bindTooltip(`${p.id} · ${p.name}`, { direction: 'top', offset: [0, -10] });
    marker.bindPopup(popupHtml, { maxWidth: 330, className: 'tm-dark-popup' });
    marker.addTo(tmState.impactPointsGroup);
    tmState.impactMarkers.set(p.id, marker);
  }
}

export function zoomToImpactPoint(id) {
  if (window.__gtraxSwitchTab) window.__gtraxSwitchTab('overview');
  tmState.layers.impactPoints = true;
  ensureImpactPointsLoaded().then(() => {
    setTimeout(() => {
      const host = document.getElementById('tactical-map-panel')?.parentElement;
      if (host) applyTmLayerButtonStyles(host);
      renderImpactPointsLayer();
  renderStrikeVectorsLayer();
  renderInfraLinksLayer();
      const pt = (tmState.impactPointsData?.points || []).find(x => x.id === id);
      if (pt && tmState.map) {
        tmState.suppressMoveSyncUntil = Date.now() + 900;
        const z = /exact/i.test(pt.precisionTag) ? 13 : 9;
        tmState.map.setView([pt.lat, pt.lon], Math.max(tmState.map.getZoom(), z), { animate: true });
        const m = tmState.impactMarkers.get(id);
        if (m) setTimeout(() => m.openPopup(), 260);
      }
    }, 180);
  });
}

if (typeof window !== 'undefined') {
  window.__gtraxZoomToImpactPoint = zoomToImpactPoint;
  window.__gtraxZoomToCoord = (lat, lon, label = '', zoom = 11) => {
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
    if (window.__gtraxSwitchTab) window.__gtraxSwitchTab('overview');
    setTimeout(() => {
      if (tmState.map) {
        tmState.suppressMoveSyncUntil = Date.now() + 900;
        tmState.viewportLabel = label || `${lat.toFixed(3)}, ${lon.toFixed(3)}`;
        tmState.map.setView([lat, lon], zoom, { animate: true });
      }
    }, 180);
  };
}

function makeMilStdBaseIcon(branch, theater) {
  const shortCode = ({
    USA: 'A', USN: 'N', USAF: 'AF', USMC: 'MC', USSF: 'SF', USCG: 'CG', Joint: 'J'
  })[branch] || 'J';
  const isOconus = theater === 'OCONUS';
  const stroke = isOconus ? '#00d4ff' : '#4aa3ff';
  const fill = isOconus ? 'rgba(0,212,255,0.22)' : 'rgba(74,163,255,0.20)';
  const html = `
    <div style="width:20px;height:20px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 0 2px rgba(0,0,0,0.85));">
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="6" y="1" width="12" height="3.5" fill="${stroke}" rx="0.5"/>
        <rect x="2.5" y="4.5" width="19" height="14" fill="${fill}" stroke="${stroke}" stroke-width="1.8" rx="1"/>
        <text x="12" y="14.5" text-anchor="middle" fill="#E8E8EC" font-family="JetBrains Mono, monospace" font-size="8.2" font-weight="700">${shortCode}</text>
      </svg>
    </div>`;
  return window.L.divIcon({
    className: 'tm-us-base-icon',
    html,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
    popupAnchor: [0, -10],
  });
}

async function ensureUsBasesLoaded() {
  if (tmState.usBasesData || tmState.usBasesLoading) return;
  tmState.usBasesLoading = true;
  try {
    const resp = await fetch('./data/us_bases.json?v=3.0b11', { cache: 'no-cache' });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    tmState.usBasesData = await resp.json();
    tmState.usBasesError = null;
  } catch (err) {
    tmState.usBasesError = err?.message || 'Unable to load data/us_bases.json';
  } finally {
    tmState.usBasesLoading = false;
    if (tmState.layers.usBases) {
      renderUsBasesLayer();
  renderBorderPostureLayer();
  renderCiLayer();
  renderCombatZonesLayer();
  renderNuclearSitesLayer();
  renderImpactPointsLayer();
      updateUsBasesBarUI();
    }
  }
}

function getFilteredUsBases() {
  const all = tmState.usBasesData?.bases || [];
  const f = tmState.usBasesFilter;
  return all.filter(b => {
    if (f.theater !== 'ALL' && b.theater !== f.theater) return false;
    if (f.branch !== 'ALL' && b.branch !== f.branch) return false;
    if (f.cocom !== 'ALL' && b.cocom !== f.cocom) return false;
    return true;
  });
}

function updateUsBasesBarUI() {
  const bar = document.getElementById('tm-us-bases-bar');
  if (!bar) return;
  bar.classList.toggle('hidden', !tmState.layers.usBases);
  const cntEl = document.getElementById('tm-usbases-count');
  const all = tmState.usBasesData?.bases || [];
  const filtered = getFilteredUsBases();
  if (cntEl) cntEl.textContent = all.length ? `${filtered.length}` : '81';
  const statusEl = document.getElementById('tm-usbases-status');
  if (statusEl) {
    if (tmState.usBasesLoading) statusEl.textContent = 'Loading data/us_bases.json…';
    else if (tmState.usBasesError) statusEl.textContent = `Error: ${tmState.usBasesError}`;
    else if (tmState.usBasesData) {
      const c = tmState.usBasesData.counts || {};
      statusEl.textContent = `Showing ${filtered.length}/${c.total || all.length} (${c.conus || 0} CONUS · ${c.oconus || 0} OCONUS)`;
    }
  }
  const f = tmState.usBasesFilter;
  bar.querySelectorAll('[data-usb-theater]').forEach(btn => {
    const act = btn.dataset.usbTheater === f.theater;
    btn.className = `px-1.5 py-0.5 border font-mono text-[8.5px] uppercase cursor-pointer ${act ? 'border-[#00d4ff] bg-[#071A21] text-[#00d4ff]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}`;
  });
  bar.querySelectorAll('[data-usb-branch]').forEach(btn => {
    const act = btn.dataset.usbBranch === f.branch;
    btn.className = `px-1.5 py-0.5 border font-mono text-[8.5px] uppercase cursor-pointer ${act ? 'border-[#4aa3ff] bg-[#0D1826] text-[#8ec5ff]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}`;
  });
  const cocomSel = document.getElementById('tm-usb-cocom');
  if (cocomSel && cocomSel.value !== f.cocom) cocomSel.value = f.cocom;
}

function renderUsBasesLayer() {
  if (!tmState.map || !tmState.usBasesGroup) return;
  tmState.usBasesGroup.clearLayers();
  if (!tmState.layers.usBases) return;
  if (!tmState.usBasesData) {
    ensureUsBasesLoaded();
    return;
  }
  const bases = getFilteredUsBases();
  for (const b of bases) {
    if (!Number.isFinite(b.lat) || !Number.isFinite(b.lon)) continue;
    const marker = window.L.marker([b.lat, b.lon], {
      icon: makeMilStdBaseIcon(b.branch, b.theater),
      title: `${b.name} (${b.branch} · ${b.cocom})`,
    });
    const url = safeUrl(b.url || '');
    const paoStr = b.paoHandle ? `<div class="text-[#00d4ff]">PAO: ${esc(b.paoHandle)}</div>` : '';
    const popupHtml = `
      <div class="font-mono text-[10px] leading-snug space-y-1 min-w-[220px] max-w-[300px] text-[#E8E8EC]">
        <div class="flex items-center justify-between gap-2 border-b border-[#2A2A32] pb-1">
          <span class="px-1 py-0.5 border border-[#4aa3ff]/60 bg-[#0D1826] text-[#8ec5ff] text-[8px] uppercase">${esc(b.theater)} · ${esc(b.branch)}</span>
          <span class="text-[#E6C987] text-[8.5px]">${esc(b.cocom)}</span>
        </div>
        <div class="text-[11.5px] font-semibold text-[#E8E8EC]">${esc(b.name)}</div>
        <div class="text-[#C7C7CF]">${esc(b.location)} · <span class="text-[#8E8E98]">${b.lat.toFixed(4)}, ${b.lon.toFixed(4)}</span></div>
        <div class="text-[#8E8E98] font-sans text-[10.5px]">${esc(b.role)}</div>
        ${paoStr}
        <div class="pt-1 border-t border-[#1E1E24] flex items-center justify-between gap-2 text-[8.5px]">
          <span class="text-[#6E6E7A] truncate" title="${esc(b.source)}">${esc(b.source)}</span>
          ${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="text-[#5D7F9E] hover:text-[#E8E8EC] underline shrink-0">.mil ↗</a>` : ''}
        </div>
      </div>`;
    marker.bindTooltip(`${b.name} (${b.branch} · ${b.theater})`, { direction: 'top', offset: [0, -10] });
    marker.bindPopup(popupHtml, { maxWidth: 320, className: 'tm-dark-popup' });
    marker.addTo(tmState.usBasesGroup);
  }
  updateUsBasesBarUI();
}


async function loadBorderPostureData() {
  if (tmState.borderPostureData || tmState.borderPostureLoading) return;
  tmState.borderPostureLoading = true;
  try {
    const resp = await fetch('./data/border_posture.json?v=3.0b11', { cache: 'no-store' });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    tmState.borderPostureData = await resp.json();
    tmState.borderPostureError = null;
  } catch (err) {
    tmState.borderPostureError = err?.message || 'Unable to load data/border_posture.json';
  } finally {
    tmState.borderPostureLoading = false;
    if (tmState.layers.borderPosture) {
      renderBorderPostureLayer();
    }
  }
}

function renderBorderPostureLayer() {
  if (!tmState.map || !tmState.borderPostureGroup) return;
  tmState.borderPostureGroup.clearLayers();
  const bar = document.getElementById('tm-border-posture-bar');
  if (bar) bar.classList.toggle('hidden', !tmState.layers.borderPosture);
  if (!tmState.layers.borderPosture) return;

  if (!tmState.borderPostureData) {
    loadBorderPostureData();
    return;
  }

  const d = tmState.borderPostureData;
  const f = tmState.borderPostureFilter || 'ALL';
  const showSectors = f === 'ALL' || f === 'SOUTH' || f === 'NORTH' || f === 'ALASKA';
  const showChokes = f === 'ALL' || f === 'CHOKEPOINTS';
  const showSegs = f !== 'CHOKEPOINTS';

  // Infrastructure segments (solid = documented, dashed = approximate corridor)
  if (showSegs) {
    (d.infrastructureSegments || []).forEach(seg => {
      if (f !== 'ALL' && seg.flank !== f.toLowerCase()) return;
      const isSolid = seg.lineStyle === 'solid';
      const col = seg.flank === 'south' ? '#43d98a' : (seg.flank === 'alaska' ? '#00d4ff' : '#4aa3ff');
      const line = window.L.polyline(seg.coords, {
        color: col,
        weight: isSolid ? 3 : 2,
        opacity: 0.85,
        dashArray: isSolid ? null : '6 5',
      });
      line.bindPopup(`<div class="font-mono text-[11px] space-y-1">
        <div class="font-semibold text-[#E8E8EC]">${esc(seg.name)}</div>
        <div class="text-[#9BA3B0]">Style: ${isSolid ? 'Solid (Documented)' : 'Dashed (Corridor)'}</div>
        <div class="text-[#C7C7CF]">${esc(seg.note || '')}</div>
      </div>`, { maxWidth: getResponsivePopupWidth(300) });
      line.addTo(tmState.borderPostureGroup);
    });
  }

  // USBP Sectors (9 South + 8 North + Alaska/Yukon Seam)
  if (showSectors) {
    (d.sectors || []).forEach(sec => {
      if (f === 'SOUTH' && sec.flank !== 'south') return;
      if (f === 'NORTH' && sec.flank !== 'north') return;
      if (f === 'ALASKA' && sec.flank !== 'alaska') return;
      const col = sec.flank === 'south' ? '#43d98a' : (sec.flank === 'alaska' ? '#00d4ff' : '#4aa3ff');
      const marker = window.L.marker([sec.lat, sec.lon], {
        icon: window.L.divIcon({
          className: 'gt-bp-icon',
          html: `<div style="width:14px;height:14px;background:${col};border:1.5px solid #050507;transform:rotate(${sec.flank === 'alaska' ? 45 : 0}deg);box-shadow:0 0 0 1px ${col}66;"></div>`,
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        }),
      });
      const poes = (sec.primaryPoes || []).join(', ');
      const sensors = (sec.sensors || []).join(', ');
      marker.bindPopup(`<div class="font-mono text-[11px] space-y-1">
        <div class="font-semibold" style="color:${col};">${esc(sec.id)} · ${esc(sec.name)}</div>
        <div class="text-[#9BA3B0]">${esc(sec.state)} · ~${esc(String(sec.frontageMi))} mi · 2525: ${esc(sec.symbol || 'SFGP----')}</div>
        <div><span class="text-[#8E8E98]">POEs:</span> ${esc(poes)}</div>
        <div><span class="text-[#8E8E98]">Sensors:</span> ${esc(sensors)}</div>
        <div class="text-[#9BA3B0]">${esc(sec.aggStaffing || '')}</div>
        <div class="flex flex-wrap gap-2 pt-1">
          <a href="${esc(sec.bwtUrl || 'https://bwt.cbp.gov/')}" target="_blank" rel="noopener" class="text-[#4aa3ff] underline">CBP BWT ↗</a>
          <a href="https://tfr.faa.gov/" target="_blank" rel="noopener" class="text-[#f5c542] underline">FAA TFRs ↗</a>
          <button type="button" onclick="window.__gtraxOpenDossier && window.__gtraxOpenDossier('${esc(sec.linkedSc || 'SC-24')}')" class="text-[#43d98a] underline">Open Dossier →</button>
        </div>
      </div>`, { maxWidth: getResponsivePopupWidth(320) });
      marker.addTo(tmState.borderPostureGroup);
    });
  }

  // Cross-border energy/rail/pipeline chokepoints
  if (showChokes) {
    (d.chokepoints || []).forEach(cp => {
      const marker = window.L.marker([cp.lat, cp.lon], {
        icon: window.L.divIcon({
          className: 'gt-bp-choke',
          html: `<div style="width:12px;height:12px;background:#f5c542;border:1.5px solid #050507;transform:rotate(45deg);"></div>`,
          iconSize: [12, 12],
          iconAnchor: [6, 6],
        }),
      });
      marker.bindPopup(`<div class="font-mono text-[11px] space-y-1">
        <div class="font-semibold text-[#f5c542]">${esc(cp.id)} · ${esc(cp.name)}</div>
        <div class="text-[#C7C7CF]">${esc(cp.detail || '')}</div>
        <div class="pt-1">
          <button type="button" onclick="window.__gtraxOpenDossier && window.__gtraxOpenDossier('${esc(cp.linkedSc || 'SC-25')}')" class="text-[#43d98a] underline">Open Border Posture Dossier →</button>
        </div>
      </div>`, { maxWidth: getResponsivePopupWidth(300) });
      marker.addTo(tmState.borderPostureGroup);
    });
  }

  const statusEl = document.getElementById('tm-bp-status');
  if (statusEl) {
    statusEl.textContent = `17 USBP Sectors + AK Seam · 6 Chokepoints · Aggregate OSINT only`;
  }
  document.querySelectorAll('#tm-border-posture-bar [data-bp-filter]').forEach(btn => {
    const isAct = (btn.dataset.bpFilter || 'ALL') === f;
    btn.style.borderColor = isAct ? '#43d98a' : '#2A2A32';
    btn.style.color = isAct ? '#43d98a' : '#C7C7CF';
    btn.style.background = isAct ? '#0D1E16' : '#08080A';
  });
}


async function loadCiIndicatorsData() {
  if (tmState.ciData || tmState.ciLoading) return;
  tmState.ciLoading = true;
  try {
    const resp = await fetch('./data/ci_indicators.json?v=3.0b11', { cache: 'no-store' });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    tmState.ciData = await resp.json();
    tmState.ciError = null;
  } catch (err) {
    tmState.ciError = err?.message || 'Unable to load data/ci_indicators.json';
  } finally {
    tmState.ciLoading = false;
    if (tmState.layers.ciLayer) {
      renderCiLayer();
    }
  }
}

function renderCiLayer() {
  if (!tmState.map || !tmState.ciGroup) return;
  tmState.ciGroup.clearLayers();
  const bar = document.getElementById('tm-ci-bar');
  if (bar) bar.classList.toggle('hidden', !tmState.layers.ciLayer);
  if (!tmState.layers.ciLayer) return;

  if (!tmState.ciData) {
    loadCiIndicatorsData();
    return;
  }

  const all = tmState.ciData.indicators || [];
  const f = tmState.ciFilter || 'ALL';
  const filtered = all.filter(it => {
    if (f === 'ADVERSARY') return it.actorTier === 'Adversary' || it.actorTier === 'Proxy/High-Friction';
    if (f === 'PARTNER') return it.actorTier === 'Ally/Partner Friction' || it.actorTier === 'Non-Aligned';
    if (f === 'ARCHIVAL') return it.ciStatus === 'Archival';
    return true;
  });

  filtered.forEach(it => {
    if (!Number.isFinite(it.lat) || !Number.isFinite(it.lon)) return;
    const isPartner = it.actorTier === 'Ally/Partner Friction' || it.actorTier === 'Non-Aligned';
    const isProxy = it.actorTier === 'Proxy/High-Friction';
    const isLowConf = it.ciConfidence === 'Indicator' || it.ciConfidence === 'Unverified';
    const col = isPartner ? '#4aa3ff' : (isProxy ? '#f5c542' : '#ff5a5f');
    const borderStyle = isLowConf ? `1.5px dashed ${col}` : `1.5px solid #050507`;
    const bg = isLowConf ? `${col}33` : col;

    const marker = window.L.marker([it.lat, it.lon], {
      icon: window.L.divIcon({
        className: 'gt-ci-icon',
        html: `<div style="width:13px;height:13px;background:${bg};border:${borderStyle};border-radius:2px;box-shadow:0 0 0 1px ${col}66;"></div>`,
        iconSize: [13, 13],
        iconAnchor: [6, 6],
      }),
    });
    const scList = (it.linkedSc || []).join(', ');
    marker.bindPopup(`<div class="font-mono text-[11px] space-y-1">
      <div class="font-semibold" style="color:${col};">${esc(it.id)} · ${esc(it.title)}</div>
      <div class="text-[#9BA3B0]">Tier: <strong>${esc(it.actorTier)}</strong> · ${esc(it.ciVector)}</div>
      <div class="text-[#9BA3B0]">Conf: ${esc(it.ciConfidence)} (Grade ${esc(it.grade || '?')}) · Status: ${esc(it.ciStatus)}</div>
      <div class="text-[#C7C7CF] leading-snug">${esc(it.summary || '')}</div>
      ${scList ? `<div class="text-[#8E8E98]">Scenarios: ${esc(scList)}</div>` : ''}
      <div class="text-[#8E8E98]">Source: ${esc(it.source || 'Public OSINT')}</div>
    </div>`, { maxWidth: getResponsivePopupWidth(320) });
    marker.addTo(tmState.ciGroup);
  });

  const statusEl = document.getElementById('tm-ci-status');
  if (statusEl) statusEl.textContent = `${filtered.length}/${all.length} CI indicators · Solid=Grade A/B, Dashed=Grade C/D`;
  document.querySelectorAll('#tm-ci-bar [data-ci-filter]').forEach(btn => {
    const isAct = (btn.dataset.ciFilter || 'ALL') === f;
    btn.style.borderColor = isAct ? '#ff8a8e' : '#2A2A32';
    btn.style.color = isAct ? '#ff8a8e' : '#C7C7CF';
    btn.style.background = isAct ? '#1F0F12' : '#08080A';
  });
}


async function loadCombatZonesData() {
  if (tmState.combatZonesData || tmState.combatZonesLoading) return;
  tmState.combatZonesLoading = true;
  try {
    const resp = await fetch('./data/combat_events_2026_2027.json?v=3.0b11', { cache: 'no-store' });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    tmState.combatZonesData = await resp.json();
  } catch (_) {
    tmState.combatZonesData = null;
  } finally {
    tmState.combatZonesLoading = false;
    if (tmState.layers.combatZones) renderCombatZonesLayer();
  }
}

function renderCombatZonesLayer() {
  if (!tmState.map || !tmState.combatZonesGroup) return;
  tmState.combatZonesGroup.clearLayers();
  if (!tmState.layers.combatZones) return;
  if (!tmState.combatZonesData) {
    loadCombatZonesData();
    return;
  }
  const d = tmState.combatZonesData;
  // Dashed rings: Open-Source Analytic Exposure Zones (NOT operational target lists)
  (d.exposureZones || []).forEach(ez => {
    const circle = window.L.circle([ez.lat, ez.lon], {
      radius: (Number(ez.radiusKm) || 35) * 1000,
      color: '#f5c542',
      weight: 1.5,
      dashArray: '6 5',
      fillColor: '#f5c542',
      fillOpacity: 0.08,
    });
    circle.bindPopup(`<div class="font-mono text-[11px] space-y-1">
      <div class="font-semibold text-[#f5c542]">${esc(ez.id)} · ${esc(ez.name)}</div>
      <div class="text-[#E8E8EC]">${esc(ez.category)}</div>
      <div class="text-[#9BA3B0]">${esc(ez.label || 'Analytic Exposure Zone — Open-Source Assessment')}</div>
    </div>`, { maxWidth: getResponsivePopupWidth(300) });
    circle.addTo(tmState.combatZonesGroup);
  });

  // Solid markers: Documented 2026–Jan 1, 2027 combat events
  (d.documentedEvents || []).forEach(ev => {
    const col = ev.grade === 'B' ? '#ff5a5f' : '#E09F3E';
    const marker = window.L.circleMarker([ev.lat, ev.lon], {
      radius: 6,
      color: '#050507',
      weight: 1.5,
      fillColor: col,
      fillOpacity: 0.92,
    });
    marker.bindPopup(`<div class="font-mono text-[11px] space-y-1">
      <div class="font-semibold" style="color:${col};">${esc(ev.id)} · ${esc(ev.name)}</div>
      <div class="text-[#9BA3B0]">Date: ${esc(ev.date)} · Grade ${esc(ev.grade)} · ${esc(ev.linkedSc || '')}</div>
      <div class="text-[#C7C7CF] leading-snug">${esc(ev.note || '')}</div>
      ${ev.linkedSc && (ev.linkedSc === 'SC-03' || ev.linkedSc === 'SC-13' || ev.linkedSc === 'SC-23')
        ? `<div class="pt-1"><button type="button" onclick="window.__gtraxOpenDossier && window.__gtraxOpenDossier('${esc(ev.linkedSc)}')" class="text-[#43d98a] underline">Open Dossier →</button></div>`
        : ''}
    </div>`, { maxWidth: getResponsivePopupWidth(310) });
    marker.addTo(tmState.combatZonesGroup);
  });
}

async function loadNuclearSitesData() {
  if (tmState.nuclearData || tmState.nuclearLoading) return;
  tmState.nuclearLoading = true;
  try {
    const resp = await fetch('./data/iran_nuclear_sites.json?v=3.0b11', { cache: 'no-store' });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    tmState.nuclearData = await resp.json();
  } catch (_) {
    tmState.nuclearData = null;
  } finally {
    tmState.nuclearLoading = false;
    if (tmState.layers.nuclearLayer) renderNuclearSitesLayer();
  }
}

function renderNuclearSitesLayer() {
  if (!tmState.map || !tmState.nuclearGroup) return;
  tmState.nuclearGroup.clearLayers();
  if (!tmState.layers.nuclearLayer) return;
  if (!tmState.nuclearData) {
    loadNuclearSitesData();
    return;
  }
  (tmState.nuclearData.sites || []).forEach(site => {
    const isUnverified = !site.verifiedInterior || site.reportedOnly;
    const col = site.reportedOnly ? '#ff5a5f' : (isUnverified ? '#f5c542' : '#43d98a');
    const borderCss = isUnverified ? `2px dashed ${col}` : `1.5px solid #050507`;
    const bgCss = isUnverified ? `${col}33` : col;
    const marker = window.L.marker([site.lat, site.lon], {
      icon: window.L.divIcon({
        className: 'gt-nuc-icon',
        html: `<div style="width:16px;height:16px;border-radius:50%;background:${bgCss};border:${borderCss};display:flex;align-items:center;justify-content:center;font-size:10px;color:#050507;font-weight:700;" title="${esc(site.name)}">☢</div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8],
      }),
    });
    marker.bindPopup(`<div class="font-mono text-[11px] space-y-1">
      <div class="font-semibold" style="color:${col};">${esc(site.id)} · ${esc(site.name)}</div>
      <div class="text-[#9BA3B0]">${esc(site.province)} Province · ${esc(site.strikeStatus)}</div>
      <div><span class="text-[#8E8E98]">Function:</span> ${esc(site.function)}</div>
      <div><span class="text-[#8E8E98]">Hardening:</span> ${esc(site.hardening)}</div>
      <div><span class="text-[#8E8E98]">IAEA:</span> ${esc(site.iaeaStatus)}</div>
      <div class="text-[#C7C7CF] leading-snug">${esc(site.strikeDetail)}</div>
      <div class="pt-1 flex gap-3">
        <button type="button" onclick="window.__gtraxOpenDossier && window.__gtraxOpenDossier('IRAN-NUC')" class="text-[#43d98a] underline">Nuclear Dossier →</button>
        <button type="button" onclick="window.__gtraxOpenDossier && window.__gtraxOpenDossier('SC-03')" class="text-[#4aa3ff] underline">U.S.–Iran Dossier →</button>
      </div>
    </div>`, { maxWidth: getResponsivePopupWidth(330) });
    marker.addTo(tmState.nuclearGroup);
  });
}

function syncAllLayers({ panToSector = false } = {}) {
  if (!tmState.map) return;
  renderCountriesLayer();
  renderAirLayer();
  renderMaritimeLayer();
  renderGroundLayer();
  renderChokepointsLayer();
  renderDiplomaticLayer();
  renderGnssLayer();
  renderSupplyChainLayer();
  renderHqsLayer();
  renderUsBasesLayer();
  renderBorderPostureLayer();
  renderCiLayer();
  renderCombatZonesLayer();
  renderNuclearSitesLayer();
  renderScenarioNodesLayer();
  renderRestrictionsLayer();
  renderRefNgaPortsLayer();
  renderRefNoaaHmsLayer();
  renderRefFaaAirspaceLayer();
  renderRefDodMirtaLayer();
  updateRefAttributionHud();
  if (panToSector) {
    const snap = getAirspaceLayerSnapshot();
    if (Number.isFinite(snap.lat) && Number.isFinite(snap.lon)) {
      const targetZoom = snap.dist <= 20 ? 11 : snap.dist <= 45 ? 10 : snap.dist <= 110 ? 8 : 6;
      tmState.suppressMoveSyncUntil = Date.now() + 900;
      tmState.map.setView([snap.lat, snap.lon], targetZoom, { animate: true });
    }
  }
}

export function destroyTacticalMap() {
  if (tmState.moveDebounceId) {
    clearTimeout(tmState.moveDebounceId);
    tmState.moveDebounceId = null;
  }
  if (tmState.maritimeMoveDebounceId) {
    clearTimeout(tmState.maritimeMoveDebounceId);
    tmState.maritimeMoveDebounceId = null;
  }
  if (tmState.restrictionsTimerId) {
    clearInterval(tmState.restrictionsTimerId);
    tmState.restrictionsTimerId = null;
  }
  if (tmState.map) {
    try {
      const c = tmState.map.getCenter();
      if (c && Number.isFinite(c.lat) && Number.isFinite(c.lng)) tmState.lastCenter = [c.lat, c.lng];
      const z = tmState.map.getZoom();
      if (Number.isFinite(z)) tmState.lastZoom = z;
    } catch (_) {}
    try { tmState.map.remove(); } catch (_) {}
    tmState.map = null;
    tmState.containerEl = null;
    tmState.countriesGroup = null;
    tmState.airGroup = null;
    tmState.maritimeGroup = null;
    tmState.groundGroup = null;
    tmState.chokepointsGroup = null;
    tmState.diplomaticGroup = null;
    tmState.gnssGroup = null;
    tmState.supplyChainGroup = null;
    tmState.hqGroup = null;
    tmState.usBasesGroup = null;
    tmState.borderPostureGroup = null;
    tmState.ciGroup = null;
    tmState.combatZonesGroup = null;
    tmState.nuclearGroup = null;
    tmState.impactPointsGroup = null;
    tmState.strikeVectorsGroup = null;
    tmState.infraLinksGroup = null;
    tmState.scenarioGroup = null;
    tmState.restrictionsGroup = null;
    tmState.refNgaGroup = null;
    tmState.refNoaaGroup = null;
    tmState.refFaaGroup = null;
    tmState.refMirtaGroup = null;
  }
}

export function panTacticalMapToTheater(lat, lon, zoom = 6, label = '') {
  if (!tmState.map || !Number.isFinite(lat) || !Number.isFinite(lon)) return false;
  tmState.viewportLabel = label || 'Observed Map Area';
  tmState.suppressMoveSyncUntil = Date.now() + 900;
  tmState.map.setView([lat, lon], zoom, { animate: true });
  setTimeout(() => {
    scheduleViewportAirSync({ label: tmState.viewportLabel, force: true, delayMs: 0 });
    scheduleViewportMaritimeSync({ label: tmState.viewportLabel, force: true, delayMs: 0 });
  }, 260);
  return true;
}

function applyTmWindowButtonStyles(host) {
  host.querySelectorAll('[data-tm-window]').forEach(b => {
    const active = b.dataset.tmWindow === tmState.timeWindow;
    b.className = `px-1.5 py-0.5 border text-[9px] font-mono uppercase whitespace-nowrap ${active ? 'border-[#00d4ff] bg-[#07161C] text-[#00d4ff]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}`;
    b.setAttribute('aria-pressed', String(active));
  });
}

function applyTmLayerButtonStyles(host) {
  const styles = {
    countries: ['border-[#00d4ff] bg-[#071A21] text-[#E8E8EC]', 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'],
    air: ['border-[#54A47D] bg-[#102019] text-[#E8E8EC]', 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'],
    ground: ['border-[#E09F3E] bg-[#1D1508] text-[#E8E8EC]', 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'],
    chokepoints: ['border-[#D64550] bg-[#1F0F12] text-[#E8E8EC]', 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'],
    restrictions: ['border-[#ff5a5f] bg-[#1F0F12] text-[#E8E8EC]', 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'],
    diplomatic: ['border-[#4aa3ff] bg-[#0E1824] text-[#E8E8EC]', 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'],
    gnss: ['border-[#f5c542] bg-[#221B10] text-[#E8E8EC]', 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'],
    supplyChain: ['border-[#B280D9] bg-[#1A1024] text-[#E8E8EC]', 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'],
    hqs: ['border-[#C47E2C] bg-[#1A1208] text-[#E8E8EC]', 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'],
    maritime: ['border-[#4aa3ff] bg-[#0E1824] text-[#E8E8EC]', 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'],
    scenario: ['border-[#4aa3ff] bg-[#0E1824] text-[#E8E8EC]', 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'],
    showInactiveRestrictions: ['border-[#8E8E98] bg-[#1A1A20] text-[#E8E8EC]', 'border-[#2A2A32] bg-[#08080A] text-[#6E6E7A]'],
    showUnverifiedExtensions: ['border-[#f5c542] bg-[#221B10] text-[#f5c542]', 'border-[#2A2A32] bg-[#08080A] text-[#6E6E7A]'],
    refNgaPorts: ['border-[#4aa3ff] bg-[#0E1824] text-[#A9D0FF]', 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'],
    refNoaaHms: ['border-[#E09F3E] bg-[#1D1508] text-[#E09F3E]', 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'],
    refFaaAirspace: ['border-[#5D7F9E] bg-[#0D131B] text-[#9EB8D4]', 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'],
    refDodMirta: ['border-[#43d98a] bg-[#0D1E16] text-[#43d98a]', 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'],
    usBases: ['border-[#4aa3ff] bg-[#0E1824] text-[#E8E8EC]', 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'],
    borderPosture: ['border-[#43d98a] bg-[#0D1E16] text-[#E8E8EC]', 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'],
    ciLayer: ['border-[#ff8a8e] bg-[#1F0F12] text-[#E8E8EC]', 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'],
    combatZones: ['border-[#f5c542] bg-[#221B10] text-[#E8E8EC]', 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'],
    nuclearLayer: ['border-[#f5c542] bg-[#221B10] text-[#E8E8EC]', 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'],
    impactPoints: ['border-[#E37A80] bg-[#1F0F12] text-[#E8E8EC]', 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'],
    strikeVectors: ['border-[#E6C987] bg-[#221B10] text-[#E8E8EC]', 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'],
    infraLinks: ['border-[#E37A80] bg-[#1F0F12] text-[#E8E8EC]', 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'],
  };
  host.querySelectorAll('[data-tm-layer]').forEach(btn => {
    const k = btn.dataset.tmLayer;
    if (!k || !styles[k]) return;
    const [onCls, offCls] = styles[k];
    btn.className = 'px-2 py-0.5 border text-[9px] font-mono uppercase whitespace-nowrap cursor-pointer ' + (tmState.layers[k] ? onCls : offCls);
    btn.setAttribute('aria-pressed', String(Boolean(tmState.layers[k])));
  });

  const activeRefCount = ['refNgaPorts', 'refNoaaHms', 'refFaaAirspace', 'refDodMirta'].filter(k => tmState.layers[k]).length;
  const refBadge = host.querySelector('#tm-ref-btn-count');
  if (refBadge) refBadge.textContent = activeRefCount > 0 ? `${activeRefCount}/4 ON` : 'OFF';
}

function updateTmLegendVisibility(host) {
  const legendEl = host.querySelector('#tm-legend-bar');
  if (legendEl) legendEl.classList.toggle('hidden', !tmState.layers.showLegend);
}

function updateTmRefPanelVisibility(host) {
  const panelEl = host.querySelector('#tm-ref-panel');
  if (panelEl) panelEl.classList.toggle('hidden', !tmState.layers.showRefPanel);
}

function updateTmAuxPanels(host) {
  const advEl = host.querySelector('#tm-ground-advisories');
  if (advEl) advEl.classList.toggle('hidden', !tmState.layers.ground);
  const mmEl = host.querySelector('#maritime-monitor-root');
  if (mmEl) {
    mmEl.classList.toggle('hidden', !tmState.layers.maritime);
    if (tmState.layers.maritime) mountMaritimeMonitorPanel();
  }
}

// ============================================================================
// MAIN RENDER ENTRYPOINT
// ============================================================================

export function renderTacticalMap(hostId = 'tactical-map-root') {
  const host = document.getElementById(hostId);
  if (!host) return;

  const snap = getAirspaceLayerSnapshot();
  const restrCounts = getRestrictionsOverlayCounts();
  const isDc = isDcSectorPublic();
  const advLinks = getGroundAdvisoryLinks(isDc);
  const countries = Array.isArray(state.data?.countryProfiles) ? state.data.countryProfiles : [];
  const scCount = Array.isArray(state.data?.supplyChain) ? state.data.supplyChain.length : 0;
  const chokeCount = (state.data?.copChokepoints || []).length + deriveFlowCompromiseAlerts(state.data || {}).length;
  const dipCount = (state.data?.copDiplomaticAlerts || []).length;
  const activeRefCount = ['refNgaPorts', 'refNoaaHms', 'refFaaAirspace', 'refDodMirta'].filter(k => tmState.layers[k]).length;

  host.innerHTML = `
    <div id="tactical-map-panel" class="bg-[#08080A] flex flex-col w-full h-full min-h-[420px]">
      <!-- Interactive Viewport-Preserving Layer Toggle Bar -->
      <div class="px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-1.5 border-b border-[#1E1E24] bg-[#0D0D10]">
        <div class="flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full pb-0.5 sm:flex-wrap sm:overflow-visible">
          <span class="text-[9px] font-mono uppercase tracking-wider text-[#8E8E98] mr-0.5 whitespace-nowrap">COP Layers:</span>
          <button type="button" data-tm-layer="countries">DOSSIERS <span id="tm-countries-count" class="ml-0.5 text-[#00d4ff]">${countries.length}</span></button>
          <button type="button" data-tm-layer="ground">EVENTS <span id="tm-events-count" class="ml-0.5 text-[#E09F3E]">0</span></button>
          <button type="button" data-tm-layer="chokepoints">CHOKEPOINTS &amp; FLOWS <span id="tm-choke-count" class="ml-0.5 text-[#ff8a8e]">${chokeCount}</span></button>
          <button type="button" data-tm-layer="restrictions">FAA / NOTAM <span id="tm-restr-count" class="ml-0.5 text-[#ff5a5f]">${restrCounts.active}</span></button>
          <button type="button" data-tm-layer="diplomatic">DIPLOMATIC ALERTS <span id="tm-dip-count" class="ml-0.5 text-[#4aa3ff]">${dipCount}</span></button>
          <button type="button" data-tm-layer="gnss" title="adsb.lol GNSS/GPS Integrity (ODbL 1.0) + OS-284 noise filtering">GNSS (adsb.lol) <span id="tm-gnss-count" class="ml-0.5 text-[#f5c542]">0</span></button>
          <button type="button" data-tm-layer="supplyChain" title="Critical-Mineral &amp; Defense Supply-Chain Nodes SC-M01–SC-M43">MINERALS / SC <span id="tm-sc-count" class="ml-0.5 text-[#B280D9]">${scCount}</span></button>
          <button type="button" data-tm-layer="air">AIR (ADS-B) <span id="tm-air-count" class="ml-0.5 text-[#54A47D]">${snap.filtered.length}</span></button>
          <button type="button" data-tm-layer="maritime">MARITIME (AIS) <span id="tm-ais-count" class="ml-0.5 text-[#4aa3ff]">${getMaritimeLayerSnapshot().filtered.length}</span></button>
          <button type="button" data-tm-layer="scenario">SCENARIO <span class="ml-0.5 text-[#4aa3ff]">${esc(tmState.activeScenarioId)}</span></button>
          <button type="button" data-tm-layer="usBases" title="Toggle 81 major unclassified U.S. military bases (CONUS &amp; OCONUS) with MIL-STD-2525D/E symbology">US BASES <span id="tm-usbases-count" class="ml-0.5 text-[#4aa3ff]">81</span></button>
          <button type="button" data-tm-layer="borderPosture" title="Toggle U.S. Border Posture (9 South + 8 North USBP Sectors, AK/Yukon seam, chokepoints, Smart Wall/AST/NII)">BORDER POSTURE <span id="tm-bp-count" class="ml-0.5 text-[#43d98a]">18</span></button>
          <button type="button" data-tm-layer="ciLayer" title="Toggle Cross-Sector Counterintelligence Layer (Adversaries &amp; Partner Friction clearly separated)">CI LAYER <span id="tm-ci-count" class="ml-0.5 text-[#ff8a8e]">25</span></button>
          <button type="button" data-tm-layer="combatZones" title="Toggle documented 2026–Jan 1 combat events (solid) &amp; open-source Analytic Exposure Zones (dashed)">COMBAT &amp; ZONES <span id="tm-cz-count" class="ml-0.5 text-[#f5c542]">21</span></button>
          <button type="button" data-tm-layer="nuclearLayer" title="Toggle 10 Iranian nuclear sites (solid = documented/IAEA-known, dashed = unverified interior or reported-only strike)">NUCLEAR SITES <span id="tm-nuc-count" class="ml-0.5 text-[#f5c542]">10</span></button>
          <button type="button" data-tm-layer="impactPoints" title="Toggle unclassified precision target &amp; point-of-impact coordinates (DD/DMS/MGRS + confidence tags)">IMPACT PTS <span id="tm-impact-count" class="ml-0.5 text-[#E37A80]">7</span></button>
          <button type="button" data-tm-layer="strikeVectors" title="Toggle origin-to-target corridor arcs (solid = Documented, dashed = Inference/Unverified)">STRIKE VECTORS <span id="tm-vectors-count" class="ml-0.5 text-[#E6C987]">6</span></button>
          <button type="button" data-tm-layer="infraLinks" title="Toggle cascading energy/grid/maritime infrastructure dependency links">INFRA LINKS <span id="tm-infra-count" class="ml-0.5 text-[#E37A80]">4</span></button>
          <button type="button" data-tm-layer="hqs">INTEL HQs (${INTEL_HQ_NODES.length})</button>
          <button type="button" data-tm-layer="showInactiveRestrictions" title="Show expired, inactive, or superseded historical restrictions">INACTIVE (${restrCounts.inactive})</button>
          <button type="button" data-tm-layer="showUnverifiedExtensions" title="Display unverified extension warnings without auto-extending expired primary NOTAMs">UNVERIFIED EXT (${restrCounts.unverifiedExt})</button>
          <button type="button" id="tm-ref-panel-btn" class="px-2 py-0.5 border border-[#5D7F9E]/70 bg-[#0D131B] text-[9px] font-mono uppercase text-[#9EB8D4] whitespace-nowrap cursor-pointer" title="Toggle public-domain reference overlays (NGA Ports/NAVWARNs, NOAA HMS, FAA Airspace, DoD MIRTA)">REF OVERLAYS: <span id="tm-ref-btn-count" class="text-[#00d4ff]">${activeRefCount > 0 ? `${activeRefCount}/4 ON` : 'OFF'}</span></button>
          <button type="button" id="tm-legend-btn" class="px-2 py-0.5 border border-[#43d98a]/50 bg-[#0D1E16] text-[9px] font-mono uppercase text-[#43d98a] whitespace-nowrap cursor-pointer">2525 / JP 5-0</button>
          <span class="ml-1 inline-flex items-center gap-0.5 border-l border-[#2A2A32] pl-1.5 shrink-0" role="group" aria-label="Rolling Event Time Scrubber">
            <span class="text-[8.5px] font-mono uppercase text-[#6E6E7A] mr-0.5">WIN:</span>
            <button type="button" data-tm-window="7d">7d</button>
            <button type="button" data-tm-window="30d">30d</button>
            <button type="button" data-tm-window="all">All</button>
          </span>
        </div>

        <div class="flex flex-wrap items-center gap-1.5 text-[9px] font-mono">
          <select id="tm-country-picker" aria-label="Open Country Dossier" class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[9px] font-mono text-[#E8E8EC] max-w-[165px]">
            <option value="">Open Country Dossier (55)…</option>
            ${countries.map(c => `<option value="${esc(c.id)}">${esc(c.id)} · ${esc(c.country)}</option>`).join('')}
          </select>
          <button type="button" id="tm-follow-btn" class="px-2 py-0.5 border text-[9px] font-mono uppercase transition ${snap.followMapView ? 'border-[#54A47D] bg-[#102019] text-[#54A47D]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}" title="Auto-fetch live ADS-B traffic for the currently viewed map area">${snap.followMapView ? 'FOLLOW VIEW: ON' : 'FOLLOW VIEW: OFF'}</button>
          <button type="button" id="tm-center-btn" class="px-2 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[#54A47D] hover:text-[#E8E8EC] cursor-pointer">Center Sector ⌖</button>
          <button type="button" id="tm-refresh-btn" class="px-2 py-0.5 border border-[#2F7D57] bg-[#102019] text-[#54A47D] hover:text-[#E8E8EC] cursor-pointer">Refresh ADS-B</button>
        </div>
      </div>

      <!-- Toggleable U.S. Military Bases (CONUS & OCONUS) Filter Bar -->
      <div id="tm-us-bases-bar" class="${tmState.layers.usBases ? '' : 'hidden '}px-3 py-1.5 border-b border-[#1E1E24] bg-[#070A10] flex flex-wrap items-center justify-between gap-2 font-mono text-[9px]">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-[#4aa3ff] uppercase tracking-wider font-semibold">U.S. Bases (2525D/E):</span>
          <span class="inline-flex items-center gap-0.5">
            ${['ALL', 'CONUS', 'OCONUS'].map(t => `<button type="button" data-usb-theater="${t}">${t}</button>`).join('')}
          </span>
          <span class="border-l border-[#2A2A32] pl-1.5 inline-flex flex-wrap items-center gap-0.5">
            ${['ALL', 'USA', 'USN', 'USAF', 'USMC', 'USSF', 'USCG', 'Joint'].map(br => `<button type="button" data-usb-branch="${br}">${br}</button>`).join('')}
          </span>
          <select id="tm-usb-cocom" aria-label="Filter U.S. Bases by Combatant Command" class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[8.5px] font-mono text-[#E8E8EC]">
            ${['ALL', 'NORTHCOM', 'SOUTHCOM', 'EUCOM', 'CENTCOM', 'INDOPACOM', 'AFRICOM'].map(cc => `<option value="${cc}">${cc === 'ALL' ? 'All COCOMs' : cc}</option>`).join('')}
          </select>
        </div>
        <span id="tm-usbases-status" class="text-[#8E8E98] text-[8.5px]">Major unclassified installations (DoD BSR / NTAD MIRTA / CRS)</span>
      </div>

      <!-- Toggleable Border Posture (Layer 1 Homeland) Filter Bar -->
      <div id="tm-border-posture-bar" class="${tmState.layers.borderPosture ? '' : 'hidden '}px-3 py-1.5 border-b border-[#1E1E24] bg-[#070B0A] flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-[#43d98a] font-semibold">Border Posture:</span>
          ${['ALL', 'SOUTH', 'NORTH', 'ALASKA', 'CHOKEPOINTS'].map(fl => `<button type="button" data-bp-filter="${fl}" class="px-2 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[#C7C7CF] hover:text-[#FFFFFF]">${fl}</button>`).join('')}
          <button type="button" id="tm-bp-dossier-btn" class="px-2 py-0.5 border border-[#43d98a]/60 bg-[#0D1E16] text-[#43d98a] hover:text-[#FFFFFF]">Dossier →</button>
          <a href="https://bwt.cbp.gov/" target="_blank" rel="noopener" class="px-1.5 py-0.5 text-[#4aa3ff] underline">CBP BWT ↗</a>
          <a href="https://tfr.faa.gov/" target="_blank" rel="noopener" class="px-1.5 py-0.5 text-[#f5c542] underline">FAA TFRs ↗</a>
        </div>
        <span id="tm-bp-status" class="text-[#8E8E98]">Aggregate published OSINT · Zero individual telemetry</span>
      </div>

      <!-- Toggleable Cross-Sector Counterintelligence (CI) Filter Bar -->
      <div id="tm-ci-bar" class="${tmState.layers.ciLayer ? '' : 'hidden '}px-3 py-1.5 border-b border-[#1E1E24] bg-[#10090B] flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-[#ff8a8e] font-semibold">CI Layer:</span>
          ${[['ALL', 'ALL'], ['ADVERSARY', 'ADVERSARY'], ['PARTNER', 'PARTNER FRICTION'], ['ARCHIVAL', 'ARCHIVAL']].map(([k, lbl]) => `<button type="button" data-ci-filter="${k}" class="px-2 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[#C7C7CF] hover:text-[#FFFFFF]">${lbl}</button>`).join('')}
        </div>
        <span id="tm-ci-status" class="text-[#8E8E98]">Red=Adversary · Amber=Proxy · Blue=Ally/Partner Friction (separate)</span>
      </div>

      <!-- Public-Domain Reference Overlays Drawer Strip (Opt-in OFF by default, Graceful Fallback) -->
      <div id="tm-ref-panel" class="${tmState.layers.showRefPanel ? '' : 'hidden '}px-3 py-1.5 border-b border-[#1E1E24] bg-[#090B10] flex flex-wrap items-center justify-between gap-2 font-mono text-[9px]">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-[#9EB8D4] uppercase tracking-wider">Public-Domain Ref Overlays (Opt-In):</span>
          <button type="button" data-tm-layer="refNgaPorts" title="NGA World Port Index &amp; NAVWARNs (Public Domain)">NGA PORTS / NAVWARNs</button>
          <button type="button" data-tm-layer="refNoaaHms" title="NOAA OSPO Hazard Mapping System Fire/Smoke (Public Domain)">NOAA HMS FIRE/SMOKE</button>
          <button type="button" data-tm-layer="refFaaAirspace" title="FAA Boundary_Airspace FIR/ARTCC Reference (Public Domain)">FAA BOUNDARY_AIRSPACE</button>
          <button type="button" data-tm-layer="refDodMirta" title="DoD MIRTA Military Installations &amp; Ranges (CC BY 4.0)">DoD MIRTA RANGES (CC BY 4.0)</button>
        </div>
        <span class="text-[#6E6E7A] text-[8.5px]">Viewport-preserving · Automatic offline/throttle fallback · NOT FOR NAVIGATION</span>
      </div>

      <!-- MIL-STD-2525D/E Legend Bar -->
      <div id="tm-legend-bar" class="${tmState.layers.showLegend ? '' : 'hidden '}px-3 py-1 border-b border-[#1E1E24] bg-[#07080C] flex flex-wrap items-center gap-3 font-mono text-[9px] text-[#C7C7CF]">
        <span class="text-[#43d98a] font-semibold">UNCLASSIFIED // OSINT</span>
        <span><span class="inline-block w-2.5 h-2 rounded-[2px] border border-[#4aa3ff] bg-[#4aa3ff]/25 mr-1 align-middle"></span>Friendly / Diplomatic</span>
        <span><span class="inline-block w-2 h-2 rotate-45 border border-[#ff5a5f] bg-[#ff5a5f]/25 mr-1 align-middle"></span>Hostile / Chokepoint</span>
        <span><span class="inline-block w-2 h-2 border border-[#43d98a] bg-[#43d98a]/25 mr-1 align-middle"></span>Neutral / MIRTA</span>
        <span><span class="inline-block w-2 h-2 rounded-full border border-dashed border-[#f5c542] bg-[#f5c542]/25 mr-1 align-middle"></span>GNSS / Unverified</span>
        <span><span class="inline-block w-2 h-2 border border-[#B280D9] bg-[#B280D9]/30 mr-1 align-middle"></span>SC-M01–M43 Minerals</span>
        <span class="text-[#5E5E68] ml-auto">Evidence: Documented | Official Claim | Unverified Claim · Market refs: correlation ≠ causation</span>
      </div>

      <!-- Leaflet Map Container -->
      <div class="w-full flex-1 min-h-[340px] bg-[#050507] relative">
        <div id="tm-leaflet-canvas" class="w-full h-full min-h-[340px] bg-[#050507]"></div>
        <div class="absolute top-2 right-2 z-[450] flex flex-col items-end gap-1 pointer-events-auto">
          <div id="tm-air-hud"></div>
          <div id="tm-ais-hud"></div>
        </div>
        <div id="tm-ref-hud" class="absolute bottom-2 left-2 z-[450] flex flex-wrap items-center gap-1 font-mono text-[8.5px] pointer-events-none max-w-[75%]"></div>
      </div>

      <!-- Ground / Public-Safety Advisory Quick-Links -->
      <div id="tm-ground-advisories" class="${tmState.layers.ground ? '' : 'hidden '}px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#1E1E24] bg-[#0A0B0F] text-[9px] font-mono">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-[#54A47D] uppercase tracking-wider">Official Public-Safety Advisories:</span>
          ${advLinks.map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer" class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[#C7C7CF] hover:text-[#E8E8EC] hover:border-[#5D7F9E]">${esc(l.label)}</a>`).join('')}
        </div>
        <span class="text-[#5E5E68]">Click any country pin (55) for GTRAX Country Profile Baseline &amp; Power Players Dossier · Official clear-net data only</span>
      </div>

      <!-- Live Maritime (AIS) Monitor Panel -->
      <div id="maritime-monitor-root" class="${tmState.layers.maritime ? '' : 'hidden'}"></div>
    </div>
  `;

  applyTmLayerButtonStyles(host);
  applyTmWindowButtonStyles(host);

  // Wire buttons — IN-PLACE updates ONLY (NEVER destroy map or reset center/zoom on toggle)
  host.querySelectorAll('[data-tm-layer]').forEach(btn => btn.addEventListener('click', () => {
    const k = btn.dataset.tmLayer;
    if (!k) return;
    tmState.layers[k] = !tmState.layers[k];
    applyTmLayerButtonStyles(host);
    if (k === 'countries') { renderCountriesLayer(); updateRefAttributionHud(); }
    else if (k === 'air') renderAirLayer();
    else if (k === 'ground') { renderGroundLayer(); updateTmAuxPanels(host); }
    else if (k === 'chokepoints') renderChokepointsLayer();
    else if (k === 'diplomatic') renderDiplomaticLayer();
    else if (k === 'gnss') renderGnssLayer();
    else if (k === 'supplyChain') renderSupplyChainLayer();
    else if (k === 'hqs') renderHqsLayer();
    else if (k === 'impactPoints') renderImpactPointsLayer();
    else if (k === 'strikeVectors') renderStrikeVectorsLayer();
    else if (k === 'infraLinks') renderInfraLinksLayer();
    else if (k === 'usBases') {
      updateUsBasesBarUI();
      renderUsBasesLayer();
    }
    else if (k === 'borderPosture') {
      renderBorderPostureLayer();
    }
    else if (k === 'ciLayer') {
      renderCiLayer();
    }
    else if (k === 'combatZones') {
      renderCombatZonesLayer();
    }
    else if (k === 'nuclearLayer') {
      renderNuclearSitesLayer();
    }
    else if (k === 'scenario') renderScenarioNodesLayer();
    else if (k === 'restrictions' || k === 'showInactiveRestrictions' || k === 'showUnverifiedExtensions') renderRestrictionsLayer();
    else if (k === 'refNgaPorts') renderRefNgaPortsLayer();
    else if (k === 'refNoaaHms') renderRefNoaaHmsLayer();
    else if (k === 'refFaaAirspace') renderRefFaaAirspaceLayer();
    else if (k === 'refDodMirta') renderRefDodMirtaLayer();
    else if (k === 'maritime') {
      renderMaritimeLayer();
      updateTmAuxPanels(host);
      if (tmState.layers.maritime && tmState.map) {
        syncMaritimeToViewport(tmState.map.getBounds(), { label: tmState.viewportLabel || 'Observed Map Area', force: false });
      }
    }
  }));

  host.querySelectorAll('[data-tm-window]').forEach(btn => btn.addEventListener('click', () => {
    const win = btn.dataset.tmWindow;
    if (!win || win === tmState.timeWindow) return;
    tmState.timeWindow = win;
    applyTmWindowButtonStyles(host);
    renderGroundLayer();
    renderChokepointsLayer();
    renderDiplomaticLayer();
    renderRestrictionsLayer();
  }));

  host.querySelector('#tm-country-picker')?.addEventListener('change', (e) => {
    const id = e.target.value;
    if (id) {
      openCountryDossierDrawer(id, 'all');
      e.target.value = '';
    }
  });

  host.querySelectorAll('[data-usb-theater]').forEach(btn => btn.addEventListener('click', () => {
    tmState.usBasesFilter.theater = btn.dataset.usbTheater || 'ALL';
    updateUsBasesBarUI();
    renderUsBasesLayer();
  }));
  host.querySelectorAll('[data-usb-branch]').forEach(btn => btn.addEventListener('click', () => {
    tmState.usBasesFilter.branch = btn.dataset.usbBranch || 'ALL';
    updateUsBasesBarUI();
    renderUsBasesLayer();
  }));
  host.querySelector('#tm-usb-cocom')?.addEventListener('change', (e) => {
    tmState.usBasesFilter.cocom = e.target.value || 'ALL';
    updateUsBasesBarUI();
    renderUsBasesLayer();
  });
  updateUsBasesBarUI();

  host.querySelector('#tm-ref-panel-btn')?.addEventListener('click', () => {
    tmState.layers.showRefPanel = !tmState.layers.showRefPanel;
    updateTmRefPanelVisibility(host);
  });

  document.getElementById('tm-follow-btn')?.addEventListener('click', () => {
    const next = !getFollowMapView();
    setFollowMapView(next);
    updateAirHudOverlay();
    if (next) {
      scheduleViewportAirSync({ force: true, delayMs: 0 });
      scheduleViewportMaritimeSync({ force: true, delayMs: 0 });
    }
  });
  document.getElementById('tm-center-btn')?.addEventListener('click', () => {
    syncAllLayers({ panToSector: true });
  });
  document.getElementById('tm-legend-btn')?.addEventListener('click', () => {
    tmState.layers.showLegend = !tmState.layers.showLegend;
    updateTmLegendVisibility(host);
  });
  document.getElementById('tm-refresh-btn')?.addEventListener('click', () => {
    if (getFollowMapView() && tmState.map) {
      scheduleViewportAirSync({ force: true, delayMs: 0 });
    } else {
      fetchAirspaceData();
    }
  });

  const canvasEl = document.getElementById('tm-leaflet-canvas');
  if (!canvasEl) return;

  if (!window.L) {
    canvasEl.innerHTML = `<div class="w-full h-full min-h-[340px] flex items-center justify-center p-6 text-center font-mono text-xs text-[#E6C987] bg-[#141008] border border-[#9E7A38]/60">
      <div class="max-w-md space-y-1.5">
        <div class="text-[#C2994A] font-semibold uppercase tracking-wider">Tactical Zoom Library Unavailable</div>
        <div class="text-[#C7C7CF] text-[11px]">Local vendor asset <code>./assets/vendor/leaflet.js</code> did not initialize (<code>window.L</code> missing).</div>
        <div class="text-[#8E8E98] text-[10px]">Verify <code>assets/vendor/leaflet.js</code> &amp; <code>leaflet.css</code> are deployed, or switch back to <strong>Global COP</strong>.</div>
      </div>
    </div>`;
    return;
  }

  destroyTacticalMap();
  const initialCenter = Array.isArray(tmState.lastCenter) ? tmState.lastCenter : [snap.lat || 24.5, snap.lon || -78.5];
  const initialZoom = Number.isFinite(tmState.lastZoom) ? tmState.lastZoom : (snap.dist <= 20 ? 10 : snap.dist <= 40 ? 9 : 4);
  const map = window.L.map(canvasEl, {
    center: initialCenter,
    zoom: initialZoom,
    maxZoom: 19,
    minZoom: 2,
    zoomControl: true,
    attributionControl: true,
  });

  window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors · GTRAX Profile Baseline (PD Archive) · adsb.lol (ODbL 1.0)',
    maxZoom: 19,
  }).addTo(map);

  tmState.map = map;
  tmState.containerEl = canvasEl;
  tmState.refFaaGroup = window.L.layerGroup().addTo(map);
  tmState.refMirtaGroup = window.L.layerGroup().addTo(map);
  tmState.refNoaaGroup = window.L.layerGroup().addTo(map);
  tmState.refNgaGroup = window.L.layerGroup().addTo(map);
  tmState.gnssGroup = window.L.layerGroup().addTo(map);
  tmState.restrictionsGroup = window.L.layerGroup().addTo(map);
  tmState.chokepointsGroup = window.L.layerGroup().addTo(map);
  tmState.supplyChainGroup = window.L.layerGroup().addTo(map);
  tmState.groundGroup = window.L.layerGroup().addTo(map);
  tmState.countriesGroup = window.L.layerGroup().addTo(map);
  tmState.diplomaticGroup = window.L.layerGroup().addTo(map);
  tmState.hqGroup = window.L.layerGroup().addTo(map);
  tmState.usBasesGroup = window.L.layerGroup().addTo(map);
  tmState.borderPostureGroup = window.L.layerGroup().addTo(map);
  tmState.ciGroup = window.L.layerGroup().addTo(map);
  tmState.combatZonesGroup = window.L.layerGroup().addTo(map);
  tmState.nuclearGroup = window.L.layerGroup().addTo(map);
  tmState.impactPointsGroup = window.L.layerGroup().addTo(map);
  tmState.strikeVectorsGroup = window.L.layerGroup().addTo(map);
  tmState.infraLinksGroup = window.L.layerGroup().addTo(map);
  tmState.scenarioGroup = window.L.layerGroup().addTo(map);
  tmState.maritimeGroup = window.L.layerGroup().addTo(map);
  tmState.airGroup = window.L.layerGroup().addTo(map);

  if (tmState.restrictionsTimerId) clearInterval(tmState.restrictionsTimerId);
  tmState.restrictionsTimerId = setInterval(() => {
    try { renderRestrictionsLayer(); } catch (_) {}
  }, 60000);

  map.on('zoomend', () => {
    try { tmState.lastZoom = map.getZoom(); } catch (_) {}
    renderCountriesLayer();
    renderAirLayer();
    renderMaritimeLayer();
  });
  map.on('moveend', () => {
    try {
      const c = map.getCenter();
      if (c && Number.isFinite(c.lat) && Number.isFinite(c.lng)) tmState.lastCenter = [c.lat, c.lng];
      tmState.lastZoom = map.getZoom();
    } catch (_) {}
    renderAirLayer();
    renderMaritimeLayer();
    tmState.viewportLabel = 'Observed Map Area';
    scheduleViewportAirSync({ label: 'Observed Map Area', force: false, delayMs: 600 });
    scheduleViewportMaritimeSync({ label: 'Observed Map Area', force: false, delayMs: 750 });
  });

  if (tmState.activeScenarioId && !tmState.activeDossier) {
    fetchDossier(tmState.activeScenarioId).then(d => {
      if (d) { tmState.activeDossier = d; renderScenarioNodesLayer(); }
    }).catch(() => {});
  }
  syncAllLayers({ panToSector: false });
  mountMaritimeMonitorPanel();
  host.querySelectorAll('[data-bp-filter]').forEach(btn => btn.addEventListener('click', () => {
    tmState.borderPostureFilter = btn.dataset.bpFilter || 'ALL';
    renderBorderPostureLayer();
  }));
  const bpDosBtn = document.getElementById('tm-bp-dossier-btn');
  if (bpDosBtn) bpDosBtn.addEventListener('click', () => {
    if (typeof window.__gtraxOpenDossier === 'function') window.__gtraxOpenDossier('SC-24');
  });
  host.querySelectorAll('[data-ci-filter]').forEach(btn => btn.addEventListener('click', () => {
    tmState.ciFilter = btn.dataset.ciFilter || 'ALL';
    renderCiLayer();
  }));
  try { map.invalidateSize(false); } catch (_) {}
  requestAnimationFrame(() => { try { map.invalidateSize(false); } catch (_) {} });
  setTimeout(() => {
    try { map.invalidateSize(false); } catch (_) {}
    if (getFollowMapView() && tmState.layers.air) {
      scheduleViewportAirSync({ force: false, delayMs: 120 });
    }
  }, 180);

  if (!tmState.listenerBound) {
    tmState.listenerBound = true;
    registerAirspaceChangeListener((meta = {}) => {
      if (tmState.map && document.getElementById('tm-leaflet-canvas')) {
        syncAllLayers({ panToSector: Boolean(meta.panToSector) && !meta.fromViewport });
      }
    });
  }
  if (!tmState.maritimeListenerBound) {
    tmState.maritimeListenerBound = true;
    registerMaritimeChangeListener(() => {
      if (tmState.map && document.getElementById('tm-leaflet-canvas')) {
        renderMaritimeLayer();
        mountMaritimeMonitorPanel();
      }
    });
  }
}

export async function focusTacticalMapOnDossier(scId) {
  const dossier = await fetchDossier(scId).catch(() => null);
  if (!dossier) return;
  tmState.activeScenarioId = dossier.id || scId;
  tmState.activeDossier = dossier;
  tmState.layers.scenario = true;
  tmState.layers.air = true;
  tmState.layers.restrictions = true;
  if (window.__gtraxSwitchTab) window.__gtraxSwitchTab('overview');
  if (window.__gtraxEnterTacticalZoom) window.__gtraxEnterTacticalZoom();
  activateAirspaceLayer({ skipIpDetect: true, panToSector: false });
  setTimeout(() => {
    if (tmState.map && dossier.mapFocus) {
      tmState.map.invalidateSize(false);
      tmState.viewportLabel = `${dossier.id || scId} AO`;
      tmState.suppressMoveSyncUntil = Date.now() + 900;
      tmState.map.setView([dossier.mapFocus.lat, dossier.mapFocus.lon], dossier.mapFocus.zoom || 6, { animate: true });
      renderScenarioNodesLayer();
      renderRestrictionsLayer();
      setTimeout(() => {
        scheduleViewportAirSync({ label: tmState.viewportLabel, force: true, delayMs: 0 });
        scheduleViewportMaritimeSync({ label: tmState.viewportLabel, force: true, delayMs: 0 });
      }, 260);
    }
  }, 220);
}
window.__gtraxFocusScenarioMap = focusTacticalMapOnDossier;
