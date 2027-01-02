// GTRAX Risk-Calculus & Dossier Priority Matrix (SC-01..SC-23)
// Pure inline SVG quadrant scatter plot (zero external chart library), mobile-light & read-only.
import { state, esc } from './utils.js?v=3.0b11';
import { freshnessBadgeHtml } from './freshness.js?v=3.0b11';
import { openScenarioDossier } from './dossiers.js?v=3.0b11';

const TIER_META = {
  BUILT:  { label: 'BUILT',  color: '#43d98a', badge: 'border-[#43d98a]/70 bg-[#0D1E16] text-[#43d98a]' },
  'TIER 1': { label: 'TIER 1', color: '#00d4ff', badge: 'border-[#00d4ff]/70 bg-[#071A21] text-[#00d4ff]' },
  'TIER 2': { label: 'TIER 2', color: '#f5c542', badge: 'border-[#f5c542]/70 bg-[#1D1808] text-[#f5c542]' },
  'TIER 3': { label: 'TIER 3', color: '#6b7a90', badge: 'border-[#6b7a90]/70 bg-[#11151B] text-[#9AA8BC]' },
};

const KEY_LABELS = new Set(['SC-02', 'SC-16', 'SC-03', 'SC-21', 'SC-20', 'SC-23']);
// Per-node label offsets to prevent overlap inside tight clusters
const LABEL_OFFSETS = {
  'SC-02': { dx: -8, dy: -10, anchor: 'end' },
  'SC-16': { dx: -9, dy: 4, anchor: 'end' },
  'SC-03': { dx: -9, dy: -8, anchor: 'end' },
  'SC-21': { dx: -9, dy: -8, anchor: 'end' },
  'SC-20': { dx: 9, dy: 4, anchor: 'start' },
  'SC-23': { dx: 9, dy: -8, anchor: 'start' },
};

const rmState = {
  loaded: false,
  loading: false,
  error: '',
  data: null,
  collapsed: false,
  tierFilter: 'ALL', // 'ALL' | 'TIER 1' | 'TIER 2' | 'TIER 3'
  selectedId: 'SC-02',
  showAllRows: false,
};

function hydrateFromLiveSnapshot() {
  const live = state.data?.riskMatrix;
  if (!live || !Array.isArray(live.scenarios) || !live.scenarios.length) return false;
  rmState.data = live;
  rmState.loaded = true;
  rmState.error = '';
  return true;
}

function ensureLoaded(hostId) {
  if (hydrateFromLiveSnapshot()) return;
  if (rmState.loaded || rmState.loading) return;
  rmState.loading = true;
  fetch('./data/risk_matrix.json?v=3.0b11', { cache: 'no-cache' })
    .then(r => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    })
    .then(json => {
      rmState.data = json;
      rmState.loaded = true;
      rmState.error = '';
    })
    .catch(err => {
      rmState.error = err?.message || 'Unable to load risk_matrix.json';
      rmState.loaded = true;
    })
    .finally(() => {
      rmState.loading = false;
      renderRiskMatrixPanel(hostId);
    });
}

