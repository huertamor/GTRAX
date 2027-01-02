// GTRAX v2.54 — Reusable Scenario-as-Entrypoint Dossier Loader & Slide-Over Tabbed Drawer
// Any SC-* scenario plugs in automatically by adding data/dossiers/<file>.json + an entry in index.json (or snapshot dossierFile).
import { esc } from './utils.js?v=3.0b11';

let _manifestPromise = null;
let _manifest = null;
const _dossierCache = new Map();
let _activeDossier = null;
let _activeTab = 'defenseTerrain';
let _activeEchelon = 'all'; // 'all' | 'strategic' | 'operational' | 'ground'
let _escBound = false;

export async function loadDossierManifest() {
  if (_manifest) return _manifest;
  if (!_manifestPromise) {
    _manifestPromise = fetch('./data/dossiers/index.json?v=3.0b11', { cache: 'no-store' })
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
  const resp = await fetch(`./data/dossiers/${encodeURIComponent(file)}?v=3.0b11`, { cache: 'no-store' });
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

export function closeScenarioDossier() {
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
    const col = e === 'strategic' ? 'border-[#A9B4DF]/50 text-[#A9B4DF]' : (e === 'operational' ? 'border-[#54A47D]/50 text-[#54A47D]' : 'border-[#C2994A]/50 text-[#C2994A]');
    return `<span class="font-mono text-[8px] px-1 py-0.2 border ${col} bg-[#050507]">${lbl}</span>`;
  }).join(' ');
}

