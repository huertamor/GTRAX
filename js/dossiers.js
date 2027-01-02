// GTRAX v2.58 — Reusable Scenario-as-Entrypoint Dossier Workspace & Satellite Event Inset
// Any SC-* scenario plugs in automatically by adding data/dossiers/<file>.json + an entry in index.json (or snapshot dossierFile).
import { esc } from './utils.js?v=3.0b6';

const LS_SIZE_KEY = 'gtrax_dossier_size_v1';
const LS_SPLIT_KEY = 'gtrax_dossier_split_v1';
const LS_MAP_SIZE_KEY = 'gtrax_dossier_map_size_v1';

let _manifestPromise = null;
let _manifest = null;
const _dossierCache = new Map();
let _activeDossier = null;
let _activeTab = 'defenseTerrain';
let _activeEchelon = 'all'; // 'all' | 'strategic' | 'operational' | 'ground'
let _windowSize = loadPref(LS_SIZE_KEY, 'wide', ['compact', 'wide', 'full']);
let _leftPct = loadNumPref(LS_SPLIT_KEY, 46, 30, 66);
let _mapSize = loadPref(LS_MAP_SIZE_KEY, 'md', ['sm', 'md', 'lg']);
let _mapView = 'site'; // 'site' | 'theater'
let _mapLabels = true;
let _mapExpandedModal = false;
let _summaryExpanded = false;
let _escBound = false;
let _satMap = null;
let _satOverlayGroup = null;
let _satLiveGroup = null;
let _resizeObserver = null;

function loadPref(key, fallback, allowed) {
  try {
    const v = localStorage.getItem(key);
    return allowed.includes(v) ? v : fallback;
  } catch {
    return fallback;
  }
}

function loadNumPref(key, fallback, min, max) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null || raw === '') return fallback;
    const n = Number(raw);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
  } catch {
    return fallback;
  }
}

function savePref(key, val) {
  try { localStorage.setItem(key, String(val)); } catch {}
}

export async function loadDossierManifest() {
  if (_manifest) return _manifest;
  if (!_manifestPromise) {
    _manifestPromise = fetch('./data/dossiers/index.json?v=3.0b6', { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : {}))
      .catch(() => ({}))
      .then(data => {
        _manifest = data && typeof data === 'object' ? data : {};
        return _manifest;
      });
  }
  return _manifestPromise;
}

export function getDossierFileSync(scenarioRow) {
  if (!scenarioRow) return '';
  if (scenarioRow.dossierFile) return String(scenarioRow.dossierFile).trim();
  if (_manifest && scenarioRow.id && _manifest[scenarioRow.id]) return String(_manifest[scenarioRow.id]).trim();
  return '';
}

export async function fetchDossier(scId, explicitFile) {
  const key = String(scId || '').toUpperCase();
  if (_dossierCache.has(key)) return _dossierCache.get(key);
  const manifest = await loadDossierManifest();
  const file = String(explicitFile || manifest[key] || '').trim();
  if (!file) return null;
  const resp = await fetch(`./data/dossiers/${encodeURIComponent(file)}?v=3.0b6`, { cache: 'no-store' });
  if (!resp.ok) throw new Error(`Dossier HTTP ${resp.status}`);
  const data = await resp.json();
  _dossierCache.set(key, data);
  return data;
}

function getOrCreateDrawerRoot() {
  let root = document.getElementById('gtrax-dossier-drawer-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'gtrax-dossier-drawer-root';
    document.body.appendChild(root);
  }
  return root;
}

function destroySatMap() {
  if (_resizeObserver) {
    try { _resizeObserver.disconnect(); } catch {}
    _resizeObserver = null;
  }
  if (_satMap) {
    try { _satMap.remove(); } catch {}
    _satMap = null;
    _satOverlayGroup = null;
    _satLiveGroup = null;
  }
}

export function closeScenarioDossier() {
  destroySatMap();
  _mapExpandedModal = false;
  const root = document.getElementById('gtrax-dossier-drawer-root');
  if (root) root.innerHTML = '';
  _activeDossier = null;
}

function matchesEchelon(item) {
  if (_activeEchelon === 'all') return true;
  const e = item?.echelon;
  if (!e) return true;
  if (Array.isArray(e)) return e.includes(_activeEchelon);
  return String(e).toLowerCase() === _activeEchelon;
}

function echelonBadges(item) {
  const arr = Array.isArray(item?.echelon) ? item.echelon : (item?.echelon ? [item.echelon] : []);
  return arr.map(e => {
    const lbl = e === 'strategic' ? 'STRAT' : (e === 'operational' ? 'OPS' : 'GND');
    const col = e === 'strategic'
      ? 'border-[#A9B4DF]/50 text-[#A9B4DF]'
      : (e === 'operational' ? 'border-[#54A47D]/50 text-[#54A47D]' : 'border-[#C2994A]/50 text-[#C2994A]');
    return `<span class="font-mono text-[8px] px-1 py-0.2 border ${col} bg-[#050507]">${lbl}</span>`;
  }).join(' ');
}