function buildQuadrantSvg(scenarios, selectedId) {
  const W = 640;
  const H = 310;
  const padL = 52;
  const padR = 24;
  const padT = 24;
  const padB = 38;
  const pw = W - padL - padR;
  const ph = H - padT - padB;
  const toX = v => padL + (Math.max(0, Math.min(100, Number(v) || 0)) / 100) * pw;
  const toY = v => padT + (1 - Math.max(0, Math.min(100, Number(v) || 0)) / 100) * ph;
  const midX = toX(50);
  const midY = toY(50);

  const dots = scenarios.map(s => {
    const cx = toX(s.xVal);
    const cy = toY(s.yVal);
    const tm = TIER_META[s.tier] || TIER_META['TIER 3'];
    const isSel = s.scId === selectedId;
    const isKey = KEY_LABELS.has(s.scId);
    const r = isSel ? 7 : (s.tier === 'BUILT' ? 6 : (isKey ? 5.5 : 4.2));
    const off = LABEL_OFFSETS[s.scId] || { dx: 7, dy: -6, anchor: 'start' };
    const lbl = (isKey || isSel)
      ? `<text x="${(cx + off.dx).toFixed(1)}" y="${(cy + off.dy).toFixed(1)}" text-anchor="${off.anchor}" fill="${isSel ? '#FFFFFF' : tm.color}" font-family="JetBrains Mono, monospace" font-size="${isSel ? '10' : '9'}" font-weight="${isSel ? '700' : '600'}" pointer-events="none">${esc(s.scId)}</text>`
      : '';
    const ring = isSel
      ? `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r + 4).toFixed(1)}" fill="none" stroke="${tm.color}" stroke-width="1.2" stroke-opacity="0.75" stroke-dasharray="3 2" pointer-events="none" />`
      : '';
    return `<g class="rm-dot cursor-pointer" data-rm-id="${esc(s.scId)}">
      ${ring}
      <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}" fill="${tm.color}" fill-opacity="${isSel ? '1' : '0.88'}" stroke="#050507" stroke-width="1.2">
        <title>${esc(s.scId)}: ${esc(s.title)} — ${s.totalScore}/100 (${esc(s.tierLabel)})</title>
      </circle>
      ${lbl}
    </g>`;
  }).join('');

  return `<svg viewBox="0 0 ${W} ${H}" class="w-full h-auto bg-[#06070A] border border-[#1E1E24]" role="img" aria-label="Dossier Priority Quadrant Scatter Plot">
    <rect x="${midX}" y="${padT}" width="${padL + pw - midX}" height="${midY - padT}" fill="#00d4ff" fill-opacity="0.035"/>
    <rect x="${padL}" y="${padT}" width="${pw}" height="${ph}" fill="none" stroke="#1E1E24" stroke-width="1"/>
    <line x1="${midX}" y1="${padT}" x2="${midX}" y2="${padT + ph}" stroke="#2D3542" stroke-width="1" stroke-dasharray="4 4"/>
    <line x1="${padL}" y1="${midY}" x2="${padL + pw}" y2="${midY}" stroke="#2D3542" stroke-width="1" stroke-dasharray="4 4"/>
    <text x="${padL + pw - 8}" y="${padT + 14}" text-anchor="end" fill="#00d4ff" font-family="JetBrains Mono, monospace" font-size="9" font-weight="600" opacity="0.85">BUILD NEXT</text>
    <text x="${padL + 8}" y="${padT + 14}" text-anchor="start" fill="#f5c542" font-family="JetBrains Mono, monospace" font-size="9" opacity="0.72">QUICK TACTICAL</text>
    <text x="${padL + pw - 8}" y="${padT + ph - 8}" text-anchor="end" fill="#9AA8BC" font-family="JetBrains Mono, monospace" font-size="9" opacity="0.72">MONITOR / HIGH IMPACT</text>
    <text x="${padL + 8}" y="${padT + ph - 8}" text-anchor="start" fill="#6b7a90" font-family="JetBrains Mono, monospace" font-size="9" opacity="0.75">DEFER</text>
    <text x="${padL + pw / 2}" y="${H - 10}" text-anchor="middle" fill="#8E8E98" font-family="JetBrains Mono, monospace" font-size="9.5">CAPITAL IMPACT &amp; TRADEABILITY →</text>
    <text x="14" y="${padT + ph / 2}" text-anchor="middle" fill="#8E8E98" font-family="JetBrains Mono, monospace" font-size="9.5" transform="rotate(-90 14 ${padT + ph / 2})">PROB.-WEIGHTED URGENCY / CATALYST →</text>
    <text x="${padL}" y="${padT + ph + 13}" text-anchor="start" fill="#5E5E68" font-family="JetBrains Mono, monospace" font-size="8">Low</text>
    <text x="${padL + pw}" y="${padT + ph + 13}" text-anchor="end" fill="#5E5E68" font-family="JetBrains Mono, monospace" font-size="8">High</text>
    <text x="${padL - 6}" y="${padT + 4}" text-anchor="end" fill="#5E5E68" font-family="JetBrains Mono, monospace" font-size="8">High</text>
    <text x="${padL - 6}" y="${padT + ph}" text-anchor="end" fill="#5E5E68" font-family="JetBrains Mono, monospace" font-size="8">Low</text>
    ${dots}
  </svg>`;
}