function renderTabContent(d, tabKey) {
  const tabs = d.tabs || {};
  if (tabKey === 'defenseTerrain') {
    const t = tabs.defenseTerrain || {};
    return `
      <div class="space-y-3">
        <div class="border border-[#1E1E24] bg-[#08080A] p-3 text-xs text-[#E8E8EC] leading-relaxed">${esc(t.netBalance || '')}</div>
        <div class="space-y-2">
          ${(t.metrics || []).filter(matchesEchelon).map(m => `
            <div class="border border-[#1E1E24] bg-[#0D0D10] p-2.5 flex flex-col gap-1">
              <div class="flex items-center justify-between gap-2">
                <span class="font-mono text-[10px] uppercase tracking-wider text-[#A9B4DF] font-semibold">${esc(m.item)}</span>
                <span class="flex items-center gap-1">${echelonBadges(m)}<span class="font-mono text-[9px] px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[#54A47D]">${esc(m.grade)}</span></span>
              </div>
              <div class="text-[11px] text-[#C7C7CF] leading-snug">${esc(m.detail)}</div>
            </div>
          `).join('')}
        </div>
        ${t.caveat ? `<div class="text-[10px] font-mono text-[#8E8E98] border-t border-[#1E1E24] pt-2">${esc(t.caveat)}</div>` : ''}
      </div>
    `;
  }
  if (tabKey === 'narrativeFraming') {
    const t = tabs.narrativeFraming || {};
    return `
      <div class="space-y-3">
        <div>
          <div class="font-mono text-[10px] uppercase tracking-wider text-[#E8E8EC] font-semibold mb-1.5">3-Tier Sourcing &amp; Framing Rule (ARC-050)</div>
          <div class="space-y-1.5">
            ${(t.sourcingRule || []).filter(matchesEchelon).map(s => `
              <div class="border border-[#1E1E24] bg-[#08080A] p-2.5">
                <div class="flex flex-wrap items-center justify-between gap-1 mb-0.5">
                  <span class="font-mono text-[10px] text-[#A9B4DF] font-semibold">${esc(s.tier)}</span>
                  <span class="font-mono text-[9px] text-[#5E5E68]">${esc(s.role)}</span>
                </div>
                <div class="text-[11px] text-[#C7C7CF] leading-snug">${esc(s.assessment)}</div>
              </div>
            `).join('')}
          </div>
        </div>
        <div>
          <div class="font-mono text-[10px] uppercase tracking-wider text-[#E8E8EC] font-semibold mb-1.5">4-Check Propaganda &amp; Narrative-Coordination Lens (ARC-051)</div>
          <div class="overflow-x-auto border border-[#1E1E24]">
            <table class="w-full text-left text-[10px]">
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
        ${(t.groundIndicators || []).filter(matchesEchelon).length ? `
          <div>
            <div class="font-mono text-[10px] uppercase tracking-wider text-[#C2994A] font-semibold mb-1.5">Ground-Level Observable Indicators (vs. Macro Headlines)</div>
            <div class="space-y-1.5">
              ${(t.groundIndicators || []).filter(matchesEchelon).map(gi => `
                <div class="border border-[#1E1E24] bg-[#0D0D10] p-2">
                  <div class="flex flex-wrap items-center justify-between gap-1 mb-0.5">
                    <span class="font-mono text-[10px] text-[#E8E8EC] font-semibold">${esc(gi.indicator)}</span>
                    <span class="flex items-center gap-1">${echelonBadges(gi)}<span class="font-mono text-[9px] text-[#54A47D]">${esc(gi.grade)}</span></span>
                  </div>
                  <div class="text-[10px] text-[#C7C7CF] leading-snug">${esc(gi.detail)}</div>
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
              <div class="text-[10px] text-[#C7C7CF] mt-1 leading-snug">${esc(sc.detail)}</div>
            </div>`;
          }).join('')}
        </div>
        <div class="overflow-x-auto border border-[#1E1E24]">
          <table class="w-full text-left text-[10px]">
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
      <div class="space-y-3">
        <div class="overflow-x-auto border border-[#1E1E24]">
          <table class="w-full text-left text-[10px]">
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
        <div>
          <div class="font-mono text-[10px] uppercase tracking-wider text-[#E8E8EC] font-semibold mb-1.5">Historical Parallels</div>
          <div class="space-y-1.5">
            ${(t.parallels || []).filter(matchesEchelon).map(p => `
              <div class="border border-[#1E1E24] bg-[#08080A] p-2 text-[10px]">
                <strong class="font-mono text-[#A9B4DF]">${esc(p.case)}:</strong> <span class="text-[#C7C7CF]">${esc(p.lesson)}</span>
              </div>
            `).join('')}
          </div>
        </div>
        <div>
          <div class="font-mono text-[10px] uppercase tracking-wider text-[#E8E8EC] font-semibold mb-1.5">Tripwires &amp; Indicators to Watch</div>
          <ul class="list-disc pl-4 space-y-1 text-[10px] text-[#C7C7CF]">
            ${(t.tripwires || []).filter(matchesEchelon).map(tw => { const txt = typeof tw === 'string' ? tw : tw.text; return `<li>${esc(txt)} ${echelonBadges(tw)}</li>`; }).join('')}
          </ul>
        </div>
      </div>
    `;
  }
  return '';
}


function renderSc23BdaInsetHtml() {
  return `
    <div class="border-b border-[#1E1E24] bg-[#06070A] px-4 py-2.5 space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-1.5 font-mono text-[9.5px] uppercase">
          <span class="px-1.5 py-0.5 border border-[#ff5a5f]/70 bg-[#241013] text-[#ff8a8e] font-semibold">SC-23 Strike &amp; BDA Inset</span>
          <span class="text-[#8E8E98]">Port of Havana Naval Shipyard · 280700Z DEC 26</span>
        </div>
        <span class="px-1.5 py-0.5 border border-[#9E7A38]/70 bg-[#1B1508] font-mono text-[8.5px] uppercase text-[#E6C987]">UNCLASSIFIED // OSINT · APPROX. ZONE</span>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-stretch">
        <div class="md:col-span-6 border border-[#1E1E24] bg-[#050507] p-2 flex flex-col gap-1">
          <svg viewBox="0 0 360 205" class="w-full h-auto block bg-[#07090F] border border-[#1A1E28]" role="img" aria-label="Approximate OSINT schematic map of Havana Bay and MUFH restrictions">
            <rect x="0" y="0" width="360" height="205" fill="#07090F" />
            <!-- MUFH FIR context box (schematic) -->
            <rect x="14" y="16" width="332" height="173" fill="none" stroke="#ff5a5f" stroke-width="1" stroke-dasharray="5,4" opacity="0.45" />
            <text x="20" y="28" fill="#ff8a8e" font-family="JetBrains Mono, monospace" font-size="7.5">MUFH FIR BAN (KICZ A0059/26 · EASA CZIB-2026-10)</text>
            <!-- Florida Straits / North water -->
            <text x="20" y="48" fill="#5D7F9E" font-family="JetBrains Mono, monospace" font-size="7">FLORIDA STRAITS · 22 USAF TANKERS (MacDill/Cecil) + 3 HC-130J</text>
            <!-- Stylized Cuba coastline & Havana Bay channel (schematic, non-navigational) -->
            <path d="M 14 92 Q 95 82 142 96 L 146 112 Q 126 116 122 132 Q 120 154 148 164 Q 186 174 206 154 Q 218 138 202 122 Q 186 110 176 106 L 182 94 Q 250 86 346 98 L 346 189 L 14 189 Z" fill="#11141C" stroke="#2D3648" stroke-width="1.2" />
            <!-- Havana Bay water interior -->
            <path d="M 146 100 L 176 102 Q 188 118 202 126 Q 212 140 198 154 Q 178 168 148 158 Q 128 148 130 130 Q 134 114 146 100 Z" fill="#09131F" stroke="#24384F" stroke-width="0.9" />
            <text x="143" y="138" fill="#4aa3ff" font-family="JetBrains Mono, monospace" font-size="7">HAVANA BAY</text>
            <!-- Approximate Strike Zone (4 warehouse units) -->
            <ellipse cx="176" cy="146" rx="22" ry="13" fill="#ff5a5f" fill-opacity="0.22" stroke="#ff5a5f" stroke-width="1.4" stroke-dasharray="3,2" />
            <circle cx="171" cy="145" r="2.2" fill="#ff5a5f" />
            <circle cx="177" cy="143" r="2.2" fill="#ff5a5f" />
            <circle cx="182" cy="147" r="2.2" fill="#ff5a5f" />
            <circle cx="176" cy="150" r="2.2" fill="#ff5a5f" />
            <line x1="196" y1="149" x2="228" y2="158" stroke="#ff5a5f" stroke-width="0.9" />
            <text x="231" y="156" fill="#FFFFFF" font-family="JetBrains Mono, monospace" font-size="7.5" font-weight="bold">PORT OF HAVANA</text>
            <text x="231" y="165" fill="#ff8a8e" font-family="JetBrains Mono, monospace" font-size="6.8">~4 warehouses targeted</text>
            <text x="231" y="173" fill="#9A9AA6" font-family="JetBrains Mono, monospace" font-size="6.5">280700Z DEC 26 (approx.)</text>
            <!-- Historical USS Hershel "Woody" Williams marker -->
            <polygon points="274,64 281,71 274,78 267,71" fill="#4aa3ff" fill-opacity="0.25" stroke="#4aa3ff" stroke-width="1" stroke-dasharray="2,2" />
            <text x="206" y="70" fill="#8BB4D9" font-family="JetBrains Mono, monospace" font-size="6.5">ESB-4 (~12 km off Cuba,</text>
            <text x="206" y="78" fill="#8BB4D9" font-family="JetBrains Mono, monospace" font-size="6.5">Dec 24 historical sighting)</text>
            <!-- El Malecon label -->
            <text x="48" y="106" fill="#6E6E7A" font-family="JetBrains Mono, monospace" font-size="6.5">El Malecón</text>
            <!-- Disclaimer footer inside SVG -->
            <text x="180" y="199" text-anchor="middle" fill="#9E7A38" font-family="JetBrains Mono, monospace" font-size="6.4">SCHEMATIC ONLY · APPROXIMATE OSINT ZONE — NOT FOR NAVIGATION / TARGETING</text>
          </svg>
        </div>

        <div class="md:col-span-6 border border-[#1E1E24] bg-[#08080A] p-2.5 flex flex-col justify-between gap-2 text-[9.5px] leading-snug">
          <div class="space-y-1.5">
            <div class="font-mono text-[9px] uppercase tracking-wider text-[#E6C987]">BDA Status &amp; Dual-Claim Audit</div>
            <div class="border-l-2 border-[#4aa3ff] pl-2">
              <strong class="text-[#8BB4D9]">U.S. Claim:</strong> 4 F-35A (<em>"small-diameter"</em> bombs / 32 PGMs reported); <em>"every single weapon hit / zero defects"</em>
              <span class="ml-1 px-1 border border-[#f5c542]/70 bg-[#1D1808] font-mono text-[8px] text-[#f5c542]">Unverified BDA</span>
              <span class="block text-[8.5px] text-[#8E8E98]">Independent commercial satellite imagery BDA pending.</span>
            </div>
            <div class="border-l-2 border-[#ff5a5f] pl-2">
              <strong class="text-[#ff8a8e]">Cuban Claim:</strong> <strong>1 injured · 0 killed reported</strong> (as of <code>281202Z DEC 26</code>, pending independent verification).
            </div>
            <div class="border-l-2 border-[#9E7A38] pl-2">
              <strong class="text-[#E6C987]">Workshop-vs-Fleet Caveat:</strong> <code>@deptofwar</code> slides 1–4/4 consistent with prototype/target craft; operational range remains unverified.
            </div>
            <div class="text-[8.5px] text-[#8E8E98] pt-1 border-t border-[#1E1E24]">
              <strong>Context:</strong> MUFH ban (<code>KICZ A0059/26</code>) · <code>EASA CZIB-2026-10</code> · ESB-4 Dec 24 sighting (~12 km off Cuba, historical) · 22 tankers (MacDill/Cecil) + 3 HC-130J (Moody → FL Keys).
            </div>
          </div>
          <button type="button" id="dossier-open-cuba-geomap-btn" class="w-full px-2.5 py-1.5 border border-[#54A47D]/70 bg-[#102019] hover:bg-[#162D23] font-mono text-[9.5px] uppercase tracking-wider text-[#54A47D] hover:text-[#E8E8EC] transition">
            Open Full Cuba View on GeoMap →
          </button>
        </div>
      </div>
    </div>
  `;
}

function renderActiveDrawer() {
  if (!_activeDossier) return;
  const d = _activeDossier;
  const root = getOrCreateDrawerRoot();
  const tabDefs = [
    ['defenseTerrain', d.tabs?.defenseTerrain?.label || 'Defense & Terrain'],
    ['narrativeFraming', d.tabs?.narrativeFraming?.label || 'Narrative & Framing'],
    ['marketsTickers', d.tabs?.marketsTickers?.label || 'Markets & Tickers'],
    ['contingencies', d.tabs?.contingencies?.label || 'Doctrinal Contingencies'],
  ];

  root.innerHTML = `
    <div id="dossier-backdrop" class="fixed inset-0 z-[1200] bg-black/70"></div>
    <aside role="dialog" aria-modal="true" aria-label="${esc(d.id)} Scenario Dossier" class="fixed top-0 right-0 z-[1201] h-[100dvh] w-full max-w-3xl bg-[#050507] border-l border-[#2A2A32] flex flex-col shadow-2xl">
      <div class="shrink-0 min-h-[48px] px-3 py-1.5 border-b border-[#1E1E24] bg-[#08080A] flex items-center justify-between gap-2">
        <div class="min-w-0 flex items-center gap-1.5 overflow-hidden">
          <span class="shrink-0 px-1.5 py-0.5 border border-[#5D7F9E] bg-[#1B1D29] font-mono text-[10px] text-[#A9B4DF] font-semibold">${esc(d.id)}</span>
          <span class="shrink-0 px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] font-mono text-[9.5px] text-[#54A47D]">Grade ${esc(d.admiralty || '')}</span>
          <span class="truncate text-[12px] font-semibold text-[#E8E8EC]">${esc(d.title)}</span>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" id="dossier-focus-map-btn" class="min-h-[34px] px-2 py-1 border border-[#54A47D]/60 bg-[#102019] font-mono text-[10px] text-[#54A47D] hover:text-[#E8E8EC]">Map ⌖</button>
          <button type="button" id="dossier-close-btn" class="min-w-[36px] min-h-[36px] px-2 py-1 border border-[#2A2A32] bg-[#0D0D10] font-mono text-[16px] leading-none text-[#C7C7CF] hover:text-white" aria-label="Close dossier">&times;</button>
        </div>
      </div>

      <div id="dossier-scroll-body" class="flex-1 overflow-y-auto thin-scroll" style="-webkit-overflow-scrolling: touch; overscroll-behavior: contain;">
        <div class="px-4 py-2.5 border-b border-[#1E1E24] bg-[#07080C]">
          <div class="flex flex-wrap items-center gap-1.5 mb-1">
            <span class="px-1.5 py-0.5 border border-[#43d98a]/60 bg-[#0D1E16] font-mono text-[9px] text-[#43d98a] font-semibold tracking-wider">UNCLASSIFIED // OSINT</span>
            <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] font-mono text-[9px] text-[#8E8E98]">2525D/E · JP 5-0 / JP 2-01.3</span>
            <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] font-mono text-[9px] text-[#54A47D]">${esc(d.evidenceGrade || '')}</span>
            <span class="font-mono text-[9px] text-[#8E8E98]">As of ${esc(d.asOfDtg || '')}</span>
          </div>
          <p class="text-[11.5px] text-[#C7C7CF] leading-snug">${esc(d.summary || '')}</p>
        </div>

      ${d.casualtyStatus ? `
        <div class="px-4 py-2 border-b border-[#ff5a5f]/70 bg-[#241013] flex flex-wrap items-center justify-between gap-2 font-mono">
          <div>
            <div class="text-[9px] font-bold uppercase tracking-wider text-[#ff8a8e]">Confirmed Casualty Count</div>
            <div class="text-xs font-bold text-[#FFFFFF]">${esc(d.casualtyStatus.headline || '')}</div>
            <div class="text-[8.5px] text-[#C7C7CF]">${esc(d.casualtyStatus.source || '')}</div>
          </div>
          <div class="text-right shrink-0">
            <div class="px-1.5 py-0.5 border border-[#f5c542]/70 bg-[#1D1808] text-[8.5px] font-semibold text-[#f5c542]">${esc(d.casualtyStatus.banner || 'PENDING INDEPENDENT VERIFICATION')}</div>
            <div class="text-[8px] text-[#C7C7CF] mt-0.5">${esc(d.casualtyStatus.evidenceGrade || '')}</div>
          </div>
        </div>
      ` : ''}

      ${d.id === 'SC-23' ? renderSc23BdaInsetHtml() : ((d.nodes?.length || d.strikeZones?.length) ? renderGenericDossierInsetHtml(d) : '')}

      ${(d.strikeTimeline || []).length ? `
        <details class="border-b border-[#1E1E24] bg-[#08080A] px-4 py-1.5">
          <summary class="cursor-pointer font-mono text-[9.5px] uppercase tracking-wider text-[#00d4ff] font-semibold">${d.id === 'SC-23' ? 'Dec 28 Strike DTG Timeline' : 'Event & Operation Timeline'} (${d.strikeTimeline.length} events)</summary>
          <div class="mt-2 mb-1 space-y-1.5 max-h-40 overflow-y-auto thin-scroll pr-1">
            ${d.strikeTimeline.map(ev => `
              <div class="border-l-2 border-[#ff5a5f]/70 pl-2 text-[9.5px] leading-snug">
                <div class="flex flex-wrap items-center gap-1.5 font-mono text-[8.5px]">
                  <strong class="text-[#E6C987]">${esc(ev.dtg)}</strong>
                  <span class="px-1 border border-[#2A2A32] bg-[#0D0D10] text-[#43d98a]">${esc(ev.admiralty || '')}</span>
                  <span class="text-[#8E8E98]">${esc(ev.grade || '')}</span>
                </div>
                <div class="text-[#E8E8EC]/90">${esc(ev.event)}</div>
                ${ev.sources ? `<div class="text-[8px] font-mono text-[#5E5E68]">Sources: ${esc(ev.sources)}</div>` : ''}
              </div>
            `).join('')}
          </div>
        </details>
      ` : ''}

      ${d.costAndPrimes ? `
        <details class="border-b border-[#1E1E24] bg-[#08080A] px-4 py-1.5" open>
          <summary class="cursor-pointer font-mono text-[10px] uppercase tracking-wider text-[#f5c542] font-semibold">Total Cost &amp; Prime Contractor Exposure Tally (Public Estimates)</summary>
          <div class="mt-2 mb-1 space-y-2 text-[11px]">
            <div class="text-[#9BA3B0]">${esc(d.costAndPrimes.disclaimer || '')}</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              ${(d.costAndPrimes.costs || []).map(c => `<div class="bg-[#0D0D10] border border-[#1E1E24] p-2"><div class="text-[#9BA3B0] text-[10px]">${esc(c.item)}</div><div class="text-[#E8E8EC] font-semibold">${esc(c.value)}</div></div>`).join('')}
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
              ${(d.costAndPrimes.primes || []).map(p => `<div class="bg-[#0D0D10] border border-[#1E1E24] px-2 py-1.5"><strong class="text-[#A9B4DF]">${esc(p.company)}:</strong> <span class="text-[#C7C7CF]">${esc(p.association)}</span></div>`).join('')}
            </div>
          </div>
        </details>
      ` : ''}

      ${d.orderOfBattle ? `
        <details class="border-b border-[#1E1E24] bg-[#08080A] px-4 py-1.5">
          <summary class="cursor-pointer font-mono text-[9.5px] uppercase tracking-wider text-[#A9B4DF] font-semibold">Strike Package, Weapons &amp; Units (OSINT Order of Battle)</summary>
          <div class="mt-2 mb-1 space-y-2 max-h-48 overflow-y-auto thin-scroll pr-1 text-[9.5px]">
            <div class="text-[#00d4ff] font-mono text-[8.5px]">${esc(d.orderOfBattle.summaryLine || '')}</div>
            <div>
              <div class="font-mono text-[8.5px] text-[#8E8E98] uppercase mb-0.5">Command &amp; Units</div>
              ${(d.orderOfBattle.commandAndUnits || []).map(x => `<div class="text-[#E8E8EC]/90"><strong class="text-[#C7C7CF]">${esc(x.role)}:</strong> ${esc(x.entity)} <span class="text-[#5E5E68]">(${esc(x.status)})</span></div>`).join('')}
            </div>
            <div>
              <div class="font-mono text-[8.5px] text-[#8E8E98] uppercase mb-0.5">Aircraft &amp; Enablers</div>
              ${(d.orderOfBattle.aircraftAndEnablers || []).map(x => `<div class="text-[#E8E8EC]/90"><strong class="text-[#C7C7CF]">${esc(x.platform)}:</strong> ${esc(x.detail)}</div>`).join('')}
            </div>
            <div>
              <div class="font-mono text-[8.5px] text-[#8E8E98] uppercase mb-0.5">Weapons / Munitions</div>
              ${(d.orderOfBattle.weaponsAndMunitions || []).map(x => `<div class="text-[#E8E8EC]/90"><strong class="text-[#f5c542]">${esc(x.item)}:</strong> ${esc(x.detail)}</div>`).join('')}
            </div>
          </div>
        </details>
      ` : ''}

      ${d.publicResponseDynamic ? `
        <details class="border-b border-[#1E1E24] bg-[#08080A] px-4 py-1.5">
          <summary class="cursor-pointer font-mono text-[9.5px] uppercase tracking-wider text-[#43d98a] font-semibold">Public Response Dynamic (4-Lane · ARC-060)</summary>
          <div class="mt-2 mb-1 space-y-1.5 max-h-52 overflow-y-auto thin-scroll pr-1 text-[9.5px]">
            <div><strong class="text-[#A9B4DF] font-mono text-[8.5px]">1. OFFICIAL STATEMENTS:</strong> ${(d.publicResponseDynamic.officialStatements || []).map(x => `<div class="text-[#E8E8EC]/90">• ${esc(x)}</div>`).join('')}</div>
            ${d.publicResponseDynamic.verifiedPolling ? `<div><strong class="text-[#00d4ff] font-mono text-[8.5px]">2. VERIFIED POLLING:</strong> <span class="text-[#E8E8EC]/90">${esc(d.publicResponseDynamic.verifiedPolling.source)} — ${esc(d.publicResponseDynamic.verifiedPolling.findings)}</span> <span class="text-[#f5c542] text-[8.5px]">(${esc(d.publicResponseDynamic.verifiedPolling.scopeDisclaimer)})</span></div>` : ''}
            <div><strong class="text-[#7ee8b2] font-mono text-[8.5px]">3. OBSERVED CROWD EVENTS:</strong> ${(d.publicResponseDynamic.observedCrowdEvents || []).map(x => `<div class="text-[#E8E8EC]/90">• ${esc(x)}</div>`).join('')}</div>
            <div><strong class="text-[#E6C987] font-mono text-[8.5px]">4. MOBILIZATION &amp; CONSULAR:</strong> ${(d.publicResponseDynamic.mobilizationAndConsular || []).map(x => `<div class="text-[#E8E8EC]/90">• ${esc(x)}</div>`).join('')}</div>
            ${(d.publicResponseDynamic.unverifiedClaimsFlagged || []).length ? `<div class="pt-1 border-t border-[#1E1E24]"><strong class="text-[#ff8a8e] font-mono text-[8.5px]">UNVERIFIED / REJECTED CLAIMS:</strong> ${d.publicResponseDynamic.unverifiedClaimsFlagged.map(x => `<div class="text-[#C7C7CF] text-[8.5px]">⚠ ${esc(x)}</div>`).join('')}</div>` : ''}
          </div>
        </details>
      ` : ''}

      ${d.fiscalLayer ? `
        <details open class="border-b border-[#1E1E24] bg-[#08080A] px-4 py-1.5">
          <summary class="cursor-pointer font-mono text-[9.5px] uppercase tracking-wider text-[#43d98a] font-semibold">${esc(d.fiscalLayer.title || 'Standing Fiscal, Cost & Contracting Layer')} (${esc(d.fiscalLayer.arcRef || 'ARC-088')})</summary>
          <div class="mt-2 mb-1 space-y-2 text-[9.5px] text-[#E8E8EC]/90 font-mono">
            <div class="text-[#8E8E98]">${esc(d.fiscalLayer.disclaimer || '')}</div>
            <div>
              <div class="text-[#00d4ff] font-semibold mb-0.5">Funding vs. Drawdown</div>
              ${(d.fiscalLayer.fundingVsDrawdown || []).map(x => `<div class="border-l border-[#2A2A32] pl-2 py-0.5"><strong class="text-[#E8E8EC]">${esc(x.label)}:</strong> <span class="text-[#f5c542]">${esc(x.amount)}</span> — ${esc(x.note)}</div>`).join('')}
            </div>
            <div>
              <div class="text-[#00d4ff] font-semibold mb-0.5">Running Cost Estimates</div>
              ${(d.fiscalLayer.runningCostEstimates || []).map(x => `<div class="border-l border-[#2A2A32] pl-2 py-0.5"><strong class="text-[#E8E8EC]">${esc(x.source)}:</strong> <span class="text-[#ff8a8e]">${esc(x.total)}</span> — ${esc(x.detail)}</div>`).join('')}
            </div>
            <div>
              <div class="text-[#00d4ff] font-semibold mb-0.5">Interceptor Unit Costs &amp; Opportunity Cost</div>
              ${(d.fiscalLayer.opportunityCostAndUnitCosts || []).map(x => `<div class="border-l border-[#2A2A32] pl-2 py-0.5"><strong class="text-[#E8E8EC]">${esc(x.system)}:</strong> <span class="text-[#f5c542]">${esc(x.unitCost)}</span> — ${esc(x.impact)}</div>`).join('')}
            </div>
            <div>
              <div class="text-[#00d4ff] font-semibold mb-0.5">Primes &amp; Contracts vs. Headline Stock Moves</div>
              ${(d.fiscalLayer.contractsVsEquities || []).map(x => `<div class="border-l border-[#2A2A32] pl-2 py-0.5">• ${esc(x)}</div>`).join('')}
            </div>
            ${d.fiscalLayer.campaignNamingAndHill ? `
            <div class="border border-[#2A2A32] bg-[#0D0D10] p-2 space-y-0.5">
              <div class="text-[#A9B4DF] font-semibold">Campaign Naming &amp; Hill Push</div>
              <div>U.S.: <span class="text-[#E8E8EC]">${esc(d.fiscalLayer.campaignNamingAndHill.usCampaign)}</span></div>
              <div>Israel: <span class="text-[#E8E8EC]">${esc(d.fiscalLayer.campaignNamingAndHill.israelCampaign)}</span></div>
              <div>IRGC: <span class="text-[#f5c542]">${esc(d.fiscalLayer.campaignNamingAndHill.irgcCampaign)}</span></div>
              <div>Cuba Note: <span class="text-[#C7C7CF]">${esc(d.fiscalLayer.campaignNamingAndHill.wsjCubaContingency)}</span></div>
              <div>Hill (Jan 3): <span class="text-[#E8E8EC]">${esc(d.fiscalLayer.campaignNamingAndHill.hillPushJan3)}</span></div>
            </div>` : ''}
          </div>
        </details>
      ` : ''}

      ${d.aarCalibration ? `
        <details class="border-b border-[#1E1E24] bg-[#08080A] px-4 py-1.5">
          <summary class="cursor-pointer font-mono text-[9.5px] uppercase tracking-wider text-[#f5c542] font-semibold">AAR Calibration (Rung 1/2 · Tanker Weight · Airlines)</summary>
          <div class="mt-2 mb-1 space-y-1.5 text-[9.5px] text-[#E8E8EC]/90">
            <div><strong class="text-[#43d98a]">${esc(d.aarCalibration.escalationLadder?.rung1 || '')}</strong></div>
            <div><span class="text-[#8E8E98]">${esc(d.aarCalibration.escalationLadder?.rung2 || '')}</span></div>
            <div><strong class="text-[#00d4ff]">${esc(d.aarCalibration.stagingWeightIndicator?.label || '')}:</strong> <span class="text-[#f5c542]">${esc(d.aarCalibration.stagingWeightIndicator?.status || '')}</span> — ${esc(d.aarCalibration.stagingWeightIndicator?.note || '')}</div>
            <div><strong class="text-[#A9B4DF]">Airline / Sector Exposure (${esc((d.aarCalibration.airlineAndSectorExposure?.carriers || []).join(', '))}):</strong> ${esc(d.aarCalibration.airlineAndSectorExposure?.note || '')}</div>
          </div>
        </details>
      ` : ''}

      ${(d.keySignals || []).length ? `
        <div class="px-4 py-2 border-b border-[#1E1E24] bg-[#0A0B0F] max-h-28 overflow-y-auto thin-scroll">
          <div class="font-mono text-[9px] uppercase tracking-wider text-[#8E8E98] mb-1">Key Verified Signals &amp; Evidence Grades</div>
          <div class="flex flex-wrap gap-1.5">
            ${d.keySignals.map(sig => {
              const isUnv = /unverified/i.test(sig.grade || '');
              return `<button type="button" data-sig-tab="${esc(sig.tab || 'defenseTerrain')}" class="text-left px-1.5 py-0.5 border text-[9px] font-mono ${isUnv ? 'border-[#9E7A38]/60 bg-[#221B10] text-[#E6C987]' : 'border-[#2A2A32] bg-[#0D0D10] text-[#C7C7CF] hover:border-[#5D7F9E]'}">${esc(sig.signal)} <span class="text-[#5E5E68]">[${esc(sig.admiralty)}]</span></button>`;
            }).join('')}
          </div>
        </div>
      ` : ''}

      <div class="px-4 py-1 border-b border-[#1E1E24] bg-[#07080C] flex flex-wrap items-center gap-3 font-mono text-[9px] text-[#8E8E98]">
        <span><span class="inline-block w-2.5 h-2 rounded-[2px] border border-[#4aa3ff] bg-[#4aa3ff]/20 mr-1 align-middle"></span>Friendly / Partner (US)</span>
        <span><span class="inline-block w-2 h-2 rotate-45 border border-[#ff5a5f] bg-[#ff5a5f]/20 mr-1 align-middle"></span>Hostile / Target Infra</span>
        <span><span class="inline-block w-2 h-2 border border-[#43d98a] bg-[#43d98a]/20 mr-1 align-middle"></span>Neutral / SLOC</span>
        <span><span class="inline-block w-2 h-2 rounded-full border border-dashed border-[#f5c542] bg-[#f5c542]/20 mr-1 align-middle"></span>Unknown / Unverified</span>
        <span class="text-[#5E5E68] ml-auto">DIME · PMESII-PT · COG · NAI · SLOC · COAs</span>
      </div>
      <div class="flex items-center gap-1 px-4 pt-2 border-b border-[#1E1E24] bg-[#08080A] overflow-x-auto no-scrollbar" role="tablist">
        ${tabDefs.map(([k, lbl]) => `
          <button type="button" role="tab" aria-selected="${_activeTab === k}" data-dossier-tab="${k}" class="px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider whitespace-nowrap border-b-2 transition ${_activeTab === k ? 'border-[#5D7F9E] text-[#E8E8EC] bg-[#0D0D10]' : 'border-transparent text-[#8E8E98] hover:text-[#E8E8EC]'}">${esc(lbl)}</button>
        `).join('')}
      </div>

      <div class="px-4 py-1.5 border-b border-[#1E1E24] bg-[#0A0B0F] flex flex-wrap items-center justify-between gap-2">
        <span class="font-mono text-[9px] uppercase tracking-wider text-[#8E8E98]">Echelon Filter:</span>
        <div class="inline-flex flex-wrap items-center gap-1" role="group" aria-label="Echelon clarity filter">
          ${[
            ['all', 'ALL'],
            ['strategic', 'STRATEGIC'],
            ['operational', 'OPERATIONAL'],
            ['ground', 'GROUND (PLT/SQD)'],
          ].map(([k, lbl]) => `
            <button type="button" data-echelon="${k}" aria-pressed="${_activeEchelon === k}" class="px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider border transition ${_activeEchelon === k ? 'border-[#C2994A] bg-[#221B10] text-[#E6C987] font-semibold' : 'border-[#2A2A32] bg-[#0D0D10] text-[#8E8E98] hover:text-[#E8E8EC]'}">${lbl}</button>
          `).join('')}
        </div>
      </div>
      <div class="p-4">
        ${renderTabContent(d, _activeTab)}
      </div>

      ${d.disclaimer ? `<div class="px-4 py-2 border-t border-[#1E1E24] bg-[#08080A] font-mono text-[9px] text-[#5E5E68]">${esc(d.disclaimer)}</div>` : ''}
      </div>
    </aside>
  `;

  document.getElementById('dossier-backdrop')?.addEventListener('click', closeScenarioDossier);
  document.getElementById('dossier-close-btn')?.addEventListener('click', closeScenarioDossier);
  document.getElementById('dossier-focus-map-btn')?.addEventListener('click', () => {
    closeScenarioDossier();
    if (window.__gtraxFocusScenarioMap) window.__gtraxFocusScenarioMap(d.id);
  });
  document.getElementById('dossier-open-cuba-geomap-btn')?.addEventListener('click', () => {
    closeScenarioDossier();
    if (window.__gtraxFocusScenarioMap) window.__gtraxFocusScenarioMap('SC-23');
  });
  root.querySelectorAll('[data-dossier-tab]').forEach(btn => btn.addEventListener('click', () => {
    _activeTab = btn.dataset.dossierTab || 'defenseTerrain';
    renderActiveDrawer();
  }));
  root.querySelectorAll('[data-echelon]').forEach(btn => btn.addEventListener('click', () => {
    _activeEchelon = btn.dataset.echelon || 'all';
    renderActiveDrawer();
  }));
  root.querySelectorAll('[data-sig-tab]').forEach(btn => btn.addEventListener('click', () => {
    _activeTab = btn.dataset.sigTab || 'defenseTerrain';
    renderActiveDrawer();
  }));

  if (d.id !== 'SC-23' && (d.nodes?.length || d.strikeZones?.length)) setTimeout(() => initGenericDossierInset(d), 40);
  if (!_escBound) {
    _escBound = true;
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && _activeDossier) closeScenarioDossier();
    });
  }
}

export async function openScenarioDossier(scId, tabKey = 'defenseTerrain', explicitFile = '') {
  try {
    const data = await fetchDossier(scId, explicitFile);
    if (!data) return;
    _activeDossier = data;
    _activeTab = data.tabs?.[tabKey] ? tabKey : 'defenseTerrain';
    renderActiveDrawer();
  } catch (err) {
    console.error('Failed to load scenario dossier:', err);
  }
}

window.__gtraxOpenDossier = openScenarioDossier;


let _genInsetMap = null;
let _genInsetLiveGroup = null;
let _genInsetRefLabelsLayer = null;
let _genInsetMarkersById = {};
let _genInsetLabelsOn = true;
let _genInsetMapLocked = false;
let _genInsetExpanded = false;

function buildMilStdIcon(n, showChip, isSelected = false) {
  const isUnv = n.affiliation === 'unverified';
  const isFr = n.affiliation === 'friendly';
  const isNeu = n.affiliation === 'neutral';
  const col = isUnv ? '#f5c542' : (isFr ? '#4aa3ff' : (isNeu ? '#43d98a' : '#ff5a5f'));
  const borderStyle = isUnv ? 'dashed' : 'solid';
  const sym = n.symbol || (isUnv ? 'circle' : (isFr ? 'diamond' : 'circle'));
  const ring = isSelected ? `box-shadow:0 0 0 3px #ffffff, 0 0 10px ${col};` : `box-shadow:0 0 0 1.5px rgba(5,5,7,0.9), 0 0 6px ${col}AA;`;
  let shapeHtml = '';
  if (sym === 'diamond') {
    shapeHtml = `<span style="display:inline-block;width:${isSelected ? 12 : 10}px;height:${isSelected ? 12 : 10}px;transform:rotate(45deg);background:${col};border:1.5px ${borderStyle} #050507;${ring}"></span>`;
  } else if (sym === 'square') {
    shapeHtml = `<span style="display:inline-block;width:${isSelected ? 12 : 10}px;height:${isSelected ? 12 : 10}px;background:${col};border:1.5px ${borderStyle} #050507;${ring}"></span>`;
  } else {
    shapeHtml = `<span style="display:inline-block;width:${isSelected ? 13 : 11}px;height:${isSelected ? 13 : 11}px;border-radius:9999px;background:${isUnv ? '#1D1808' : col};border:2px ${borderStyle} ${isUnv ? '#f5c542' : '#050507'};${ring}"></span>`;
  }
  const shortLbl = n.shortLabel || (n.name || n.id).split('(')[0].trim().slice(0, 14);
  const lblHtml = showChip
    ? `<span style="margin-left:3px;padding:0 3px;background:rgba(5,5,7,0.82);border:1px solid ${col}88;color:#F2F5F8;font-family:JetBrains Mono,monospace;font-size:8.5px;line-height:1.25;white-space:nowrap;border-radius:2px;pointer-events:none;">${esc(shortLbl)}</span>`
    : '';
  return window.L.divIcon({
    className: 'gt-dossier-pin',
    html: `<div style="display:flex;align-items:center;transform:translate(-5px,-5px);cursor:pointer;">${shapeHtml}${lblHtml}</div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
}

function getQuickPresets(d) {
  if (d.id === 'SC-03') {
    return [
      { id: 'theater', label: 'THEATER', bounds: d.aoBounds || [[23.0, 34.0], [39.0, 61.0]] },
      { id: 'tehran', label: 'TEHRAN', lat: 35.69, lon: 51.39, zoom: 12 },
      { id: 'farsi', label: 'FARSI', lat: 27.993, lon: 50.173, zoom: 15 },
      { id: 'nuclear', label: 'NUCLEAR', lat: 34.25, lon: 51.35, zoom: 10 },
      { id: 'gulf', label: 'GULF', lat: 25.9, lon: 53.5, zoom: 8 },
      { id: 'iraqil', label: 'IRAQ/IL', lat: 32.5, lon: 40.0, zoom: 7 },
    ];
  }
  return [
    { id: 'theater', label: 'THEATER', bounds: d.aoBounds || null, lat: d.mapFocus?.lat, lon: d.mapFocus?.lon, zoom: d.mapFocus?.zoom || 6 },
    { id: 'site', label: 'SITE', lat: d.siteFocus?.lat || d.mapFocus?.lat, lon: d.siteFocus?.lon || d.mapFocus?.lon, zoom: d.siteFocus?.zoom || 12 },
  ];
}

function renderGenericDossierInsetHtml(d) {
  const nodes = d.nodes || [];
  const iranConf = nodes.filter(n => n.tallyGroup === 'iran-confirmed');
  const nucUnv = nodes.filter(n => n.tallyGroup === 'nuclear-unverified');
  const regObs = nodes.filter(n => n.tallyGroup === 'regional-observed');
  const regClm = nodes.filter(n => n.tallyGroup === 'regional-claimed');
  const hasGroups = iranConf.length || nucUnv.length || regObs.length || regClm.length;
  const presets = getQuickPresets(d);

  const chipRow = (label, list, cls) => !list.length ? '' : `
    <div class="flex flex-wrap items-center gap-1">
      <span class="text-[8.5px] uppercase tracking-wider text-[#8E8E98] mr-1">${label} (${list.length}):</span>
      ${list.map(n => `<button type="button" data-inset-focus-id="${esc(n.id)}" class="min-h-[28px] px-1.5 py-0.5 border font-mono text-[9px] rounded-[2px] cursor-pointer hover:brightness-125 transition ${cls}">${esc(n.shortLabel || n.id)}</button>`).join('')}
    </div>
  `;

  return `
    <div class="border-b border-[#1E1E24] bg-[#06070A] px-3 py-2 space-y-1.5">
      <div class="flex flex-wrap items-center justify-between gap-1.5 font-mono text-[9.5px]">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="px-1.5 py-0.5 border border-[#ff5a5f]/70 bg-[#241013] text-[#ff8a8e] font-semibold">SAT INSET</span>
          <span class="px-1.5 py-0.5 border border-[#f5c542]/60 bg-[#1D1808] text-[#f5c542] text-[8.5px]" title="Combat aircraft and warships typically disable transponders">EMCON</span>
          <button type="button" id="gen-inset-lbl-btn" class="min-h-[28px] px-2 py-0.5 border border-[#00d4ff] bg-[#071A21] text-[#00d4ff] font-semibold" title="Toggle satellite reference labels & chips">LBL</button>
          <button type="button" id="gen-inset-lock-btn" class="min-h-[28px] px-2 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[#E8E8EC]" title="Toggle scroll-safe Map Lock vs Pan">PAN</button>
          <button type="button" id="gen-inset-expand-btn" class="min-h-[28px] px-2 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[#C7C7CF]">EXPAND</button>
          <button type="button" id="gen-inset-live-btn" class="min-h-[28px] px-2 py-0.5 border border-[#43d98a]/60 bg-[#0D1E16] text-[#43d98a]">ADS-B/AIS</button>
        </div>
      </div>

      <div class="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5" role="group" aria-label="Quick theater zoom presets">
        ${presets.map((p, idx) => `<button type="button" data-inset-preset="${esc(p.id)}" class="whitespace-nowrap min-h-[28px] px-2 py-0.5 border font-mono text-[9.5px] ${idx === 0 ? 'border-[#00d4ff] bg-[#071A21] text-[#00d4ff] font-semibold' : 'border-[#2A2A32] bg-[#0D0D10] text-[#C7C7CF] hover:border-[#5D7F9E]'}">${esc(p.label)}</button>`).join('')}
      </div>

      <div id="dossier-generic-inset-map" class="w-full h-[270px] border border-[#1E1E24] bg-[#050507] transition-[height] duration-150"></div>

      <div id="gen-inset-detail-card" class="hidden border border-[#5D7F9E]/70 bg-[#0B0F16] px-3 py-2.5 font-mono text-[10.5px] space-y-1.5" aria-live="polite"></div>

      ${hasGroups ? `
      <div class="border border-[#1E1E24] bg-[#090A0E] px-2.5 py-2 space-y-1.5 font-mono" aria-label="Theater Target Tally">
        <div class="text-[8.5px] uppercase tracking-wider text-[#C7C7CF] font-semibold">Theater Target Tally — tap any city/site</div>
        ${chipRow('Iran Confirmed (A/B)', iranConf, 'border-[#ff5a5f]/50 bg-[#241013]/80 text-[#ffadb0]')}
        ${chipRow('Nuclear / Hormuz (C Unv.)', nucUnv, 'border-dashed border-[#f5c542]/70 bg-[#1D1808] text-[#f5c542]')}
        ${chipRow('Regional Observed (A/B)', regObs, 'border-[#4aa3ff]/50 bg-[#0B1726] text-[#8ec5ff]')}
        ${chipRow('IRGC Claims (C–D Unv.)', regClm, 'border-dashed border-[#f5c542]/60 bg-[#16140A] text-[#e6c987]')}
      </div>
      ` : ''}
      <div id="gen-inset-live-status" class="font-mono text-[9.5px] text-[#8E8E98]">Esri World Imagery (z19) + Labels · ${nodes.length} pins · ${(d.strikeZones || []).length} zones · Tap any pin to inspect below map</div>
    </div>
  `;
}

function initGenericDossierInset(d) {
  const el = document.getElementById('dossier-generic-inset-map');
  if (!el || typeof window === 'undefined' || !window.L) return;
  if (_genInsetMap) {
    try { _genInsetMap.remove(); } catch (_) {}
    _genInsetMap = null;
  }
  _genInsetMarkersById = {};
  _genInsetLabelsOn = true;
  _genInsetExpanded = false;
  // Default mobile to LOCK so vertical page scrolling never gets hijacked by map dragging
  _genInsetMapLocked = window.innerWidth < 640;

  const map = window.L.map(el, {
    zoomControl: true,
    attributionControl: true,
    scrollWheelZoom: false,
    fadeAnimation: false,
    updateWhenZooming: false,
    maxZoom: 19,
  });
  _genInsetMap = map;

  // High-zoom Esri World Imagery base layer (z19, native z18)
  window.L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 19,
    maxNativeZoom: 18,
    crossOrigin: true,
    attribution: 'Tiles &copy; Esri',
  }).addTo(map);

  // Reference Boundaries & Places overlay pane (ON by default, pointer-events: none)
  if (!map.getPane('gtRefLabels')) {
    const p = map.createPane('gtRefLabels');
    p.style.zIndex = '450';
    p.style.pointerEvents = 'none';
  }
  _genInsetRefLabelsLayer = window.L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
    { maxZoom: 19, maxNativeZoom: 18, opacity: 0.9, pane: 'gtRefLabels', crossOrigin: true }
  ).addTo(map);

  const zonesGrp = window.L.layerGroup().addTo(map);
  const pinsGrp = window.L.layerGroup().addTo(map);
  _genInsetLiveGroup = window.L.layerGroup().addTo(map);

  let _selectedNodeId = null;

  const detailCard = document.getElementById('gen-inset-detail-card');
  const showNodeDetail = (n) => {
    _selectedNodeId = n.id;
    renderPins();
    if (!detailCard) return;
    const isUnv = n.affiliation === 'unverified';
    const isFr = n.affiliation === 'friendly';
    const col = isUnv ? '#f5c542' : (isFr ? '#4aa3ff' : (n.affiliation === 'neutral' ? '#43d98a' : '#ff5a5f'));
    detailCard.classList.remove('hidden');
    detailCard.innerHTML = `
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-1.5 mb-0.5">
            <span class="font-semibold text-[11px]" style="color:${col};">${esc(n.id)}</span>
            <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[9px] text-[#E8E8EC]">${esc(n.grade || '')}</span>
            <span class="text-[9px] text-[#8E8E98]">${Number(n.lat).toFixed(3)}&deg;N, ${Number(n.lon).toFixed(3)}&deg;E</span>
          </div>
          <div class="text-[12px] font-semibold text-white leading-snug">${esc(n.name)}</div>
        </div>
        <button type="button" id="gen-detail-close" class="min-w-[30px] min-h-[30px] border border-[#2A2A32] bg-[#0D0D10] text-[#9BA3B0] hover:text-white text-[14px] leading-none shrink-0" aria-label="Close detail">&times;</button>
      </div>
      ${n.role ? `<div class="text-[10px] text-[#A9B4DF]">${esc(n.role)} · <span class="text-[#C7C7CF]">${esc(n.status || '')}</span></div>` : ''}
      ${n.detail ? `<div class="text-[10.5px] text-[#E8E8EC] leading-relaxed">${esc(n.detail)}</div>` : ''}
      <div class="flex flex-wrap items-center gap-2 pt-1">
        <button type="button" id="gen-detail-zoom16" class="min-h-[32px] px-2.5 py-1 border border-[#00d4ff]/70 bg-[#071A21] text-[#00d4ff] text-[10px] font-semibold">Zoom z16 Satellite</button>
        <button type="button" id="gen-detail-theater" class="min-h-[32px] px-2.5 py-1 border border-[#2A2A32] bg-[#0D0D10] text-[#C7C7CF] text-[10px]">Back to THEATER</button>
      </div>
    `;
    document.getElementById('gen-detail-close')?.addEventListener('click', () => {
      detailCard.classList.add('hidden');
      _selectedNodeId = null;
      renderPins();
    });
    document.getElementById('gen-detail-zoom16')?.addEventListener('click', () => {
      map.setView([n.lat, n.lon], 16, { animate: true });
    });
    document.getElementById('gen-detail-theater')?.addEventListener('click', () => {
      applyPreset('theater');
    });
  };

  (d.strikeZones || []).forEach(sz => {
    const isDash = Boolean(sz.dashed);
    const col = isDash ? '#f5c542' : '#ff5a5f';
    window.L.circle([sz.lat, sz.lon], {
      radius: Number(sz.radiusMeters) || 20000,
      color: col,
      weight: 1.5,
      dashArray: isDash ? '6 5' : null,
      fillColor: col,
      fillOpacity: isDash ? 0.08 : 0.12,
    }).on('click', () => {
      const match = (d.nodes || []).find(n => Math.abs(n.lat - sz.lat) < 0.08 && Math.abs(n.lon - sz.lon) < 0.08);
      if (match) showNodeDetail(match);
      else showNodeDetail({ id: sz.id || 'ZONE', name: sz.name, lat: sz.lat, lon: sz.lon, affiliation: isDash ? 'unverified' : 'hostile', grade: sz.precisionLabel || '', role: 'Strike Zone', status: isDash ? 'Unverified' : 'Documented', detail: sz.precisionLabel || '' });
    }).addTo(zonesGrp);
  });

  const renderPins = () => {
    pinsGrp.clearLayers();
    _genInsetMarkersById = {};
    (d.nodes || []).forEach(n => {
      const m = window.L.marker([n.lat, n.lon], {
        icon: buildMilStdIcon(n, _genInsetLabelsOn && map.getZoom() >= 6, n.id === _selectedNodeId),
        zIndexOffset: n.id === _selectedNodeId ? 1000 : 0,
      }).on('click', () => {
        showNodeDetail(n);
      });
      m.addTo(pinsGrp);
      _genInsetMarkersById[n.id] = m;
    });
  };

  map.on('zoomend', () => {
    if (_genInsetLabelsOn) renderPins();
  });

  const lockBtn = document.getElementById('gen-inset-lock-btn');
  const applyLockState = () => {
    if (_genInsetMapLocked) {
      map.dragging.disable();
      if (map.touchZoom) map.touchZoom.disable();
      if (lockBtn) {
        lockBtn.textContent = 'LOCK';
        lockBtn.className = 'min-h-[28px] px-2 py-0.5 border border-[#f5c542]/70 bg-[#1D1808] text-[#f5c542] font-semibold';
      }
    } else {
      map.dragging.enable();
      if (map.touchZoom) map.touchZoom.enable();
      if (lockBtn) {
        lockBtn.textContent = 'PAN';
        lockBtn.className = 'min-h-[28px] px-2 py-0.5 border border-[#43d98a]/70 bg-[#0D1E16] text-[#43d98a] font-semibold';
      }
    }
  };
  applyLockState();
  lockBtn?.addEventListener('click', () => {
    _genInsetMapLocked = !_genInsetMapLocked;
    applyLockState();
  });

  const lblBtn = document.getElementById('gen-inset-lbl-btn');
  lblBtn?.addEventListener('click', () => {
    _genInsetLabelsOn = !_genInsetLabelsOn;
    if (_genInsetLabelsOn) {
      if (_genInsetRefLabelsLayer && !map.hasLayer(_genInsetRefLabelsLayer)) _genInsetRefLabelsLayer.addTo(map);
      lblBtn.className = 'min-h-[28px] px-2 py-0.5 border border-[#00d4ff] bg-[#071A21] text-[#00d4ff] font-semibold';
    } else {
      if (_genInsetRefLabelsLayer && map.hasLayer(_genInsetRefLabelsLayer)) map.removeLayer(_genInsetRefLabelsLayer);
      lblBtn.className = 'min-h-[28px] px-2 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[#8E8E98]';
    }
    renderPins();
  });

  const expandBtn = document.getElementById('gen-inset-expand-btn');
  expandBtn?.addEventListener('click', () => {
    _genInsetExpanded = !_genInsetExpanded;
    el.style.height = _genInsetExpanded ? '460px' : '270px';
    expandBtn.textContent = _genInsetExpanded ? 'COMPACT' : 'EXPAND';
    setTimeout(() => map.invalidateSize(false), 180);
  });

  const presets = getQuickPresets(d);
  const applyPreset = (presetId) => {
    const p = presets.find(x => x.id === presetId) || presets[0];
    if (!p) return;
    document.querySelectorAll('[data-inset-preset]').forEach(b => {
      const act = b.dataset.insetPreset === p.id;
      b.className = act
        ? 'whitespace-nowrap min-h-[28px] px-2 py-0.5 border font-mono text-[9.5px] border-[#00d4ff] bg-[#071A21] text-[#00d4ff] font-semibold'
        : 'whitespace-nowrap min-h-[28px] px-2 py-0.5 border font-mono text-[9.5px] border-[#2A2A32] bg-[#0D0D10] text-[#C7C7CF] hover:border-[#5D7F9E]';
    });
    if (p.bounds && Array.isArray(p.bounds) && p.bounds.length === 2) {
      map.fitBounds(p.bounds, { padding: [12, 12] });
    } else if (Number.isFinite(p.lat) && Number.isFinite(p.lon)) {
      map.setView([p.lat, p.lon], p.zoom || 8, { animate: true });
    }
  };

  document.querySelectorAll('[data-inset-preset]').forEach(btn => {
    btn.addEventListener('click', () => applyPreset(btn.dataset.insetPreset));
  });

  document.querySelectorAll('[data-inset-focus-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.insetFocusId;
      const node = (d.nodes || []).find(x => x.id === id);
      if (node) {
        map.setView([node.lat, node.lon], Math.max(map.getZoom(), 9), { animate: true });
        showNodeDetail(node);
        detailCard?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  });

  const liveBtn = document.getElementById('gen-inset-live-btn');
  const statusEl = document.getElementById('gen-inset-live-status');
  liveBtn?.addEventListener('click', async () => {
    if (!_genInsetLiveGroup) return;
    _genInsetLiveGroup.clearLayers();
    if (statusEl) statusEl.textContent = 'Querying public adsb.lol & Open Waters AIS transponders (EMCON applies)…';
    const b = map.getBounds();
    const c = map.getCenter();
    let acCount = 0, aisCount = 0;
    try {
      const r1 = await fetch(`https://api.adsb.lol/v2/lat/${c.lat.toFixed(2)}/lon/${c.lng.toFixed(2)}/dist/250`, { cache: 'no-store' });
      if (r1.ok) {
        const j = await r1.json();
        (j.ac || []).slice(0, 80).forEach(ac => {
          if (Number.isFinite(ac.lat) && Number.isFinite(ac.lon)) {
            acCount++;
            window.L.circleMarker([ac.lat, ac.lon], { radius: 3, color: '#00d4ff', fillColor: '#00d4ff', fillOpacity: 0.85, weight: 1 })
              .on('click', () => showNodeDetail({ id: ac.hex || 'ADS-B', name: `AIR: ${ac.flight || ac.hex || 'ADS-B'}`, lat: ac.lat, lon: ac.lon, affiliation: 'neutral', grade: 'Live ADS-B', role: 'Public Transponder', status: `${ac.alt_baro || '—'} ft`, detail: 'EMCON: combat aircraft typically disable transponders.' }))
              .addTo(_genInsetLiveGroup);
          }
        });
      }
    } catch (_) {}
    try {
      const latS = Math.max(-90, b.getSouth()).toFixed(2), latN = Math.min(90, b.getNorth()).toFixed(2);
      const lonW = Math.max(-180, b.getWest()).toFixed(2), lonE = Math.min(180, b.getEast()).toFixed(2);
      const r2 = await fetch(`https://ais.openwaters.io/v1/vessels?bbox=${latS},${lonW},${latN},${lonE}&max_age=30m`, { cache: 'no-store' });
      if (r2.ok) {
        const g = await r2.json();
        (g.features || []).slice(0, 80).forEach(ft => {
          const coords = ft.geometry?.coordinates;
          if (Array.isArray(coords) && coords.length === 2) {
            aisCount++;
            window.L.circleMarker([coords[1], coords[0]], { radius: 3, color: '#43d98a', fillColor: '#43d98a', fillOpacity: 0.85, weight: 1 })
              .on('click', () => showNodeDetail({ id: String(ft.properties?.mmsi || 'AIS'), name: `AIS: ${ft.properties?.name || ft.properties?.mmsi || 'Vessel'}`, lat: coords[1], lon: coords[0], affiliation: 'neutral', grade: 'Live AIS', role: 'Open Waters Vessel', status: 'Active', detail: 'EMCON: warships typically disable AIS transponders.' }))
              .addTo(_genInsetLiveGroup);
          }
        });
      }
    } catch (_) {}
    if (statusEl) statusEl.textContent = `Live feed: ${acCount} ADS-B · ${aisCount} AIS (EMCON applies) · Esri World Imagery z19`;
  });

  renderPins();
  applyPreset('theater');
  setTimeout(() => { try { map.invalidateSize(false); applyPreset('theater'); } catch (_) {} }, 140);
}