function fmtCoord(lat, lon) {
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lon >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(3)}°${ns} ${Math.abs(lon).toFixed(3)}°${ew}`;
}

function renderTabContent(d, tabKey) {
  const tabs = d.tabs || {};
  const isWide = _windowSize !== 'compact';
  if (tabKey === 'defenseTerrain') {
    const t = tabs.defenseTerrain || {};
    const metrics = (t.metrics || []).filter(matchesEchelon);
    return `
      <div class="space-y-3">
        ${t.netBalance ? `
          <div class="border border-[#242B36] border-l-2 border-l-[#5D7F9E] bg-[#080A0F] p-3 text-xs text-[#E8E8EC] leading-relaxed">
            <div class="font-mono text-[8.5px] uppercase tracking-wider text-[#8BB4D9] mb-1">Net Strategic &amp; Terrain Assessment</div>
            ${esc(t.netBalance)}
          </div>
        ` : ''}
        <div class="grid grid-cols-1 ${isWide ? 'lg:grid-cols-2' : ''} gap-2">
          ${metrics.map(m => `
            <div class="border border-[#1E1E24] bg-[#0D0D10] p-2.5 flex flex-col gap-1.5">
              <div class="flex flex-wrap items-start justify-between gap-1.5 min-w-0">
                <span class="font-mono text-[10px] uppercase tracking-wider text-[#A9B4DF] font-semibold leading-tight">${esc(m.item)}</span>
                <span class="flex flex-wrap items-center gap-1 min-w-0 max-w-full">${echelonBadges(m)}<span class="font-mono text-[8.5px] px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[#54A47D] break-words max-w-full">${esc(m.grade)}</span></span>
              </div>
              <div class="text-[11px] text-[#C7C7CF] leading-snug">${esc(m.detail)}</div>
            </div>
          `).join('')}
        </div>
        ${!metrics.length ? `<div class="text-[11px] font-mono text-[#8E8E98] border border-[#1E1E24] bg-[#08080A] p-3">No metrics match the active echelon filter.</div>` : ''}
        ${t.caveat ? `<div class="text-[10px] font-mono text-[#8E8E98] border-t border-[#1E1E24] pt-2">${esc(t.caveat)}</div>` : ''}
      </div>
    `;
  }
  if (tabKey === 'narrativeFraming') {
    const t = tabs.narrativeFraming || {};
    const ground = (t.groundIndicators || []).filter(matchesEchelon);
    return `
      <div class="space-y-3.5">
        <div>
          <div class="font-mono text-[10px] uppercase tracking-wider text-[#E8E8EC] font-semibold mb-1.5">3-Tier Sourcing &amp; Framing Rule (ARC-050)</div>
          <div class="grid grid-cols-1 ${isWide ? 'lg:grid-cols-3' : ''} gap-2">
            ${(t.sourcingRule || []).filter(matchesEchelon).map(s => `
              <div class="border border-[#1E1E24] bg-[#08080A] p-2.5 flex flex-col gap-1">
                <div class="font-mono text-[10px] text-[#A9B4DF] font-semibold">${esc(s.tier)}</div>
                <div class="font-mono text-[8.5px] text-[#6E7685]">${esc(s.role)}</div>
                <div class="text-[11px] text-[#C7C7CF] leading-snug mt-0.5">${esc(s.assessment)}</div>
              </div>
            `).join('')}
          </div>
        </div>
        <div>
          <div class="font-mono text-[10px] uppercase tracking-wider text-[#E8E8EC] font-semibold mb-1.5">4-Check Propaganda &amp; Narrative-Coordination Lens (ARC-051)</div>
          <div class="overflow-x-auto border border-[#1E1E24]">
            <table class="w-full text-left text-[10.5px]">
              <thead class="bg-[#08080A] border-b border-[#1E1E24] font-mono uppercase text-[#8E8E98]">
                <tr><th class="p-2">Check</th><th class="p-2">U.S. / Allied Ecosystem</th><th class="p-2">Cuba / PRC / Russia Ecosystem</th></tr>
              </thead>
              <tbody class="divide-y divide-[#1E1E24]">
                ${(t.propagandaLens || []).filter(matchesEchelon).map(r => `
                  <tr class="align-top bg-[#0D0D10]">
                    <td class="p-2 font-mono text-[#C2994A] whitespace-nowrap">${esc(r.check)}</td>
                    <td class="p-2 text-[#C7C7CF]">${esc(r.usAllied)}</td>
                    <td class="p-2 text-[#C7C7CF]">${esc(r.cubaPrcRus)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
        ${ground.length ? `
          <div>
            <div class="font-mono text-[10px] uppercase tracking-wider text-[#C2994A] font-semibold mb-1.5">Ground-Level Observable Indicators (vs. Macro Headlines)</div>
            <div class="grid grid-cols-1 ${isWide ? 'lg:grid-cols-2' : ''} gap-2">
              ${ground.map(gi => `
                <div class="border border-[#1E1E24] bg-[#0D0D10] p-2.5">
                  <div class="flex flex-wrap items-center justify-between gap-1 mb-1">
                    <span class="font-mono text-[10px] text-[#E8E8EC] font-semibold">${esc(gi.indicator)}</span>
                    <span class="flex items-center gap-1">${echelonBadges(gi)}<span class="font-mono text-[8.5px] text-[#54A47D]">${esc(gi.grade)}</span></span>
                  </div>
                  <div class="text-[10.5px] text-[#C7C7CF] leading-snug">${esc(gi.detail)}</div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }
  if (tabKey === 'marketsTickers') {
    const t = tabs.marketsTickers || {};
    return `
      <div class="space-y-3">
        ${t.disclaimer ? `<div class="border border-[#9E7A38]/60 bg-[#221B10] px-2.5 py-1.5 text-[10px] font-mono text-[#E6C987]">${esc(t.disclaimer)}</div>` : ''}
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
          ${(t.scenarios || []).filter(matchesEchelon).map(sc => {
            const cls = sc.tone === 'esc' ? 'border-t-[#9E3A41]' : sc.tone === 'deesc' ? 'border-t-[#2F7D57]' : 'border-t-[#5D7F9E]';
            return `<div class="border border-[#1E1E24] border-t-2 ${cls} bg-[#08080A] p-2.5">
              <div class="flex items-baseline justify-between gap-1">
                <span class="font-mono text-[10px] font-semibold text-[#E8E8EC]">${esc(sc.name)}</span>
                <span class="font-mono text-xs text-[#A9B4DF]">${esc(sc.prob)}</span>
              </div>
              <div class="text-[10.5px] text-[#C7C7CF] mt-1 leading-snug">${esc(sc.detail)}</div>
            </div>`;
          }).join('')}
        </div>
        <div class="overflow-x-auto border border-[#1E1E24]">
          <table class="w-full text-left text-[10.5px]">
            <thead class="bg-[#08080A] border-b border-[#1E1E24] font-mono uppercase text-[#8E8E98]">
              <tr><th class="p-2">Ticker</th><th class="p-2">Entity</th><th class="p-2">Structural Exposure</th><th class="p-2">Grade</th></tr>
            </thead>
            <tbody class="divide-y divide-[#1E1E24]">
              ${(t.watchlist || []).filter(matchesEchelon).map(w => `
                <tr class="bg-[#0D0D10]">
                  <td class="p-2 font-mono text-[#54A47D] font-semibold whitespace-nowrap">${esc(w.ticker)}</td>
                  <td class="p-2 text-[#E8E8EC] whitespace-nowrap">${esc(w.name)}</td>
                  <td class="p-2 text-[#C7C7CF]">${esc(w.exposure)}</td>
                  <td class="p-2 font-mono text-[9px] text-[#8E8E98] whitespace-nowrap">${esc(w.grade)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }
  if (tabKey === 'contingencies') {
    const t = tabs.contingencies || {};
    return `
      <div class="space-y-3.5">
        <div class="overflow-x-auto border border-[#1E1E24]">
          <table class="w-full text-left text-[10.5px]">
            <thead class="bg-[#08080A] border-b border-[#1E1E24] font-mono uppercase text-[#8E8E98]">
              <tr><th class="p-2">Contingency</th><th class="p-2">Cost</th><th class="p-2">Escalation Risk</th><th class="p-2">Strategic Note</th></tr>
            </thead>
            <tbody class="divide-y divide-[#1E1E24]">
              ${(t.options || []).filter(matchesEchelon).map(o => `
                <tr class="bg-[#0D0D10]">
                  <td class="p-2 text-[#E8E8EC] font-medium">${esc(o.option)}</td>
                  <td class="p-2 font-mono text-[#C2994A] whitespace-nowrap">${esc(o.cost)}</td>
                  <td class="p-2 font-mono text-[#E37A80] whitespace-nowrap">${esc(o.escalationRisk)}</td>
                  <td class="p-2 text-[#C7C7CF]">${esc(o.note)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        <div class="grid grid-cols-1 ${isWide ? 'lg:grid-cols-2' : ''} gap-3">
          <div>
            <div class="font-mono text-[10px] uppercase tracking-wider text-[#E8E8EC] font-semibold mb-1.5">Historical Parallels</div>
            <div class="space-y-1.5">
              ${(t.parallels || []).filter(matchesEchelon).map(p => `
                <div class="border border-[#1E1E24] bg-[#08080A] p-2.5 text-[10.5px] leading-snug">
                  <strong class="font-mono text-[#A9B4DF]">${esc(p.case)}:</strong> <span class="text-[#C7C7CF]">${esc(p.lesson)}</span>
                </div>
              `).join('')}
            </div>
          </div>
          <div>
            <div class="font-mono text-[10px] uppercase tracking-wider text-[#E8E8EC] font-semibold mb-1.5">Tripwires &amp; Indicators to Watch</div>
            <ul class="list-disc pl-4 space-y-1.5 text-[10.5px] text-[#C7C7CF] leading-snug border border-[#1E1E24] bg-[#08080A] p-2.5 pl-6">
              ${(t.tripwires || []).filter(matchesEchelon).map(tw => {
                const txt = typeof tw === 'string' ? tw : tw.text;
                return `<li>${esc(txt)} ${echelonBadges(tw)}</li>`;
              }).join('')}
            </ul>
          </div>
        </div>
      </div>
    `;
  }
  return '';
}

function getPrimaryStrikeZone(d) {
  return (d.strikeZones && d.strikeZones[0]) || null;
}

function renderSatelliteInsetFallbackSvg(d) {
  const sz = getPrimaryStrikeZone(d);
  const title = sz ? sz.name : (d.mapFocus?.label || `${d.id} Event Area`);
  const dtg = sz?.strikeDtg || d.asOfDtg || '';
  return `
    <svg viewBox="0 0 540 280" class="w-full h-full block bg-[#06090F]" role="img" aria-label="Satellite-style schematic fallback for ${esc(title)}">
      <defs>
        <pattern id="dsat-grid" width="28" height="28" patternUnits="userSpaceOnUse">
          <path d="M 28 0 L 0 0 0 28" fill="none" stroke="#141C28" stroke-width="0.6" />
        </pattern>
      </defs>
      <rect width="540" height="280" fill="#070C14" />
      <rect width="540" height="280" fill="url(#dsat-grid)" />
      <!-- Coastal topography contour bands -->
      <path d="M 0 112 Q 115 96 196 116 L 204 142 Q 174 150 170 176 Q 172 212 216 226 Q 272 238 304 206 Q 322 182 296 154 Q 272 136 254 130 L 264 110 Q 374 98 540 118 L 540 280 L 0 280 Z" fill="#121820" stroke="#2D3A4D" stroke-width="1.2" />
      <path d="M 0 124 Q 110 110 186 126 M 272 122 Q 382 112 540 130" fill="none" stroke="#1E2836" stroke-width="1" stroke-dasharray="3,3" />
      <!-- Havana Bay interior water -->
      <path d="M 204 122 L 254 125 Q 274 146 296 160 Q 312 182 290 206 Q 260 226 216 214 Q 182 198 184 170 Q 188 144 204 122 Z" fill="#08131E" stroke="#28425E" stroke-width="1" />
      <!-- Standoff vector -->
      <line x1="226" y1="22" x2="236" y2="112" stroke="#4aa3ff" stroke-width="1.2" stroke-dasharray="4,3" />
      <polygon points="236,116 232,107 240,107" fill="#4aa3ff" />
      <rect x="134" y="14" width="184" height="16" fill="#080E16" stroke="#4aa3ff" stroke-opacity="0.6" stroke-width="0.8" />
      <text x="226" y="25" text-anchor="middle" fill="#9BCBFF" font-family="JetBrains Mono, monospace" font-size="8">F-35 STANDOFF VECTOR (OFFSHORE)</text>
      <!-- Minimal Geo Anchors -->
      <text x="64" y="138" fill="#8C9BB0" font-family="JetBrains Mono, monospace" font-size="8.5" letter-spacing="1">EL MALECÓN</text>
      <text x="236" y="176" text-anchor="middle" fill="#5E8EB8" font-family="JetBrains Mono, monospace" font-size="8.5" letter-spacing="1">HAVANA BAY</text>
      <!-- Target Strike Zone -->
      <circle cx="272" cy="160" r="24" fill="#ff5a5f" fill-opacity="0.14" stroke="#ff5a5f" stroke-width="1.3" stroke-dasharray="4,3" />
      <line x1="265" y1="160" x2="279" y2="160" stroke="#ff5a5f" stroke-width="1" />
      <line x1="272" y1="153" x2="272" y2="167" stroke="#ff5a5f" stroke-width="1" />
      <circle cx="272" cy="160" r="2.6" fill="#ff5a5f" />
      <!-- Clean non-overlapping callout -->
      <line x1="296" y1="160" x2="334" y2="152" stroke="#ff5a5f" stroke-width="1" />
      <rect x="334" y="134" width="194" height="44" fill="#08090D" fill-opacity="0.92" stroke="#ff5a5f" stroke-width="1" />
      <text x="342" y="147" fill="#FFFFFF" font-family="JetBrains Mono, monospace" font-size="8.5" font-weight="bold">PORT OF HAVANA SHIPYARD</text>
      <text x="342" y="159" fill="#ff9a9e" font-family="JetBrains Mono, monospace" font-size="7.8">~4 WAREHOUSES STRUCK · ${esc(dtg)}</text>
      <text x="342" y="171" fill="#E6C987" font-family="JetBrains Mono, monospace" font-size="7.4">SMOKE CONFIRMED · BDA PENDING</text>
      <text x="270" y="268" text-anchor="middle" fill="#8E8E98" font-family="JetBrains Mono, monospace" font-size="7.5">SATELLITE TILES OFFLINE — SCHEMATIC FALLBACK · APPROX. OSINT ZONE</text>
    </svg>
  `;
}

function renderSatelliteInsetShell(d) {
  const sz = getPrimaryStrikeZone(d);
  const hasGeo = Boolean(sz || d.mapFocus);
  if (!hasGeo) return '';

  const centerLat = sz ? sz.lat : (d.mapFocus?.lat ?? 23.142);
  const centerLon = sz ? sz.lon : (d.mapFocus?.lon ?? -82.342);
  const locationSubtitle = sz
    ? `${sz.name.replace(/\s*—\s*Strike Zone$/i, '')} · ${sz.strikeDtg || d.asOfDtg || ''}`
    : `${d.mapFocus?.label || d.id} · ${d.asOfDtg || ''}`;

  return `
    <div id="dossier-sat-wrap" class="dossier-sat-wrap ${_mapExpandedModal ? 'is-expanded-modal' : ''}" data-map-size="${esc(_mapSize)}">
      <!-- Top Control Bar -->
      <div class="px-3 py-1.5 bg-[#080A0E] border-b border-[#1E2430] flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-1.5 min-w-0 font-mono text-[9px] uppercase">
          <span class="px-1.5 py-0.5 border border-[#ff5a5f]/70 bg-[#241013] text-[#ff8a8e] font-semibold">SAT EVENT INSET</span>
          <span class="text-[#C7C7CF] truncate">${esc(locationSubtitle)}</span>
        </div>
        <div class="flex flex-wrap items-center gap-1 shrink-0 font-mono text-[8.5px]">
          <div class="inline-flex border border-[#2A2A32] bg-[#050507]" role="group" aria-label="Satellite inset view">
            <button type="button" data-sat-view="site" class="px-1.5 py-0.5 uppercase ${_mapView === 'site' ? 'bg-[#172330] text-[#E8E8EC] font-semibold' : 'text-[#8E8E98] hover:text-[#E8E8EC]'}">Site</button>
            <button type="button" data-sat-view="theater" class="px-1.5 py-0.5 uppercase border-l border-[#2A2A32] ${_mapView === 'theater' ? 'bg-[#172330] text-[#E8E8EC] font-semibold' : 'text-[#8E8E98] hover:text-[#E8E8EC]'}">Theater</button>
          </div>
          <button type="button" id="dossier-sat-labels-btn" title="Toggle geographic reference labels" class="px-1.5 py-0.5 border ${_mapLabels ? 'border-[#5D7F9E]/70 bg-[#101822] text-[#A9B4DF]' : 'border-[#2A2A32] bg-[#050507] text-[#8E8E98]'} uppercase">Lbl</button>
          <div class="inline-flex border border-[#2A2A32] bg-[#050507]" role="group" aria-label="Map inset height">
            <button type="button" data-sat-size="sm" title="Compact map height" class="px-1.5 py-0.5 ${_mapSize === 'sm' ? 'bg-[#172330] text-[#E8E8EC]' : 'text-[#8E8E98] hover:text-[#E8E8EC]'}">S</button>
            <button type="button" data-sat-size="md" title="Standard map height" class="px-1.5 py-0.5 border-l border-[#2A2A32] ${_mapSize === 'md' ? 'bg-[#172330] text-[#E8E8EC]' : 'text-[#8E8E98] hover:text-[#E8E8EC]'}">M</button>
            <button type="button" data-sat-size="lg" title="Tall map height" class="px-1.5 py-0.5 border-l border-[#2A2A32] ${_mapSize === 'lg' ? 'bg-[#172330] text-[#E8E8EC]' : 'text-[#8E8E98] hover:text-[#E8E8EC]'}">L</button>
          </div>
          <button type="button" id="gen-inset-live-btn" title="Query public adsb.lol and Open Waters AIS transponders inside inset viewport" class="px-1.5 py-0.5 border border-[#43d98a]/60 bg-[#0D1E16] text-[#43d98a] hover:text-[#FFFFFF] uppercase">Live ADS-B / AIS</button>
          <button type="button" id="dossier-sat-expand-btn" title="${_mapExpandedModal ? 'Restore map inset' : 'Enlarge map inset'}" class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[#C7C7CF] hover:border-[#5D7F9E] hover:text-white">${_mapExpandedModal ? '⤡' : '⤢'}</button>
        </div>
      </div>

      <!-- Satellite Map Stage -->
      <div class="dossier-sat-stage ${_mapLabels ? '' : 'dsat-labels-hidden'}">
        <div id="dossier-sat-map-el" class="dossier-sat-map"></div>
        <!-- Minimalist Tactical Corner Reticles -->
        <span class="dsat-hud-corner dsat-hud-tl"></span>
        <span class="dsat-hud-corner dsat-hud-tr"></span>
        <span class="dsat-hud-corner dsat-hud-bl"></span>
        <span class="dsat-hud-corner dsat-hud-br"></span>
        <!-- Top-Right North & Imagery Mode Micro-Tag -->
        <div class="pointer-events-none absolute top-2 right-2 z-[420] flex items-center gap-1.5 font-mono text-[8px] uppercase">
          <span id="dossier-sat-coords" class="px-1.5 py-0.5 bg-[#050609]/85 border border-[#2A3240] text-[#B4BCC8] tabular-nums">${esc(fmtCoord(centerLat, centerLon))}</span>
          <span class="px-1.5 py-0.5 bg-[#050609]/85 border border-[#2A3240] text-[#9EB8D4]">N ↑</span>
        </div>
      </div>

      <!-- Minimal Bottom Event Key, EMCON Badge & GeoMap Launch Bar -->
      <div class="px-3 py-1.5 bg-[#07090D] border-t border-[#1E2430] space-y-1 font-mono text-[8.5px]">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[#8E8E98]">
            <span id="gen-inset-live-status" class="text-[#B4BCC8]">Showing ${(d.nodes || d.markers || []).length} nodes &amp; ${(d.strikeZones || []).length} zones · Solid = Grade A/B · Dashed = Grade C unverified</span>
            <span class="px-1.5 py-0.5 border border-[#f5c542]/60 bg-[#1D1808] text-[#f5c542]" title="Combat aircraft and warships typically disable transponders">EMCON: combat aircraft &amp; warships typically disable transponders</span>
          </div>
          <button type="button" id="dossier-open-cuba-geomap-btn" class="px-2 py-0.5 border border-[#54A47D]/70 bg-[#102019] hover:bg-[#162D23] text-[8.5px] uppercase tracking-wider text-[#54A47D] hover:text-[#E8E8EC] shrink-0">
            Open Full GeoMap →
          </button>
        </div>
      </div>
    </div>
  `;
}

function populateSatelliteLayers(d) {
  if (!_satMap || !_satOverlayGroup || !window.L) return;
  const L = window.L;
  _satOverlayGroup.clearLayers();

  const sz = getPrimaryStrikeZone(d);
  const isSc23 = d.id === 'SC-23';

  if (!isSc23) {
    // Generic multi-node dossier inset (SC-03, SC-13, IRAN-NUC, SC-24/SC-25, etc.)
    if (_mapView === 'site') {
      const sf = d.siteFocus || sz || d.mapFocus;
      if (sf && Number.isFinite(sf.lat) && Number.isFinite(sf.lon)) {
        _satMap.setView([sf.lat, sf.lon], sf.zoom || 9, { animate: false });
      }
    } else if (Array.isArray(d.aoBounds) && d.aoBounds.length === 2) {
      _satMap.fitBounds(d.aoBounds, { padding: [18, 18], animate: false });
    } else if (d.mapFocus && Number.isFinite(d.mapFocus.lat) && Number.isFinite(d.mapFocus.lon)) {
      _satMap.setView([d.mapFocus.lat, d.mapFocus.lon], d.mapFocus.zoom || 5, { animate: false });
    }

    (d.strikeZones || []).forEach(zone => {
      if (!Number.isFinite(zone.lat) || !Number.isFinite(zone.lon)) return;
      const isDash = Boolean(zone.dashed);
      const col = isDash ? '#f5c542' : '#ff5a5f';
      L.circle([zone.lat, zone.lon], {
        radius: Number(zone.radiusMeters) || 15000,
        color: col,
        weight: 1.5,
        dashArray: isDash ? '6 5' : null,
        fillColor: col,
        fillOpacity: isDash ? 0.12 : 0.16,
      })
        .bindPopup(
          `<div class="font-mono text-[10.5px] leading-snug max-w-[250px] space-y-0.5">
            <div class="font-semibold" style="color:${col};">${esc(zone.name)}</div>
            ${zone.detail ? `<div class="text-[#E8E8EC]">${esc(zone.detail)}</div>` : ''}
            ${zone.bdaStatus ? `<div class="text-[#E6C987] text-[9.5px]">${esc(zone.bdaStatus)}</div>` : ''}
            <div class="text-[#9BA3B0] text-[9px]">${esc(zone.precisionLabel || '')}</div>
          </div>`,
          { className: 'gtrax-tm-popup' }
        )
        .addTo(_satOverlayGroup);
    });

    (d.nodes || d.markers || []).forEach(n => {
      if (!Number.isFinite(n.lat) || !Number.isFinite(n.lon)) return;
      const isUnv = n.affiliation === 'unverified';
      const isFr = n.affiliation === 'friendly';
      const col = isUnv ? '#f5c542' : (isFr ? '#4aa3ff' : (n.affiliation === 'neutral' ? '#43d98a' : '#ff5a5f'));
      L.circleMarker([n.lat, n.lon], {
        radius: 5.5,
        color: isUnv ? '#f5c542' : '#050507',
        weight: isUnv ? 2 : 1.3,
        dashArray: isUnv ? '3 2' : null,
        fillColor: col,
        fillOpacity: 0.9,
      })
        .bindPopup(
          `<div class="font-mono text-[10.5px] space-y-0.5 max-w-[250px]">
            <div class="font-semibold" style="color:${col};">${esc(n.id || '')} · ${esc(n.name || '')}</div>
            <div class="text-[#E8E8EC]">${esc(n.role || '')}</div>
            <div class="text-[#9BA3B0] text-[9.5px]">${esc(n.grade || '')}${n.status ? ` · ${esc(n.status)}` : ''}</div>
          </div>`,
          { className: 'gtrax-tm-popup' }
        )
        .addTo(_satOverlayGroup);
    });
    return;
  }

  if (_mapView === 'site' && sz) {
    // High-resolution satellite site view centered on actual event area with clear framing
    const siteCenter = isSc23 ? [23.1425, -82.348] : [sz.lat, sz.lon];
    _satMap.setView(siteCenter, isSc23 ? 13 : 13, { animate: false });

    // Approximate OSINT impact radius ring (clean dashed perimeter, subtle tint)
    L.circle([sz.lat, sz.lon], {
      radius: sz.radiusMeters || 1200,
      color: '#ff5a5f',
      weight: 1.5,
      dashArray: '5, 4',
      fillColor: '#ff5a5f',
      fillOpacity: 0.11,
      interactive: true,
    })
      .bindPopup(
        `<div class="font-mono text-[10px] leading-snug max-w-[230px]">
          <div class="text-[#ff8a8e] font-semibold uppercase">${esc(sz.name)}</div>
          <div class="text-[#E8E8EC] mt-0.5">${esc(sz.detail || '')}</div>
          <div class="text-[#E6C987] text-[9px] mt-1">${esc(sz.bdaStatus || '')}</div>
          <div class="text-[#8E8E98] text-[8.5px] mt-0.5">${esc(sz.precisionLabel || '')}</div>
        </div>`,
        { className: 'gtrax-tm-popup' }
      )
      .addTo(_satOverlayGroup);

    // Subtle crosshair reticle at approximate zone center
    const reticleIcon = L.divIcon({
      className: 'dsat-div-icon',
      iconSize: [22, 22],
      iconAnchor: [11, 11],
      html: `<svg width="22" height="22" viewBox="0 0 22 22"><line x1="2" y1="11" x2="8" y2="11" stroke="#ff5a5f" stroke-width="1.3"/><line x1="14" y1="11" x2="20" y2="11" stroke="#ff5a5f" stroke-width="1.3"/><line x1="11" y1="2" x2="11" y2="8" stroke="#ff5a5f" stroke-width="1.3"/><line x1="11" y1="14" x2="11" y2="20" stroke="#ff5a5f" stroke-width="1.3"/><circle cx="11" cy="11" r="2.2" fill="#ff5a5f"/></svg>`,
    });
    L.marker([sz.lat, sz.lon], { icon: reticleIcon, interactive: false }).addTo(_satOverlayGroup);

    // Compact centered event callout positioned cleanly below the strike ring (well above attribution strip)
    const calloutLatLng = isSc23 ? [23.1322, -82.3415] : [sz.lat - 0.010, sz.lon];
    const calloutTitle = isSc23 ? 'PORT OF HAVANA SHIPYARD' : sz.name.toUpperCase();
    const calloutSub = isSc23 ? '~4 WAREHOUSES · 280700Z DEC 26' : `${sz.strikeDtg || d.asOfDtg || ''}`;
    const calloutBda = isSc23 ? 'SMOKE CONFIRMED · BDA PENDING' : (sz.evidenceGrade || 'PENDING BDA');
    L.polyline([[sz.lat - 0.002, sz.lon], calloutLatLng], {
      color: '#ff5a5f',
      weight: 1,
      opacity: 0.75,
      interactive: false,
    }).addTo(_satOverlayGroup);
    L.marker(calloutLatLng, {
      icon: L.divIcon({
        className: 'dsat-div-icon',
        iconSize: [0, 0],
        iconAnchor: [88, 0],
        html: `<div class="dsat-strike-callout"><span class="dsat-strike-title">${esc(calloutTitle)}</span><span class="dsat-strike-sub">${esc(calloutSub)}</span><span class="dsat-strike-bda">${esc(calloutBda)}</span></div>`,
      }),
      interactive: false,
    }).addTo(_satOverlayGroup);

    if (isSc23) {
      // Schematic offshore standoff approach vector from Florida Straits (well clear of zoom buttons)
      const vecStart = [23.164, -82.352];
      const vecEnd = [23.151, -82.345];
      L.polyline([vecStart, vecEnd], {
        color: '#4aa3ff',
        weight: 1.5,
        dashArray: '4, 4',
        opacity: 0.85,
        interactive: false,
      }).addTo(_satOverlayGroup);
      L.marker(vecEnd, {
        icon: L.divIcon({
          className: 'dsat-div-icon',
          iconSize: [10, 10],
          iconAnchor: [5, 5],
          html: `<svg width="10" height="10" viewBox="0 0 10 10"><polygon points="8,9 1,4 6,1" fill="#4aa3ff"/></svg>`,
        }),
        interactive: false,
      }).addTo(_satOverlayGroup);
      L.marker([23.1615, -82.350], {
        icon: L.divIcon({
          className: 'dsat-div-icon',
          iconSize: [0, 0],
          iconAnchor: [-6, 8],
          html: `<div class="dsat-vector-pill">F-35 STANDOFF (OFFSHORE)</div>`,
        }),
        interactive: false,
      }).addTo(_satOverlayGroup);

      // Minimal geographic landmarks for immediate spatial orientation (non-overlapping)
      const anchors = [
        { lat: 23.1445, lon: -82.369, text: 'EL MALECÓN', ax: 36 },
        { lat: 23.1525, lon: -82.359, text: 'BAY ENTRANCE', ax: 44 },
        { lat: 23.1485, lon: -82.336, text: 'CASABLANCA', ax: 34 },
        { lat: 23.1365, lon: -82.353, text: 'HAVANA BAY', ax: 44 },
      ];
      anchors.forEach(a => {
        L.marker([a.lat, a.lon], {
          icon: L.divIcon({
            className: 'dsat-div-icon',
            iconSize: [0, 0],
            iconAnchor: [a.ax, 8],
            html: `<span class="dsat-geo-anchor">${esc(a.text)}</span>`,
          }),
          interactive: false,
        }).addTo(_satOverlayGroup);
      });
    }
  } else {
    // Theater Satellite View: fit entire Cuba + Florida Straits operational picture cleanly inside viewport
    if (isSc23) {
      _satMap.fitBounds([[18.4, -85.8], [30.2, -73.2]], { padding: [22, 22], animate: false });
    } else {
      _satMap.setView([d.mapFocus?.lat ?? 21.5, d.mapFocus?.lon ?? -79.5], d.mapFocus?.zoom || 6, { animate: false });
    }

    // Airspace restrictions (MUFH FIR polygon & NSGB reserved circle)
    (d.airspaceRestrictions || []).forEach(ar => {
      if (ar.type === 'polygon' && Array.isArray(ar.coords) && ar.coords.length >= 3) {
        L.polygon(ar.coords, {
          color: ar.color || '#ff5a5f',
          weight: 1.4,
          dashArray: '6, 4',
          fillColor: ar.color || '#ff5a5f',
          fillOpacity: 0.06,
        })
          .bindPopup(
            `<div class="font-mono text-[10px] max-w-[230px] leading-snug">
              <div class="text-[#ff8a8e] font-semibold">${esc(ar.name)}</div>
              <div class="text-[#E6C987] text-[9px] mt-0.5">${esc(ar.status || '')} · ${esc(ar.altitude || '')}</div>
              <div class="text-[#C7C7CF] text-[9px] mt-1">${esc(ar.appliesTo || '')}</div>
            </div>`,
            { className: 'gtrax-tm-popup' }
          )
          .addTo(_satOverlayGroup);
        L.marker([20.2, -80.4], {
          icon: L.divIcon({
            className: 'dsat-div-icon',
            iconSize: [0, 0],
            iconAnchor: [68, 8],
            html: `<span class="dsat-theater-pill border-[#ff5a5f]/70 text-[#ff9a9e]">MUFH FIR BAN (${esc(ar.notamId || 'FAA / EASA')})</span>`,
          }),
          interactive: false,
        }).addTo(_satOverlayGroup);
      } else if (ar.type === 'circle' && Number.isFinite(ar.lat) && Number.isFinite(ar.lon)) {
        L.circle([ar.lat, ar.lon], {
          radius: ar.radiusMeters || 22500,
          color: ar.color || '#f5c542',
          weight: 1.3,
          dashArray: '4, 3',
          fillColor: ar.color || '#f5c542',
          fillOpacity: 0.14,
        })
          .bindPopup(
            `<div class="font-mono text-[10px] max-w-[220px] leading-snug">
              <div class="text-[#f5c542] font-semibold">${esc(ar.name)}</div>
              <div class="text-[#C7C7CF] text-[9px] mt-0.5">${esc(ar.appliesTo || '')}</div>
            </div>`,
            { className: 'gtrax-tm-popup' }
          )
          .addTo(_satOverlayGroup);
        L.marker([ar.lat, ar.lon], {
          icon: L.divIcon({
            className: 'dsat-div-icon',
            iconSize: [0, 0],
            iconAnchor: [94, -10],
            html: `<span class="dsat-theater-pill border-[#f5c542]/70 text-[#f5c542]">NSGB ~14 MI NOTAM</span>`,
          }),
          interactive: false,
        }).addTo(_satOverlayGroup);
      }
    });

    // Primary Strike Point
    if (sz) {
      L.circleMarker([sz.lat, sz.lon], {
        radius: 6,
        color: '#ff5a5f',
        weight: 2,
        fillColor: '#ff5a5f',
        fillOpacity: 0.45,
      })
        .bindPopup(`<div class="font-mono text-[10px]"><strong class="text-[#ff8a8e]">${esc(sz.name)}</strong><div class="text-[#C7C7CF] mt-0.5">${esc(sz.detail || '')}</div></div>`, { className: 'gtrax-tm-popup' })
        .addTo(_satOverlayGroup);
      L.marker([sz.lat, sz.lon], {
        icon: L.divIcon({
          className: 'dsat-div-icon',
          iconSize: [0, 0],
          iconAnchor: [48, 22],
          html: `<span class="dsat-theater-pill border-[#ff5a5f] text-white font-semibold">HAVANA STRIKE · ${esc(sz.strikeDtg || '')}</span>`,
        }),
        interactive: false,
      }).addTo(_satOverlayGroup);
    }

    // Minimal key theater markers (USAF Tanker Staging & key ports)
    const keyIds = new Set(['USAF-MACDILL', 'USAF-CECIL', 'CUBA-GTMO']);
    const markers = (d.markers || d.nodes || []).filter(m => keyIds.has(m.id) && Number.isFinite(m.lat) && Number.isFinite(m.lon));
    markers.forEach(m => {
      const isFriendly = m.affiliation === 'friendly';
      const col = isFriendly ? '#4aa3ff' : '#ff5a5f';
      L.circleMarker([m.lat, m.lon], {
        radius: 4.5,
        color: col,
        weight: 1.5,
        fillColor: col,
        fillOpacity: 0.35,
      })
        .bindPopup(`<div class="font-mono text-[10px] max-w-[210px]"><strong style="color:${col}">${esc(m.name)}</strong><div class="text-[#C7C7CF] mt-0.5">${esc(m.role || '')}</div></div>`, { className: 'gtrax-tm-popup' })
        .addTo(_satOverlayGroup);

      if (m.id === 'USAF-MACDILL') {
        L.marker([m.lat, m.lon], {
          icon: L.divIcon({
            className: 'dsat-div-icon',
            iconSize: [0, 0],
            iconAnchor: [-8, 6],
            html: `<span class="dsat-theater-pill border-[#4aa3ff]/70 text-[#9BCBFF]">22 USAF TANKERS (FL)</span>`,
          }),
          interactive: false,
        }).addTo(_satOverlayGroup);
      }
    });
  }
}

function mountSatelliteInset(d) {
  destroySatMap();
  const el = document.getElementById('dossier-sat-map-el');
  if (!el) return;

  if (!window.L) {
    el.innerHTML = renderSatelliteInsetFallbackSvg(d);
    return;
  }

  const L = window.L;
  const sz = getPrimaryStrikeZone(d);
  const lat = sz ? sz.lat : (d.mapFocus?.lat ?? 23.142);
  const lon = sz ? sz.lon : (d.mapFocus?.lon ?? -82.342);

  try {
    _satMap = L.map(el, {
      center: [lat, lon],
      zoom: _mapView === 'site' ? 14 : 5,
      zoomControl: true,
      attributionControl: true,
      scrollWheelZoom: true,
      preferCanvas: false,
    });

    const satTiles = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 18,
        minZoom: 3,
        attribution: 'Imagery © Esri / Maxar / Earthstar',
      }
    );

    let tileErrors = 0;
    satTiles.on('tileerror', () => {
      tileErrors += 1;
      if (tileErrors >= 6 && _satMap) {
        destroySatMap();
        el.innerHTML = renderSatelliteInsetFallbackSvg(d);
      }
    });
    satTiles.addTo(_satMap);

    L.control.scale({ metric: true, imperial: false, maxWidth: 90, position: 'bottomleft' }).addTo(_satMap);

    _satOverlayGroup = L.layerGroup().addTo(_satMap);
    _satLiveGroup = L.layerGroup().addTo(_satMap);
    populateSatelliteLayers(d);

    const liveBtn = document.getElementById('gen-inset-live-btn');
    const statusEl = document.getElementById('gen-inset-live-status');
    if (liveBtn) {
      liveBtn.addEventListener('click', async () => {
        if (!_satLiveGroup || !_satMap) return;
        _satLiveGroup.clearLayers();
        if (statusEl) statusEl.textContent = 'Querying public adsb.lol & Open Waters AIS transponders (EMCON applies)…';
        const b = _satMap.getBounds();
        const c = _satMap.getCenter();
        let acCount = 0;
        let aisCount = 0;
        try {
          const r1 = await fetch(`https://api.adsb.lol/v2/lat/${c.lat.toFixed(2)}/lon/${c.lng.toFixed(2)}/dist/250`, { cache: 'no-store' });
          if (r1.ok) {
            const j = await r1.json();
            (j.ac || []).slice(0, 80).forEach(ac => {
              if (Number.isFinite(ac.lat) && Number.isFinite(ac.lon)) {
                acCount++;
                L.circleMarker([ac.lat, ac.lon], { radius: 3, color: '#00d4ff', fillColor: '#00d4ff', fillOpacity: 0.85, weight: 1 })
                  .bindPopup(`<div class="font-mono text-[10px]">AIR: ${esc(ac.flight || ac.hex || 'ADS-B')} · ${esc(String(ac.alt_baro || ''))}ft</div>`, { className: 'gtrax-tm-popup' })
                  .addTo(_satLiveGroup);
              }
            });
          }
        } catch (_) {}
        try {
          const latS = Math.max(-90, b.getSouth()).toFixed(2);
          const latN = Math.min(90, b.getNorth()).toFixed(2);
          const lonW = Math.max(-180, b.getWest()).toFixed(2);
          const lonE = Math.min(180, b.getEast()).toFixed(2);
          const r2 = await fetch(`https://ais.openwaters.io/v1/vessels?bbox=${latS},${lonW},${latN},${lonE}&max_age=30m`, { cache: 'no-store' });
          if (r2.ok) {
            const g = await r2.json();
            (g.features || []).slice(0, 80).forEach(ft => {
              const coords = ft.geometry?.coordinates;
              if (Array.isArray(coords) && coords.length === 2) {
                aisCount++;
                L.circleMarker([coords[1], coords[0]], { radius: 3, color: '#43d98a', fillColor: '#43d98a', fillOpacity: 0.85, weight: 1 })
                  .bindPopup(`<div class="font-mono text-[10px]">AIS: ${esc(ft.properties?.name || ft.properties?.mmsi || 'Vessel')}</div>`, { className: 'gtrax-tm-popup' })
                  .addTo(_satLiveGroup);
              }
            });
          }
        } catch (_) {}
        if (statusEl) statusEl.textContent = `Live feed snapshot: ${acCount} ADS-B aircraft · ${aisCount} AIS vessels (EMCON: combat aircraft & warships typically disable transponders)`;
      });
    }

    const coordsEl = document.getElementById('dossier-sat-coords');
    _satMap.on('mousemove', ev => {
      if (coordsEl && ev?.latlng) {
        coordsEl.textContent = fmtCoord(ev.latlng.lat, ev.latlng.lng);
      }
    });
    _satMap.on('moveend', () => {
      if (coordsEl && _satMap) {
        const c = _satMap.getCenter();
        coordsEl.textContent = fmtCoord(c.lat, c.lng);
      }
    });

    // Keep Leaflet sized accurately during split-pane drag or container resize
    if (typeof ResizeObserver !== 'undefined') {
      _resizeObserver = new ResizeObserver(() => {
        if (_satMap) _satMap.invalidateSize(false);
      });
      _resizeObserver.observe(el);
    }
    requestAnimationFrame(() => {
      if (_satMap) _satMap.invalidateSize(false);
    });
  } catch (err) {
    console.warn('Dossier satellite inset fallback:', err);
    destroySatMap();
    el.innerHTML = renderSatelliteInsetFallbackSvg(d);
  }
}

function renderCasualtyAndBdaCard(d) {
  const hasCas = Boolean(d.casualtyStatus);
  const isSc23 = d.id === 'SC-23';
  if (!hasCas && !isSc23) return '';

  return `
    <details class="dossier-acc" open>
      <summary>
        <span class="flex flex-wrap items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-wider">
          <span class="text-[#ff8a8e] font-semibold">Casualty &amp; BDA Verification Audit</span>
          ${hasCas ? `<span class="px-1.5 py-0.5 border border-[#ff5a5f]/60 bg-[#241013] text-[#FFFFFF] text-[9px] font-bold">${esc(d.casualtyStatus.headline || '')}</span>` : ''}
          <span class="px-1.5 py-0.5 border border-[#f5c542]/60 bg-[#1D1808] text-[#f5c542] text-[8px]">${esc((hasCas && d.casualtyStatus.evidenceGrade) || 'PENDING BDA (C-3)')}</span>
        </span>
        <span class="dossier-acc-chev">▾</span>
      </summary>
      <div class="px-3.5 pb-3 pt-1 space-y-2 bg-[#06070A] text-[10px] leading-snug">
        ${hasCas ? `
          <div class="border border-[#ff5a5f]/45 bg-[#1B0D10] px-2.5 py-2 flex flex-wrap items-center justify-between gap-2">
            <div class="min-w-0">
              <div class="font-mono text-[8.5px] uppercase tracking-wider text-[#ff8a8e]">Confirmed Casualty Count · ${esc(d.casualtyStatus.asOfDtg || d.asOfDtg || '')}</div>
              <div class="text-xs font-bold text-[#FFFFFF]">${esc(d.casualtyStatus.headline || '')}</div>
              <div class="text-[9.5px] text-[#C7C7CF] mt-0.5">${esc(d.casualtyStatus.source || '')}</div>
            </div>
            <div class="font-mono text-[8px] px-1.5 py-0.5 border border-[#f5c542]/70 bg-[#1D1808] text-[#f5c542] shrink-0">${esc(d.casualtyStatus.banner || 'PENDING INDEPENDENT VERIFICATION')}</div>
          </div>
        ` : ''}

        ${isSc23 ? `
          <div class="grid grid-cols-1 gap-1.5">
            <div class="border-l-2 border-[#4aa3ff] bg-[#0A0C12] px-2.5 py-1.5">
              <strong class="text-[#8BB4D9] font-mono text-[9px] uppercase">U.S. Claim:</strong>
              <span class="text-[#D8DCE6]">4 F-35A (<em>"small-diameter"</em> bombs / 32 PGMs reported); <em>"every single weapon hit / zero defects"</em></span>
              <span class="ml-1 px-1 border border-[#f5c542]/60 bg-[#1D1808] font-mono text-[8px] text-[#f5c542]">Unverified BDA</span>
              <span class="block text-[9px] text-[#8E8E98] mt-0.5">Independent commercial satellite imagery BDA pending.</span>
            </div>
            <div class="border-l-2 border-[#ff5a5f] bg-[#0A0C12] px-2.5 py-1.5">
              <strong class="text-[#ff8a8e] font-mono text-[9px] uppercase">Cuban Claim:</strong>
              <span class="text-[#D8DCE6]"><strong>1 injured · 0 killed reported</strong> (as of <code class="font-mono text-[9px]">281202Z DEC 26</code>, pending independent verification).</span>
            </div>
            <div class="border-l-2 border-[#9E7A38] bg-[#0A0C12] px-2.5 py-1.5">
              <strong class="text-[#E6C987] font-mono text-[9px] uppercase">Workshop-vs-Fleet Caveat:</strong>
              <span class="text-[#D8DCE6]"><code class="font-mono text-[9px]">@deptofwar</code> slides 1–4/4 consistent with prototype/target craft; operational range remains unverified.</span>
            </div>
            <div class="text-[9px] text-[#8E8E98] pt-1 border-t border-[#1E1E24] font-mono">
              <strong class="text-[#B4BCC8]">Context:</strong> MUFH ban (<code>KICZ A0059/26</code>) · <code>EASA CZIB-2026-10</code> · ESB-4 Dec 24 sighting (~12 km off Cuba, historical) · 22 tankers (MacDill/Cecil) + 3 HC-130J (Moody → FL Keys).
            </div>
          </div>
        ` : ''}
      </div>
    </details>
  `;
}

function renderIntelAccordions(d) {
  const parts = [];

  if ((d.strikeTimeline || []).length) {
    const timelineTitle = d.id === 'SC-23'
      ? `Dec 28 Strike DTG Timeline (${d.strikeTimeline.length} events · incl. 281900Z FAA expiry)`
      : `Target &amp; Event Ledger (${d.strikeTimeline.length} documented events)`;
    parts.push(`
      <details class="dossier-acc">
        <summary>
          <span class="font-mono text-[9.5px] uppercase tracking-wider text-[#00d4ff] font-semibold">${timelineTitle}</span>
          <span class="dossier-acc-chev">▾</span>
        </summary>
        <div class="px-3.5 pb-3 pt-1 space-y-2 bg-[#06070A]">
          ${d.strikeTimeline.map(ev => `
            <div class="border-l-2 border-[#ff5a5f]/70 pl-2.5 text-[10px] leading-snug">
              <div class="flex flex-wrap items-center gap-1.5 font-mono text-[8.5px]">
                <strong class="text-[#E6C987]">${esc(ev.dtg)}</strong>
                <span class="px-1 border border-[#2A2A32] bg-[#0D0D10] text-[#43d98a]">${esc(ev.admiralty || '')}</span>
                <span class="text-[#8E8E98]">${esc(ev.grade || '')}</span>
              </div>
              <div class="text-[#E8E8EC]/90 mt-0.5">${esc(ev.event)}</div>
              ${ev.sources ? `<div class="text-[8.5px] font-mono text-[#5E5E68] mt-0.5">Sources: ${esc(ev.sources)}</div>` : ''}
            </div>
          `).join('')}
        </div>
      </details>
    `);
  }

  if (d.costAndPrimes) {
    parts.push(`
      <details class="dossier-acc" open>
        <summary>
          <span class="font-mono text-[9.5px] uppercase tracking-wider text-[#f5c542] font-semibold">Total Cost &amp; Prime Contractor Exposure Tally (Public Estimates)</span>
          <span class="dossier-acc-chev">▾</span>
        </summary>
        <div class="px-3.5 pb-3 pt-1 space-y-2 bg-[#06070A] text-[10.5px]">
          <div class="text-[#9BA3B0]">${esc(d.costAndPrimes.disclaimer || '')}</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            ${(d.costAndPrimes.costs || []).map(c => `<div class="bg-[#0D0D10] border border-[#1E1E24] p-2"><div class="text-[#9BA3B0] text-[9.5px]">${esc(c.item)}</div><div class="text-[#E8E8EC] font-semibold">${esc(c.value)}</div></div>`).join('')}
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
            ${(d.costAndPrimes.primes || []).map(p => `<div class="bg-[#0D0D10] border border-[#1E1E24] px-2 py-1.5"><strong class="text-[#A9B4DF]">${esc(p.company)}:</strong> <span class="text-[#C7C7CF]">${esc(p.association)}</span></div>`).join('')}
          </div>
        </div>
      </details>
    `);
  }

  if (d.orderOfBattle) {
    parts.push(`
      <details class="dossier-acc">
        <summary>
          <span class="font-mono text-[9.5px] uppercase tracking-wider text-[#A9B4DF] font-semibold">Strike Package, Weapons &amp; Units (OSINT Order of Battle)</span>
          <span class="dossier-acc-chev">▾</span>
        </summary>
        <div class="px-3.5 pb-3 pt-1 space-y-2.5 bg-[#06070A] text-[10px]">
          <div class="text-[#00d4ff] font-mono text-[9px]">${esc(d.orderOfBattle.summaryLine || '')}</div>
          <div>
            <div class="font-mono text-[8.5px] text-[#8E8E98] uppercase mb-1">Command &amp; Units</div>
            <div class="space-y-1">
              ${(d.orderOfBattle.commandAndUnits || []).map(x => `<div class="text-[#E8E8EC]/90"><strong class="text-[#C7C7CF]">${esc(x.role)}:</strong> ${esc(x.entity)} <span class="text-[#6E7685]">(${esc(x.status)})</span></div>`).join('')}
            </div>
          </div>
          <div>
            <div class="font-mono text-[8.5px] text-[#8E8E98] uppercase mb-1">Aircraft &amp; Enablers</div>
            <div class="space-y-1">
              ${(d.orderOfBattle.aircraftAndEnablers || []).map(x => `<div class="text-[#E8E8EC]/90"><strong class="text-[#C7C7CF]">${esc(x.platform)}:</strong> ${esc(x.detail)}</div>`).join('')}
            </div>
          </div>
          <div>
            <div class="font-mono text-[8.5px] text-[#8E8E98] uppercase mb-1">Weapons / Munitions</div>
            <div class="space-y-1">
              ${(d.orderOfBattle.weaponsAndMunitions || []).map(x => `<div class="text-[#E8E8EC]/90"><strong class="text-[#f5c542]">${esc(x.item)}:</strong> ${esc(x.detail)}</div>`).join('')}
            </div>
          </div>
        </div>
      </details>
    `);
  }

  if (d.publicResponseDynamic) {
    parts.push(`
      <details class="dossier-acc">
        <summary>
          <span class="font-mono text-[9.5px] uppercase tracking-wider text-[#43d98a] font-semibold">Public Response Dynamic (4-Lane · ARC-060)</span>
          <span class="dossier-acc-chev">▾</span>
        </summary>
        <div class="px-3.5 pb-3 pt-1 space-y-2 bg-[#06070A] text-[10px]">
          <div><strong class="text-[#A9B4DF] font-mono text-[8.5px]">1. OFFICIAL STATEMENTS:</strong> ${(d.publicResponseDynamic.officialStatements || []).map(x => `<div class="text-[#E8E8EC]/90 mt-0.5">• ${esc(x)}</div>`).join('')}</div>
          ${d.publicResponseDynamic.verifiedPolling ? `<div><strong class="text-[#00d4ff] font-mono text-[8.5px]">2. VERIFIED POLLING:</strong> <span class="text-[#E8E8EC]/90">${esc(d.publicResponseDynamic.verifiedPolling.source)} — ${esc(d.publicResponseDynamic.verifiedPolling.findings)}</span> <span class="text-[#f5c542] text-[8.5px]">(${esc(d.publicResponseDynamic.verifiedPolling.scopeDisclaimer)})</span></div>` : ''}
          <div><strong class="text-[#7ee8b2] font-mono text-[8.5px]">3. OBSERVED CROWD EVENTS:</strong> ${(d.publicResponseDynamic.observedCrowdEvents || []).map(x => `<div class="text-[#E8E8EC]/90 mt-0.5">• ${esc(x)}</div>`).join('')}</div>
          <div><strong class="text-[#E6C987] font-mono text-[8.5px]">4. MOBILIZATION &amp; CONSULAR:</strong> ${(d.publicResponseDynamic.mobilizationAndConsular || []).map(x => `<div class="text-[#E8E8EC]/90 mt-0.5">• ${esc(x)}</div>`).join('')}</div>
          ${(d.publicResponseDynamic.unverifiedClaimsFlagged || []).length ? `<div class="pt-1.5 border-t border-[#1E1E24]"><strong class="text-[#ff8a8e] font-mono text-[8.5px]">UNVERIFIED / REJECTED CLAIMS:</strong> ${d.publicResponseDynamic.unverifiedClaimsFlagged.map(x => `<div class="text-[#C7C7CF] text-[9px] mt-0.5">⚠ ${esc(x)}</div>`).join('')}</div>` : ''}
        </div>
      </details>
    `);
  }

  if (d.aarCalibration) {
    parts.push(`
      <details class="dossier-acc">
        <summary>
          <span class="font-mono text-[9.5px] uppercase tracking-wider text-[#f5c542] font-semibold">AAR Calibration (Rung 1/2 · Tanker Weight · Airlines)</span>
          <span class="dossier-acc-chev">▾</span>
        </summary>
        <div class="px-3.5 pb-3 pt-1 space-y-2 bg-[#06070A] text-[10px] text-[#E8E8EC]/90">
          <div><strong class="text-[#43d98a]">${esc(d.aarCalibration.escalationLadder?.rung1 || '')}</strong></div>
          <div><span class="text-[#8E8E98]">${esc(d.aarCalibration.escalationLadder?.rung2 || '')}</span></div>
          <div><strong class="text-[#00d4ff]">${esc(d.aarCalibration.stagingWeightIndicator?.label || '')}:</strong> <span class="text-[#f5c542]">${esc(d.aarCalibration.stagingWeightIndicator?.status || '')}</span> — ${esc(d.aarCalibration.stagingWeightIndicator?.note || '')}</div>
          <div><strong class="text-[#A9B4DF]">Airline / Sector Exposure (${esc((d.aarCalibration.airlineAndSectorExposure?.carriers || []).join(', '))}):</strong> ${esc(d.aarCalibration.airlineAndSectorExposure?.note || '')}</div>
        </div>
      </details>
    `);
  }

  if ((d.keySignals || []).length) {
    parts.push(`
      <details class="dossier-acc">
        <summary>
          <span class="font-mono text-[9.5px] uppercase tracking-wider text-[#C7C7CF] font-semibold">Key Verified Signals &amp; Evidence Grades (${d.keySignals.length})</span>
          <span class="dossier-acc-chev">▾</span>
        </summary>
        <div class="px-3.5 pb-3 pt-1.5 bg-[#06070A] flex flex-wrap gap-1.5">
          ${d.keySignals.map(sig => {
            const isUnv = /unverified/i.test(sig.grade || '');
            return `<button type="button" data-sig-tab="${esc(sig.tab || 'defenseTerrain')}" class="text-left px-2 py-1 border text-[9.5px] font-mono leading-snug ${isUnv ? 'border-[#9E7A38]/60 bg-[#221B10] text-[#E6C987]' : 'border-[#2A2A32] bg-[#0D0D10] text-[#C7C7CF] hover:border-[#5D7F9E] hover:text-white'}">${esc(sig.signal)} <span class="text-[#6E7685]">[${esc(sig.admiralty)}]</span></button>`;
          }).join('')}
        </div>
      </details>
    `);
  }

  return parts.join('');
}

function getTabDefs(d) {
  return [
    ['defenseTerrain', d.tabs?.defenseTerrain?.label || 'Defense & Terrain'],
    ['narrativeFraming', d.tabs?.narrativeFraming?.label || 'Narrative & Framing'],
    ['marketsTickers', d.tabs?.marketsTickers?.label || 'Markets & Tickers'],
    ['contingencies', d.tabs?.contingencies?.label || 'Doctrinal Contingencies'],
  ];
}

function updateRightTabPane() {
  if (!_activeDossier) return;
  const d = _activeDossier;
  const tabBar = document.getElementById('dossier-tab-bar');
  const echBar = document.getElementById('dossier-echelon-bar');
  const body = document.getElementById('dossier-tab-body');
  if (!tabBar || !echBar || !body) return;

  tabBar.innerHTML = getTabDefs(d).map(([k, lbl]) => `
    <button type="button" role="tab" aria-selected="${_activeTab === k}" data-dossier-tab="${k}" class="px-3 py-2 font-mono text-[10px] uppercase tracking-wider whitespace-nowrap border-b-2 ${_activeTab === k ? 'border-[#5D7F9E] text-[#FFFFFF] bg-[#0D0D10] font-semibold' : 'border-transparent text-[#8E8E98] hover:text-[#E8E8EC]'}">${esc(lbl)}</button>
  `).join('');

  echBar.innerHTML = [
    ['all', 'ALL'],
    ['strategic', 'STRAT'],
    ['operational', 'OPS'],
    ['ground', 'GND'],
  ].map(([k, lbl]) => `
    <button type="button" data-echelon="${k}" aria-pressed="${_activeEchelon === k}" class="px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider border ${_activeEchelon === k ? 'border-[#C2994A] bg-[#221B10] text-[#E6C987] font-semibold' : 'border-[#2A2A32] bg-[#0D0D10] text-[#8E8E98] hover:text-[#E8E8EC]'}">${lbl}</button>
  `).join('');

  body.innerHTML = renderTabContent(d, _activeTab);
  body.scrollTop = 0;

  tabBar.querySelectorAll('[data-dossier-tab]').forEach(btn => btn.addEventListener('click', () => {
    _activeTab = btn.dataset.dossierTab || 'defenseTerrain';
    updateRightTabPane();
  }));
  echBar.querySelectorAll('[data-echelon]').forEach(btn => btn.addEventListener('click', () => {
    _activeEchelon = btn.dataset.echelon || 'all';
    updateRightTabPane();
  }));
}

function bindSplitterDrag() {
  const resizer = document.getElementById('dossier-resizer');
  const workspace = document.getElementById('dossier-workspace');
  if (!resizer || !workspace) return;

  let dragging = false;
  const onMove = ev => {
    if (!dragging) return;
    const clientX = ev.touches ? ev.touches[0].clientX : ev.clientX;
    const rect = workspace.getBoundingClientRect();
    if (!rect.width) return;
    const pct = Math.round(((clientX - rect.left) / rect.width) * 100);
    _leftPct = Math.min(66, Math.max(30, pct));
    workspace.style.setProperty('--dossier-left-pct', `${_leftPct}%`);
    if (_satMap) _satMap.invalidateSize(false);
  };
  const onUp = () => {
    if (!dragging) return;
    dragging = false;
    resizer.classList.remove('is-dragging');
    savePref(LS_SPLIT_KEY, _leftPct);
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
    window.removeEventListener('touchmove', onMove);
    window.removeEventListener('touchend', onUp);
    if (_satMap) _satMap.invalidateSize(false);
  };

  resizer.addEventListener('mousedown', ev => {
    ev.preventDefault();
    dragging = true;
    resizer.classList.add('is-dragging');
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  });
  resizer.addEventListener('touchstart', () => {
    dragging = true;
    resizer.classList.add('is-dragging');
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onUp);
  }, { passive: true });
  resizer.addEventListener('dblclick', () => {
    _leftPct = 46;
    workspace.style.setProperty('--dossier-left-pct', `${_leftPct}%`);
    savePref(LS_SPLIT_KEY, _leftPct);
    if (_satMap) _satMap.invalidateSize(false);
  });
}

function renderActiveDrawer() {
  if (!_activeDossier) return;
  const d = _activeDossier;
  const root = getOrCreateDrawerRoot();
  destroySatMap();

  root.innerHTML = `
    <div id="dossier-backdrop" class="dossier-backdrop"></div>
    <aside id="dossier-shell" role="dialog" aria-modal="true" aria-label="${esc(d.id)} Scenario Dossier" class="dossier-shell dossier-shell--${esc(_windowSize)}">
      <!-- Compact High-Signal Header -->
      <div class="px-4 py-2.5 border-b border-[#1E1E24] bg-[#08080A] shrink-0 space-y-1.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-1.5 min-w-0">
            <span class="px-1.5 py-0.5 border border-[#43d98a]/60 bg-[#0D1E16] font-mono text-[9px] text-[#43d98a] font-semibold tracking-wider">UNCLASSIFIED // OSINT</span>
            <span class="px-1.5 py-0.5 border border-[#5D7F9E] bg-[#1B1D29] font-mono text-[10px] text-[#A9B4DF] font-semibold">${esc(d.id)} DOSSIER</span>
            <span class="hidden sm:inline-block px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] font-mono text-[9px] text-[#8E8E98]">2525D/E · JP 5-0 / JP 2-01.3</span>
            <span class="font-mono text-[9px] text-[#8E8E98] truncate">Grade ${esc(d.admiralty || '')} · As of ${esc(d.asOfDtg || '')}</span>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <div class="hidden sm:inline-flex border border-[#2A2A32] bg-[#050507] font-mono text-[9px] uppercase" role="group" aria-label="Dossier popup size">
              <button type="button" data-dossier-size="compact" title="Compact drawer" class="px-2 py-1 ${_windowSize === 'compact' ? 'bg-[#172330] text-white font-semibold' : 'text-[#8E8E98] hover:text-[#E8E8EC]'}">Compact</button>
              <button type="button" data-dossier-size="wide" title="Wide workspace modal" class="px-2 py-1 border-l border-[#2A2A32] ${_windowSize === 'wide' ? 'bg-[#172330] text-white font-semibold' : 'text-[#8E8E98] hover:text-[#E8E8EC]'}">Wide</button>
              <button type="button" data-dossier-size="full" title="Full viewport workspace" class="px-2 py-1 border-l border-[#2A2A32] ${_windowSize === 'full' ? 'bg-[#172330] text-white font-semibold' : 'text-[#8E8E98] hover:text-[#E8E8EC]'}">Full</button>
            </div>
            <button type="button" id="dossier-focus-map-btn" class="px-2 py-1 border border-[#54A47D]/60 bg-[#102019] font-mono text-[9.5px] text-[#54A47D] hover:text-[#E8E8EC]">Focus Map ⌖</button>
            <button type="button" id="dossier-close-btn" class="px-2.5 py-1 border border-[#2A2A32] bg-[#0D0D10] font-mono text-xs text-[#8E8E98] hover:text-[#E8E8EC]" aria-label="Close dossier">&times;</button>
          </div>
        </div>

        <div class="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
          <h2 class="text-sm sm:text-[15px] font-semibold text-[#E8E8EC] leading-snug">${esc(d.title)}</h2>
          ${d.evidenceGrade ? `<span class="font-mono text-[8.5px] text-[#54A47D] shrink-0">${esc(d.evidenceGrade)}</span>` : ''}
        </div>

        ${d.summary ? `
          <div class="flex items-start gap-2">
            <p id="dossier-summary-text" class="text-[11px] text-[#B8BCC8] leading-snug flex-1 ${_summaryExpanded ? '' : 'dossier-summary-clamped'}">${esc(d.summary)}</p>
            <button type="button" id="dossier-summary-toggle" class="font-mono text-[8.5px] uppercase text-[#5D7F9E] hover:text-[#A9B4DF] shrink-0 pt-0.5">${_summaryExpanded ? 'Less' : 'More'}</button>
          </div>
        ` : ''}
      </div>

      <!-- Main Workspace (Resizable 2-Column on Desktop Wide/Full; Unified Flow on Compact/Mobile) -->
      <div id="dossier-workspace" class="dossier-workspace thin-scroll" style="--dossier-left-pct: ${_leftPct}%;">
        <!-- LEFT PANE: Satellite Event Inset + BDA Audit + Collapsible Intel Modules -->
        <section id="dossier-left-pane" class="dossier-left-pane thin-scroll bg-[#06070A]" aria-label="Operational picture and event intelligence">
          <div class="p-3 border-b border-[#1E1E24] bg-[#050609]">
            ${renderSatelliteInsetShell(d)}
          </div>

          <div class="px-3.5 py-1.5 border-b border-[#1E1E24] bg-[#08090D] flex items-center justify-between gap-2 font-mono text-[8.5px] uppercase tracking-wider text-[#6E7685]">
            <span>Event Brief &amp; Supporting Modules</span>
            <div class="inline-flex items-center gap-1.5">
              <button type="button" id="dossier-acc-expand-all" class="px-1.5 py-0.5 border border-[#222630] bg-[#0D0D10] text-[#8E8E98] hover:text-[#E8E8EC]">Expand All</button>
              <button type="button" id="dossier-acc-collapse-all" class="px-1.5 py-0.5 border border-[#222630] bg-[#0D0D10] text-[#8E8E98] hover:text-[#E8E8EC]">Collapse</button>
            </div>
          </div>

          <div id="dossier-acc-list">
            ${renderCasualtyAndBdaCard(d)}
            ${renderIntelAccordions(d)}
          </div>
        </section>

        <!-- DRAGGABLE VERTICAL SPLITTER (Desktop Wide/Full) -->
        <div id="dossier-resizer" class="dossier-resizer" title="Drag to resize panes (double-click to reset)" role="separator" aria-orientation="vertical"></div>

        <!-- RIGHT PANE: Full-Height Tabbed Analysis & Contingencies -->
        <section id="dossier-right-pane" class="dossier-right-pane bg-[#050507]" aria-label="Analytical dossier tabs">
          <div class="border-b border-[#1E1E24] bg-[#08080A] px-3 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div id="dossier-tab-bar" class="flex items-center gap-0.5 overflow-x-auto no-scrollbar" role="tablist"></div>
            <div class="flex items-center gap-1.5 py-1.5 shrink-0">
              <span class="font-mono text-[8.5px] uppercase text-[#6E7685]">Echelon:</span>
              <div id="dossier-echelon-bar" class="inline-flex items-center gap-1" role="group" aria-label="Echelon clarity filter"></div>
            </div>
          </div>

          <div id="dossier-tab-body" class="dossier-tab-scroll flex-1 overflow-y-auto thin-scroll p-3.5 sm:p-4"></div>
        </section>
      </div>

      <!-- Compact Unified Footer (Legend + Unclassified Disclaimer) -->
      <div class="px-4 py-1.5 border-t border-[#1E1E24] bg-[#08080A] shrink-0 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 font-mono text-[8.5px] text-[#6E7685]">
        <div class="flex flex-wrap items-center gap-x-3 gap-y-0.5">
          <span><span class="inline-block w-2 h-2 border border-[#4aa3ff] bg-[#4aa3ff]/20 mr-1 align-middle"></span>Friendly (US)</span>
          <span><span class="inline-block w-2 h-2 rotate-45 border border-[#ff5a5f] bg-[#ff5a5f]/20 mr-1 align-middle"></span>Target Infra</span>
          <span><span class="inline-block w-2 h-2 border border-[#43d98a] bg-[#43d98a]/20 mr-1 align-middle"></span>Neutral / SLOC</span>
          <span><span class="inline-block w-2 h-2 border border-dashed border-[#f5c542] bg-[#f5c542]/20 mr-1 align-middle"></span>Unverified</span>
        </div>
        ${d.disclaimer ? `<span class="text-[#5E5E68] truncate max-w-full" title="${esc(d.disclaimer)}">${esc(d.disclaimer)}</span>` : ''}
      </div>
    </aside>
  `;

  // Populate right pane tabs & mount live satellite map
  updateRightTabPane();
  mountSatelliteInset(d);
  bindSplitterDrag();

  // Bind core shell controls
  document.getElementById('dossier-backdrop')?.addEventListener('click', closeScenarioDossier);
  document.getElementById('dossier-close-btn')?.addEventListener('click', closeScenarioDossier);
  document.getElementById('dossier-focus-map-btn')?.addEventListener('click', () => {
    closeScenarioDossier();
    if (window.__gtraxFocusScenarioMap) window.__gtraxFocusScenarioMap(d.id);
  });
  document.getElementById('dossier-open-cuba-geomap-btn')?.addEventListener('click', () => {
    closeScenarioDossier();
    if (window.__gtraxFocusScenarioMap) window.__gtraxFocusScenarioMap(d.id);
  });

  // Summary expand/collapse
  document.getElementById('dossier-summary-toggle')?.addEventListener('click', () => {
    _summaryExpanded = !_summaryExpanded;
    const p = document.getElementById('dossier-summary-text');
    const b = document.getElementById('dossier-summary-toggle');
    if (p) p.classList.toggle('dossier-summary-clamped', !_summaryExpanded);
    if (b) b.textContent = _summaryExpanded ? 'Less' : 'More';
  });

  // Window size switcher (Compact / Wide / Full)
  root.querySelectorAll('[data-dossier-size]').forEach(btn => btn.addEventListener('click', () => {
    const next = btn.dataset.dossierSize;
    if (!next || next === _windowSize) return;
    _windowSize = next;
    savePref(LS_SIZE_KEY, _windowSize);
    renderActiveDrawer();
  }));

  // Satellite map view toggle (Site / Theater) — updates layers in-place without reloading tiles
  root.querySelectorAll('[data-sat-view]').forEach(btn => btn.addEventListener('click', () => {
    const next = btn.dataset.satView;
    if (!next || next === _mapView) return;
    _mapView = next;
    root.querySelectorAll('[data-sat-view]').forEach(b => {
      const active = b.dataset.satView === _mapView;
      b.className = `px-1.5 py-0.5 uppercase ${b.dataset.satView === 'theater' ? 'border-l border-[#2A2A32] ' : ''}${active ? 'bg-[#172330] text-[#E8E8EC] font-semibold' : 'text-[#8E8E98] hover:text-[#E8E8EC]'}`;
    });
    populateSatelliteLayers(d);
  }));

  // Satellite map labels toggle
  document.getElementById('dossier-sat-labels-btn')?.addEventListener('click', ev => {
    _mapLabels = !_mapLabels;
    const stage = document.querySelector('#dossier-sat-wrap .dossier-sat-stage');
    if (stage) stage.classList.toggle('dsat-labels-hidden', !_mapLabels);
    const btn = ev.currentTarget;
    btn.className = `px-1.5 py-0.5 border uppercase ${_mapLabels ? 'border-[#5D7F9E]/70 bg-[#101822] text-[#A9B4DF]' : 'border-[#2A2A32] bg-[#050507] text-[#8E8E98]'}`;
  });

  // Satellite map height presets (S / M / L) — updates live without destroying map
  root.querySelectorAll('[data-sat-size]').forEach(btn => btn.addEventListener('click', () => {
    const next = btn.dataset.satSize;
    if (!next) return;
    _mapSize = next;
    savePref(LS_MAP_SIZE_KEY, _mapSize);
    const wrap = document.getElementById('dossier-sat-wrap');
    if (wrap) wrap.setAttribute('data-map-size', _mapSize);
    root.querySelectorAll('[data-sat-size]').forEach(b => {
      const active = b.dataset.satSize === _mapSize;
      b.className = `px-1.5 py-0.5 ${b.dataset.satSize !== 'sm' ? 'border-l border-[#2A2A32] ' : ''}${active ? 'bg-[#172330] text-[#E8E8EC]' : 'text-[#8E8E98] hover:text-[#E8E8EC]'}`;
    });
    requestAnimationFrame(() => { if (_satMap) _satMap.invalidateSize(false); });
  }));

  // Satellite map fullscreen expand/restore
  document.getElementById('dossier-sat-expand-btn')?.addEventListener('click', ev => {
    _mapExpandedModal = !_mapExpandedModal;
    const wrap = document.getElementById('dossier-sat-wrap');
    if (wrap) wrap.classList.toggle('is-expanded-modal', _mapExpandedModal);
    ev.currentTarget.textContent = _mapExpandedModal ? '⤡' : '⤢';
    ev.currentTarget.title = _mapExpandedModal ? 'Restore map inset' : 'Enlarge map inset';
    requestAnimationFrame(() => { if (_satMap) _satMap.invalidateSize(false); });
  });

  // Expand/Collapse all accordions
  document.getElementById('dossier-acc-expand-all')?.addEventListener('click', () => {
    document.querySelectorAll('#dossier-acc-list details.dossier-acc').forEach(el => { el.open = true; });
  });
  document.getElementById('dossier-acc-collapse-all')?.addEventListener('click', () => {
    document.querySelectorAll('#dossier-acc-list details.dossier-acc').forEach(el => { el.open = false; });
  });

  // Clicking a Verified Signal chip jumps directly to its analytical tab (no map flicker)
  root.querySelectorAll('[data-sig-tab]').forEach(btn => btn.addEventListener('click', () => {
    _activeTab = btn.dataset.sigTab || 'defenseTerrain';
    updateRightTabPane();
    if (_windowSize === 'compact') {
      document.getElementById('dossier-right-pane')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }));

  if (!_escBound) {
    _escBound = true;
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || !_activeDossier) return;
      if (_mapExpandedModal) {
        _mapExpandedModal = false;
        const wrap = document.getElementById('dossier-sat-wrap');
        const btn = document.getElementById('dossier-sat-expand-btn');
        if (wrap) wrap.classList.remove('is-expanded-modal');
        if (btn) btn.textContent = '⤢';
        requestAnimationFrame(() => { if (_satMap) _satMap.invalidateSize(false); });
      } else {
        closeScenarioDossier();
      }
    });
  }
}

export async function openScenarioDossier(scId, tabKey = 'defenseTerrain', explicitFile = '') {
  try {
    const data = await fetchDossier(scId, explicitFile);
    if (!data) return;
    _activeDossier = data;
    _activeTab = data.tabs?.[tabKey] ? tabKey : 'defenseTerrain';
    _mapView = (data.id === 'SC-23' && getPrimaryStrikeZone(data)) ? 'site' : 'theater';
    _mapExpandedModal = false;
    renderActiveDrawer();
  } catch (err) {
    console.error('Failed to load scenario dossier:', err);
  }
}

window.__gtraxOpenDossier = openScenarioDossier;