let _econStatsCache = null;
let _econStatsLoading = false;
function ensureEconStats(hostId) {
  if (_econStatsCache || _econStatsLoading) return;
  _econStatsLoading = true;
  fetch('./data/iran_econ_stats.json?v=3.0b11', { cache: 'no-store' })
    .then(r => (r.ok ? r.json() : null))
    .then(d => { _econStatsCache = d; })
    .catch(() => { _econStatsCache = null; })
    .finally(() => {
      _econStatsLoading = false;
      if (_econStatsCache) renderRiskMatrixPanel(hostId);
    });
}

function renderLeadBacktestBlock(data) {
  const bt = data?.retrospectiveBacktest;
  if (!bt || !Array.isArray(bt.cases)) return '';
  return `
    <div class="mt-3 border-t border-[#1E1E24] pt-3 space-y-2">
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <div class="text-[11px] font-semibold text-[#E8E8EC]">72-Hour Pre-Kinetic Indicator Model &amp; Retrospective Calibration</div>
        <div class="text-[11px] text-[#f5c542]">${esc(bt.disclaimer || 'Retrospective Calibration (not live alpha / guaranteed prediction)')}</div>
      </div>
      <div class="text-[11px] text-[#9BA3B0]">
        Formula: <strong class="text-[#E8E8EC]">40%</strong> Hard Physical · <strong class="text-[#E8E8EC]">25%</strong> Exec/Command Tempo · <strong class="text-[#E8E8EC]">15%</strong> Calendar Compression · <strong class="text-[#E8E8EC]">10%</strong> Proxy Coupling · <strong class="text-[#E8E8EC]">10%</strong> CI/Anomaly Overlay.
        <span class="text-[#f5c542]">⚑</span> = Rhetorical Decoupling (never downgrades hard signals).
      </div>
      <div class="gt-table-scroll overflow-x-auto border border-[#1E1E24]">
        <table class="w-full text-left font-mono text-[11px] border-collapse">
          <thead class="bg-[#08080A] text-[#8E8E98] border-b border-[#1E1E24]">
            <tr>
              <th class="py-1.5 px-2">Historical Case</th>
              <th class="py-1.5 px-2 text-right">Legacy (T-72/24/0)</th>
              <th class="py-1.5 px-2 text-right">Lead 72h (T-72/24/0)</th>
              <th class="py-1.5 px-2">Observed Signal Divergence</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#1E1E24]">
            ${bt.cases.map(c => `<tr class="bg-[#0A0B0F]">
              <td class="py-1.5 px-2 font-semibold text-[#E8E8EC] whitespace-nowrap">${esc(c.case)}</td>
              <td class="py-1.5 px-2 text-right tabular-nums text-[#9BA3B0] whitespace-nowrap">${c.legacyT72} → ${c.legacyT24} → ${c.legacyT0}</td>
              <td class="py-1.5 px-2 text-right tabular-nums text-[#00d4ff] font-semibold whitespace-nowrap">${c.leadT72} → ${c.leadT24} → ${c.leadT0}</td>
              <td class="py-1.5 px-2 text-[#C7C7CF]">${esc(c.keyDivergence)}</td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderEconStatsBlock(d) {
  if (!d) return '';
  return `
    <div class="mt-3 border-t border-[#1E1E24] pt-3 space-y-2.5">
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <div class="text-[11px] font-semibold text-[#E8E8EC]">Iran / Hormuz Statistical &amp; Economic Impact Baseline</div>
        <div class="text-[11px] text-[#8E8E98]">${esc(d.disclaimer || 'Analytic Model Range · Correlation ≠ Causation · Not Financial Advice')}</div>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px]">
        <div class="bg-[#08080A] border border-[#1E1E24] p-2 space-y-1">
          <div class="font-semibold text-[#4aa3ff]">Maritime Attrition (2026)</div>
          ${(d.maritimeAttrition || []).map(x => `<div><strong class="text-[#E8E8EC]">${esc(x.source)}:</strong> <span class="text-[#C7C7CF]">${esc(x.metric)}</span></div>`).join('')}
        </div>
        <div class="bg-[#08080A] border border-[#1E1E24] p-2 space-y-1">
          <div class="font-semibold text-[#ff8a8e]">Defense / Equipment Loss</div>
          ${(d.defenseEquipmentLoss || []).map(x => `<div><strong class="text-[#E8E8EC]">${esc(x.item)}:</strong> <span class="text-[#C7C7CF]">${esc(x.value)}</span></div>`).join('')}
        </div>
        <div class="bg-[#08080A] border border-[#1E1E24] p-2 space-y-1">
          <div class="font-semibold text-[#43d98a]">Macro / Commodity Baseline</div>
          ${(d.macroBaseline || []).map(x => `<div><strong class="text-[#E8E8EC]">${esc(x.indicator)}:</strong> <span class="text-[#C7C7CF]">${esc(x.value)}</span></div>`).join('')}
        </div>
      </div>
      <div class="gt-table-scroll overflow-x-auto border border-[#1E1E24]">
        <table class="w-full text-left font-mono text-[11px] border-collapse">
          <thead class="bg-[#08080A] text-[#8E8E98] border-b border-[#1E1E24]">
            <tr>
              <th class="py-1.5 px-2">Scenario Band</th>
              <th class="py-1.5 px-2">Brent Range</th>
              <th class="py-1.5 px-2">Freight / Insurance</th>
              <th class="py-1.5 px-2">Rates / Inflation</th>
              <th class="py-1.5 px-2">Corollaries</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#1E1E24]">
            ${(d.sensitivityBands || []).map(b => `<tr class="bg-[#0A0B0F]">
              <td class="py-1.5 px-2 font-semibold text-[#E8E8EC] whitespace-nowrap">${esc(b.band)}</td>
              <td class="py-1.5 px-2 text-[#f5c542] whitespace-nowrap">${esc(b.brentRange)}</td>
              <td class="py-1.5 px-2 text-[#C7C7CF]">${esc(b.freightInsurance)}</td>
              <td class="py-1.5 px-2 text-[#C7C7CF]">${esc(b.ratesInflation)}</td>
              <td class="py-1.5 px-2 text-[#A9B4DF]">${esc(b.sectorCorollaries)}</td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

export function renderRiskMatrixPanel(hostId = 'dossier-risk-matrix-panel') {
  const host = document.getElementById(hostId);
  if (!host) return;
  hydrateFromLiveSnapshot();
  if (!rmState.loaded) {
    host.innerHTML = `<div class="bg-[#0D0D10] border border-[#1E1E24] p-3 text-[10px] font-mono text-[#8E8E98]">Loading Dossier Priority &amp; Risk-Calculus Matrix…</div>`;
    ensureLoaded(hostId);
    return;
  }
  if (rmState.error || !rmState.data) {
    host.innerHTML = `<div class="bg-[#0D0D10] border border-[#9E7A38]/50 p-3 text-[10px] font-mono text-[#E6C987]">Risk matrix unavailable (${esc(rmState.error || 'empty data')}).</div>`;
    return;
  }

  const all = Array.isArray(rmState.data.scenarios) ? rmState.data.scenarios : [];
  const filtered = rmState.tierFilter === 'ALL'
    ? all
    : all.filter(s => s.tier === rmState.tierFilter || (rmState.tierFilter === 'TIER 1' && s.tier === 'BUILT'));
  const visibleRows = rmState.showAllRows ? filtered : filtered.slice(0, 6);
  const selected = all.find(s => s.scId === rmState.selectedId) || filtered[0] || all[0];
  const selMeta = selected ? (TIER_META[selected.tier] || TIER_META['TIER 3']) : TIER_META['TIER 3'];
  const lens = state.lens || 'all';
  ensureEconStats(hostId);
  const freshBadge = freshnessBadgeHtml(rmState.data.generatedAt || rmState.data.asOfDtg);

  const counts = {
    ALL: all.length,
    'TIER 1': all.filter(s => s.tier === 'TIER 1').length,
    'TIER 2': all.filter(s => s.tier === 'TIER 2').length,
    'TIER 3': all.filter(s => s.tier === 'TIER 3').length,
  };

  host.innerHTML = `
    <section class="bg-[#0D0D10] border border-[#1E1E24] overflow-hidden">
      <div class="px-3 py-2 flex flex-wrap items-center justify-between gap-2 bg-[#08080A] border-b ${rmState.collapsed ? 'border-transparent' : 'border-[#1E1E24]'}">
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" id="rm-collapse-btn" class="text-[11px] font-semibold uppercase tracking-wider text-[#00d4ff] hover:text-[#E8E8EC] flex items-center gap-1.5">
            <span>${rmState.collapsed ? '▸' : '▾'}</span>
            <span>Dossier Priority &amp; Risk-Calculus Matrix (${all.length})</span>
          </button>
          ${freshBadge}
          <span class="px-1.5 py-0.5 border border-[#43d98a]/50 bg-[#0D1E16] text-[9px] font-mono text-[#43d98a]">TOP: SC-02 (95) · SC-16 (93) · SC-03 (90)</span>
        </div>
        <div class="flex flex-wrap items-center gap-1 text-[9px] font-mono">
          ${['ALL', 'TIER 1', 'TIER 2', 'TIER 3'].map(t => `
            <button type="button" data-rm-tier="${t}" class="px-2 py-0.5 border uppercase transition ${rmState.tierFilter === t ? 'border-[#00d4ff] bg-[#071A21] text-[#00d4ff]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}">${t} (${counts[t]})</button>
          `).join('')}
        </div>
      </div>

      ${rmState.collapsed ? '' : `
        <div class="p-3 space-y-3">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
            <div class="lg:col-span-7 space-y-1.5">
              ${buildQuadrantSvg(filtered, selected?.scId)}
              <div class="flex flex-wrap items-center gap-3 text-[9px] font-mono text-[#8E8E98]">
                <span><span class="inline-block w-2 h-2 rounded-full bg-[#43d98a] mr-1 align-middle"></span>BUILT</span>
                <span><span class="inline-block w-2 h-2 rounded-full bg-[#00d4ff] mr-1 align-middle"></span>Tier 1 — Build Next</span>
                <span><span class="inline-block w-2 h-2 rounded-full bg-[#f5c542] mr-1 align-middle"></span>Tier 2 — Watch / Q1</span>
                <span><span class="inline-block w-2 h-2 rounded-full bg-[#6b7a90] mr-1 align-middle"></span>Tier 3 — Defer</span>
                <span class="ml-auto text-[#5E5E68]">ARC-050/051 framed · Click dot or row</span>
              </div>
            </div>

            <div class="lg:col-span-5 bg-[#08080A] border border-[#1E1E24] p-3 text-[10px] font-mono space-y-2">
              ${selected ? `
                <div class="flex items-start justify-between gap-2 border-b border-[#1E1E24] pb-2">
                  <div>
                    <div class="text-xs font-semibold text-[#E8E8EC]">${esc(selected.scId)} — ${esc(selected.title)}</div>
                    <div class="text-[9px] text-[#8E8E98] mt-0.5">${esc(selected.probability)} · ${esc(selected.horizon)} · Evidence: <span class="${lens === 'policymaker' ? 'text-[#A9B4DF] font-semibold' : ''}">${esc(selected.evidenceGrade)}</span></div>
                  </div>
                  <div class="text-right shrink-0">
                    <div class="text-base font-bold leading-none" style="color:${selMeta.color};">${selected.totalScore}</div>
                    <div class="text-[8px] text-[#5E5E68]">/100</div>
                  </div>
                </div>
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="px-1.5 py-0.5 border text-[9px] uppercase ${selMeta.badge}">${esc(selected.tierLabel)}</span>
                  ${selected.dossierBuilt ? `<button type="button" id="rm-open-dossier-btn" class="px-2 py-0.5 border border-[#43d98a] bg-[#0D1E16] text-[#43d98a] hover:text-[#FFFFFF] text-[9px]">Open Dossier →</button>` : ''}
                </div>
                <div class="grid grid-cols-3 gap-1.5 text-[9px]">
                  <div class="bg-[#0D0D10] border ${lens === 'capital' ? 'border-[#2F7D57]/70' : 'border-[#1E1E24]'} p-1.5"><span class="text-[#5E5E68] block">Cap Impact (25%)</span><strong class="text-[#E8E8EC]">${selected.subScores.capitalImpact}/5</strong></div>
                  <div class="bg-[#0D0D10] border ${lens === 'capital' ? 'border-[#2F7D57]/70' : 'border-[#1E1E24]'} p-1.5"><span class="text-[#5E5E68] block">Tradeable (20%)</span><strong class="text-[#E8E8EC]">${selected.subScores.tradeActionability}/5</strong></div>
                  <div class="bg-[#0D0D10] border border-[#1E1E24] p-1.5"><span class="text-[#5E5E68] block">Buyer Pull (20%)</span><strong class="text-[#E8E8EC]">${selected.subScores.buyerPull}/5</strong></div>
                  <div class="bg-[#0D0D10] border ${lens === 'military' ? 'border-[#9E7A38]/70' : 'border-[#1E1E24]'} p-1.5"><span class="text-[#5E5E68] block">Catalyst (15%)</span><strong class="text-[#E8E8EC]">${selected.subScores.nearTermCatalyst}/5</strong></div>
                  <div class="bg-[#0D0D10] border ${lens === 'policymaker' ? 'border-[#5D7F9E]/70' : 'border-[#1E1E24]'} p-1.5"><span class="text-[#5E5E68] block">OSINT Edge (10%)</span><strong class="text-[#E8E8EC]">${selected.subScores.osintEdge}/5</strong></div>
                  <div class="bg-[#0D0D10] border border-[#1E1E24] p-1.5"><span class="text-[#5E5E68] block">Build Eff. (10%)</span><strong class="text-[#E8E8EC]">${selected.subScores.buildEfficiency}/5</strong></div>
                  <div class="bg-[#0D0D10] border border-[#ff5a5f]/40 p-1.5 col-span-3"><span class="text-[#8E8E98]">CI Exposure (overlay, 0–5):</span> <strong class="text-[#ff8a8e]">${selected.subScores.ciExposure ?? 3}/5</strong></div>
                </div>
                <div class="space-y-1 text-[9.5px] leading-relaxed">
                  <div><span class="text-[#5E5E68]">Key DTG:</span> <span class="${lens === 'military' ? 'text-[#E6C987] font-semibold' : 'text-[#E6C987]'}">${esc(selected.keyDtg)}</span></div>
                  <div><span class="text-[#5E5E68]">Tickers:</span> <span class="${lens === 'capital' ? 'text-[#7ee8b2] font-semibold' : 'text-[#A9B4DF]'}">${esc(selected.primaryTickers)}</span></div>
                  <div><span class="text-[#5E5E68]">Buyer Hook:</span> <span class="${lens === 'policymaker' ? 'text-[#E8E8EC] font-semibold' : 'text-[#C7C7CF]'}">${esc(selected.buyerHook)}</span></div>
                </div>
              ` : ''}
            </div>
          </div>

          <div class="gt-table-scroll overflow-x-auto border border-[#1E1E24]">
            <table class="w-full text-left font-mono text-[10px] border-collapse">
              <thead class="bg-[#08080A] text-[#8E8E98] uppercase text-[9px] border-b border-[#1E1E24]">
                <tr>
                  <th class="py-1.5 px-2">Scenario</th>
                  <th class="py-1.5 px-2 text-right">Score</th>
                  <th class="py-1.5 px-2 text-right">Lead 72h</th>
                  <th class="py-1.5 px-2 text-right hidden sm:table-cell">CI</th>
                  <th class="py-1.5 px-2">Tier</th>
                  <th class="py-1.5 px-2 hidden sm:table-cell">Key DTG</th>
                  <th class="py-1.5 px-2 hidden md:table-cell">Primary Tickers</th>
                  <th class="py-1.5 px-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#1E1E24]">
                ${visibleRows.map(s => {
                  const tm = TIER_META[s.tier] || TIER_META['TIER 3'];
                  const isSel = s.scId === selected?.scId;
                  return `<tr class="rm-row cursor-pointer ${isSel ? 'bg-[#111922]' : 'bg-[#0A0B0F] hover:bg-[#111319]'}" data-rm-id="${esc(s.scId)}">
                    <td class="py-1.5 px-2 text-[#E8E8EC]"><strong style="color:${tm.color};">${esc(s.scId)}</strong> ${esc(s.title)}</td>
                    <td class="py-1.5 px-2 text-right tabular-nums font-semibold" style="color:${tm.color};">${s.totalScore}</td>
                    <td class="py-1.5 px-2 text-right tabular-nums whitespace-nowrap font-semibold text-[#00d4ff]">${s.kineticLeadScore ?? '—'}${s.leadSignals?.rhetoricalDecoupling ? ' <span class="text-[#f5c542]" title="Rhetorical Decoupling Flag: calming statements diverge from hard physical signals">⚑</span>' : ''}</td>
                    <td class="py-1.5 px-2 text-right tabular-nums text-[#ff8a8e] hidden sm:table-cell">${s.subScores?.ciExposure ?? 3}/5</td>
                    <td class="py-1.5 px-2"><span class="px-1 py-0.5 border text-[8.5px] whitespace-nowrap ${tm.badge}">${esc(s.tier)}</span></td>
                    <td class="py-1.5 px-2 text-[#E6C987] hidden sm:table-cell">${esc(s.keyDtg)}</td>
                    <td class="py-1.5 px-2 text-[#A9B4DF] hidden md:table-cell">${esc(s.primaryTickers)}</td>
                    <td class="py-1.5 px-2 text-right whitespace-nowrap">
                      ${s.dossierBuilt
                        ? `<button type="button" class="rm-open-inline text-[#43d98a] underline text-[9px]" data-rm-open="${esc(s.scId)}">Open Dossier →</button>`
                        : `<span class="text-[#5E5E68] text-[9px]">${esc(s.status)}</span>`}
                    </td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 text-[9px] font-mono text-[#5E5E68]">
            <span>Informational research only — not personalized financial advice. Correlation ≠ causation.</span>
            ${filtered.length > 6 ? `<button type="button" id="rm-toggle-all-btn" class="px-2 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[#A9B4DF] hover:text-[#E8E8EC]">${rmState.showAllRows ? 'Show Top 6' : `Show All ${filtered.length}`}</button>` : ''}
          </div>
          ${renderLeadBacktestBlock(rmState.data)}
          ${renderEconStatsBlock(_econStatsCache)}
        </div>
      `}
    </section>
  `;

  document.getElementById('rm-collapse-btn')?.addEventListener('click', () => {
    rmState.collapsed = !rmState.collapsed;
    renderRiskMatrixPanel(hostId);
  });
  host.querySelectorAll('[data-rm-tier]').forEach(btn => btn.addEventListener('click', () => {
    rmState.tierFilter = btn.dataset.rmTier || 'ALL';
    rmState.showAllRows = false;
    renderRiskMatrixPanel(hostId);
  }));
  host.querySelectorAll('.rm-dot, .rm-row').forEach(el => el.addEventListener('click', () => {
    const id = el.dataset.rmId;
    if (id) {
      rmState.selectedId = id;
      renderRiskMatrixPanel(hostId);
    }
  }));
  document.getElementById('rm-toggle-all-btn')?.addEventListener('click', () => {
    rmState.showAllRows = !rmState.showAllRows;
    renderRiskMatrixPanel(hostId);
  });
  document.getElementById('rm-open-dossier-btn')?.addEventListener('click', () => {
    if (selected?.dossierBuilt) openScenarioDossier(selected.scId, 'defenseTerrain');
  });
  host.querySelectorAll('.rm-open-inline').forEach(btn => btn.addEventListener('click', e => {
    e.stopPropagation();
    openScenarioDossier(btn.dataset.rmOpen, 'defenseTerrain');
  }));
}
