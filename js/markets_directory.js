// GTRAX — International Cross-Market Corollary & Exposure Directory (119 public instruments)
// Exposure & Corollary Directory ONLY — zero fabricated live quotes; correlation != causation.
import { state, esc, safeUrl } from './utils.js?v=3.0b10';
import { freshnessBadgeHtml, parseGtraxDate } from './freshness.js?v=3.0b10';

const mdState = {
  loaded: false,
  loading: false,
  error: '',
  data: null,
  collapsed: false,
  viewMode: 'cards', // 'cards' | 'table'
  search: '',
  region: 'ALL',
  assetClass: 'ALL',
  sector: 'ALL',
  benchmark: 'ALL', // 'ALL' | 'ALLIED_GLOBAL' | 'BENCHMARK_ONLY'
  scenario: 'ALL',
  limit: 36,
};

function assetBadgeCls(ac) {
  switch (ac) {
    case 'ETF': return 'border-[#4aa3ff]/60 bg-[#0D1826] text-[#8ec5ff]';
    case 'Commodity': return 'border-[#f5c542]/60 bg-[#1D1808] text-[#f5c542]';
    case 'FX': return 'border-[#43d98a]/60 bg-[#0D1E16] text-[#7ee8b2]';
    case 'Volatility / Credit': return 'border-[#c084fc]/60 bg-[#1B1024] text-[#d8b4fe]';
    case 'Benchmark': return 'border-[#5D7F9E]/60 bg-[#0D131B] text-[#A9B4DF]';
    default: return 'border-[#00d4ff]/55 bg-[#071A21] text-[#00d4ff]';
  }
}

function postureCls(p) {
  const s = String(p || '').toUpperCase();
  if (s.includes('OFF/DEF')) return 'border-[#c084fc]/60 bg-[#1B1024] text-[#d8b4fe]';
  if (s === 'OFF') return 'border-[#ff5a5f]/60 bg-[#241013] text-[#ff8a8e]';
  if (s === 'DEF') return 'border-[#4aa3ff]/60 bg-[#0D1826] text-[#8ec5ff]';
  if (s === 'COROLLARY') return 'border-[#2A2A32] bg-[#0D0D10] text-[#8E8E98]';
  return 'border-[#43d98a]/60 bg-[#0D1E16] text-[#7ee8b2]';
}

function catalystChipHtml(catStr) {
  if (!catStr) return '';
  const dt = parseGtraxDate(catStr);
  if (dt) {
    const daysOut = Math.ceil((dt.getTime() - Date.now()) / 86400000);
    const tLabel = daysOut >= 0 ? `T-${daysOut}d` : `D+${Math.abs(daysOut)}`;
    const tone = daysOut >= 0 && daysOut <= 30 ? 'text-[#ff8a8e]' : 'text-[#E6C987]';
    return `<div class="text-[9px] font-mono ${tone} truncate" title="${esc(catStr)}">Catalyst: ${esc(tLabel)} · ${esc(catStr)}</div>`;
  }
  return `<div class="text-[9px] font-mono text-[#E6C987] truncate" title="${esc(catStr)}">Catalyst: ${esc(catStr)}</div>`;
}

function lensBorderCls(it, lens) {
  if (it.benchmarkFlag === 'BENCHMARK_ONLY') return 'border-[#ff5a5f]/55';
  const l = String(lens || 'all').toLowerCase();
  if (l === 'military' && (it.posture === 'OFF' || it.posture === 'DEF' || it.posture === 'OFF/DEF')) {
    return 'border-[#9E7A38]/75';
  }
  if (l === 'capital' && (it.assetClass === 'Equity' || it.assetClass === 'ETF' || it.nextCatalyst)) {
    return 'border-[#2F7D57]/70';
  }
  if (l === 'policymaker' && (it.linkedScenarios || []).some(s => s === 'SC-02' || s === 'SC-16' || s === 'SC-21')) {
    return 'border-[#5D7F9E]/75';
  }
  return 'border-[#1E1E24]';
}

function ensureLoaded(hostId) {
  if (mdState.loaded || mdState.loading) return;
  mdState.loading = true;
  fetch('./data/markets_directory.json?v=3.0b10', { cache: 'no-cache' })
    .then(r => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    })
    .then(json => {
      mdState.data = json;
      mdState.loaded = true;
      mdState.error = '';
    })
    .catch(err => {
      mdState.error = err?.message || 'Unable to load markets_directory.json';
      mdState.loaded = true;
    })
    .finally(() => {
      mdState.loading = false;
      renderMarketsDirectoryPanel(hostId);
    });
}

function renderCard(it, lens) {
  const isBm = it.benchmarkFlag === 'BENCHMARK_ONLY';
  const url = safeUrl(it.officialUrl || '');
  const scPills = (it.linkedScenarios || []).map(sc => `<span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] font-mono text-[8px] text-[#A9B4DF]">${esc(sc)}</span>`).join('');
  const innPills = (it.linkedInnovators || []).map(inn => `<span class="px-1.5 py-0.5 border border-[#00d4ff]/40 bg-[#071A21] font-mono text-[8px] text-[#00d4ff]">${esc(inn)}</span>`).join('');
  return `
    <article class="bg-[#08080A] border ${lensBorderCls(it, lens)} hover:border-[#2F3A4A] p-3 flex flex-col justify-between gap-2">
      <div class="space-y-1.5">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-1">
              <span class="font-mono text-[10px] font-bold ${isBm ? 'text-[#ff8a8e]' : 'text-[#00d4ff]'}">${esc(it.ticker)}</span>
              <span class="font-mono text-[8px] text-[#5E5E68]">${esc(it.exchange)}</span>
              <span class="px-1 py-0.5 border border-[#2A2A32] font-mono text-[8px] text-[#C7C7CF]">${esc(it.countryCode)}</span>
              ${isBm ? `<span class="px-1 py-0.5 border border-[#ff5a5f]/70 bg-[#241013] font-mono text-[7.5px] uppercase text-[#ff8a8e]">BENCHMARK ONLY</span>` : ''}
            </div>
            <h3 class="text-xs font-semibold text-[#E8E8EC] truncate mt-0.5">${esc(it.name)}</h3>
          </div>
          <div class="flex flex-col items-end gap-1 shrink-0">
            <span class="px-1.5 py-0.5 border font-mono text-[7.5px] uppercase ${assetBadgeCls(it.assetClass)}">${esc(it.assetClass)}</span>
            <span class="px-1 py-0.5 border font-mono text-[7.5px] uppercase ${postureCls(it.posture)}">${esc(it.posture)}</span>
          </div>
        </div>
        <div class="font-mono text-[9px] text-[#8E8E98]">${esc(it.sector)} · <span class="text-[#5E5E68]">${esc(it.region)}</span></div>
        <p class="text-[10px] text-[#E8E8EC]/90 leading-snug">${esc(it.briefDescription)}</p>
        <p class="text-[9px] text-[#8E8E98] leading-snug">${esc(it.sensitivityNote)}</p>
        ${catalystChipHtml(it.nextCatalyst)}
      </div>
      <div class="pt-2 border-t border-[#1E1E24] flex flex-wrap items-center justify-between gap-1.5">
        <div class="flex flex-wrap items-center gap-1">${scPills}${innPills}${freshnessBadgeHtml(it.lastUpdated, { compact: true })}</div>
        ${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="px-2 py-0.5 border border-[#00d4ff]/55 bg-[#071A21] text-[#00d4ff] hover:text-[#FFFFFF] font-mono text-[8.5px] shrink-0">Official IR ↗</a>` : ''}
      </div>
    </article>
  `;
}

function renderTable(rows) {
  return `
    <div class="overflow-x-auto border border-[#1E1E24]">
      <table class="w-full text-left font-mono text-[10px] border-collapse">
        <thead class="bg-[#08080A] text-[#8E8E98] uppercase text-[8.5px] border-b border-[#1E1E24]">
          <tr>
            <th class="py-1.5 px-2">Ticker / Exch</th>
            <th class="py-1.5 px-2">Name</th>
            <th class="py-1.5 px-2">CC / Region</th>
            <th class="py-1.5 px-2">Class / Sector</th>
            <th class="py-1.5 px-2 hidden md:table-cell">SC-* / INN-*</th>
            <th class="py-1.5 px-2 hidden lg:table-cell">Catalyst</th>
            <th class="py-1.5 px-2 text-right">IR / Ref</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[#1E1E24]">
          ${rows.map(it => {
            const isBm = it.benchmarkFlag === 'BENCHMARK_ONLY';
            const url = safeUrl(it.officialUrl || '');
            return `
              <tr class="bg-[#0A0B0F] hover:bg-[#111319]">
                <td class="py-1.5 px-2 whitespace-nowrap">
                  <strong class="${isBm ? 'text-[#ff8a8e]' : 'text-[#00d4ff]'}">${esc(it.ticker)}</strong>
                  <span class="block text-[8px] text-[#5E5E68]">${esc(it.exchange)}</span>
                </td>
                <td class="py-1.5 px-2 text-[#E8E8EC]">
                  ${esc(it.name)}
                  ${isBm ? `<span class="ml-1 px-1 py-0.2 border border-[#ff5a5f]/70 bg-[#241013] text-[7px] text-[#ff8a8e]">BMK</span>` : ''}
                </td>
                <td class="py-1.5 px-2 text-[#8E8E98] whitespace-nowrap">${esc(it.countryCode)} <span class="text-[#5E5E68]">· ${esc(it.region)}</span></td>
                <td class="py-1.5 px-2 whitespace-nowrap"><span class="px-1 py-0.5 border text-[7.5px] ${assetBadgeCls(it.assetClass)}">${esc(it.assetClass)}</span> <span class="text-[#8E8E98] text-[9px]">${esc(it.sector)}</span></td>
                <td class="py-1.5 px-2 hidden md:table-cell text-[#A9B4DF]">${esc([...(it.linkedScenarios||[]), ...(it.linkedInnovators||[])].join(', '))}</td>
                <td class="py-1.5 px-2 hidden lg:table-cell text-[#E6C987] max-w-[200px] truncate" title="${esc(it.nextCatalyst||'')}">${esc(it.nextCatalyst || '—')}</td>
                <td class="py-1.5 px-2 text-right whitespace-nowrap">${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="text-[#00d4ff] underline text-[9px]">IR ↗</a>` : '—'}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}


function buildEventToAssetStripHtml() {
  const feed = (state.data?.monitorFeed || []).filter(x => {
    const blob = `${x.tickers || ''} ${x.marketImpact || ''} ${x.summary || ''} ${x.headline || ''}`;
    return /\b(LMT|RTX|NOC|GD|LHX|PLTR|RHM|BA\.L|HII|KTOS|AVAV|MP|LYC|TSM|NVDA|CL=|BZ=|GC=|VIX|DXY|USD|EUR|CNY|JPY|XLE|ITA|DFEN|LNG|oil|freight|shipping|rare.earth|semiconductor|hormuz|tariff|sanction|copper|gold|defense)\b/i.test(blob);
  }).slice(0, 6);
  const catalysts = (state.data?.catalysts || []).slice(0, 12);
  if (!feed.length) return '';

  return `
    <div class="bg-[#08080A] border border-[#2A2A32] p-2.5 space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E1E24] pb-1">
        <div class="flex flex-wrap items-center gap-2">
          <span class="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#00d4ff]">Cross-Linked Event-to-Asset Monitor (${feed.length})</span>
          <span class="px-1.5 py-0.5 border border-[#9E7A38]/60 bg-[#1B1508] text-[#E6C987] font-mono text-[8px] uppercase">CORRELATION ≠ CAUSATION</span>
        </div>
        <span class="font-mono text-[8.5px] text-[#6E6E7A]">Discrete events → correlated equities / energy / freight / FX / vol</span>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
        ${feed.map(ev => {
          const title = ev.headline || ev.title || ev.summary || 'Tracked Event';
          const linkedCat = catalysts.find(c => {
            const kw = String(c.event || c.catalyst || '').toLowerCase().split(/\s+/).find(w => w.length >= 6);
            return kw && String(title).toLowerCase().includes(kw);
          });
          const status = /document|verified|confirmed/i.test(String(ev.verification || ev.status || '')) ? 'Documented' : /official/i.test(String(ev.verification || ev.status || '')) ? 'Official Claim' : 'Unverified / Monitor';
          const badgeCls = status === 'Documented' ? 'border-[#2F7D57]/60 bg-[#0D1E16] text-[#54A47D]' : status === 'Official Claim' ? 'border-[#5D7F9E]/60 bg-[#0B1116] text-[#8BB4D9]' : 'border-[#9E7A38]/60 bg-[#1B1508] text-[#E6C987]';
          const u = safeUrl(ev.url || '');
          return `
            <div class="border border-[#1E1E24] bg-[#0D0D10] p-2 space-y-1 flex flex-col justify-between">
              <div class="space-y-1">
                <div class="flex items-center justify-between gap-1 font-mono text-[8.5px]">
                  <span class="px-1 py-0.5 border uppercase ${badgeCls}">${esc(status)}</span>
                  <span class="text-[#6E6E7A]">${esc(ev.date || ev.dtg || '')}</span>
                </div>
                <div class="text-[10.5px] text-[#E8E8EC] leading-snug line-clamp-2" title="${esc(title)}">${esc(title)}</div>
              </div>
              <div class="space-y-0.5 pt-1 border-t border-[#1E1E24] font-mono text-[8.5px]">
                <div class="text-[#54A47D] truncate">${esc(ev.tickers || ev.marketImpact || 'Macro / Cross-Asset Corollary')}</div>
                <div class="flex items-center justify-between gap-1">
                  <span class="text-[#E6C987] truncate">${linkedCat ? `Catalyst: ${esc(linkedCat.date || linkedCat.dtg || 'TBD')}` : 'CORR ≠ CAUSATION'}</span>
                  ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" class="text-[#5D7F9E] underline shrink-0">Src ↗</a>` : ''}
                </div>
              </div>
            </div>`;
        }).join('')}
      </div>
    </div>
  `;
}

export function renderMarketsDirectoryPanel(hostId = 'markets-directory-panel') {
  const host = document.getElementById(hostId);
  if (!host) return;
  if (!mdState.loaded) {
    host.innerHTML = `<div class="bg-[#0D0D10] border border-[#1E1E24] p-3 text-[10px] font-mono text-[#8E8E98]">Loading International Cross-Market Corollary Directory…</div>`;
    ensureLoaded(hostId);
    return;
  }
  if (mdState.error || !mdState.data) {
    host.innerHTML = `<div class="bg-[#0D0D10] border border-[#9E7A38]/50 p-3 text-[10px] font-mono text-[#E6C987]">Markets directory unavailable (${esc(mdState.error || 'empty data')}).</div>`;
    return;
  }

  const all = Array.isArray(mdState.data.items) ? mdState.data.items : [];
  const counts = mdState.data.counts || {};
  const regions = ['ALL', ...(mdState.data.regions || [])];
  const assetClasses = ['ALL', ...(mdState.data.assetClasses || [])];
  const sectors = ['ALL', ...(mdState.data.sectors || [])];
  const scenarios = ['ALL', ...[...new Set(all.flatMap(x => x.linkedScenarios || []))].sort()];

  const q = mdState.search.trim().toLowerCase();
  const filtered = all.filter(it => {
    if (mdState.region !== 'ALL' && it.region !== mdState.region) return false;
    if (mdState.assetClass !== 'ALL' && it.assetClass !== mdState.assetClass) return false;
    if (mdState.sector !== 'ALL' && it.sector !== mdState.sector) return false;
    if (mdState.benchmark !== 'ALL' && it.benchmarkFlag !== mdState.benchmark) return false;
    if (mdState.scenario !== 'ALL' && !(it.linkedScenarios || []).includes(mdState.scenario)) return false;
    if (q) {
      const hay = `${it.ticker} ${it.exchange} ${it.name} ${it.countryCode} ${it.region} ${it.sector} ${it.briefDescription} ${it.sensitivityNote} ${(it.linkedScenarios||[]).join(' ')} ${(it.linkedInnovators||[]).join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const visible = filtered.slice(0, mdState.limit);
  const scLinkedCount = all.filter(x => (x.linkedScenarios || []).length > 0).length;
  const lens = state.lens || 'all';

  host.innerHTML = `
    <section class="bg-[#0D0D10] border border-[#1E1E24] overflow-hidden">
      <!-- Header -->
      <div class="px-3 py-2 flex flex-wrap items-center justify-between gap-2 bg-[#08080A] border-b ${mdState.collapsed ? 'border-transparent' : 'border-[#1E1E24]'}">
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" id="md-collapse-btn" class="text-[11px] font-semibold uppercase tracking-wider text-[#00d4ff] hover:text-[#E8E8EC] flex items-center gap-1.5">
            <span>${mdState.collapsed ? '▸' : '▾'}</span>
            <span>International Cross-Market Corollary &amp; Exposure Directory (${all.length})</span>
          </button>
          ${freshnessBadgeHtml(mdState.data.generatedAt || mdState.data.asOfDtg)}
        </div>
        <div class="flex items-center gap-1 font-mono text-[9px]">
          <button type="button" data-md-view="cards" class="px-2 py-0.5 border uppercase ${mdState.viewMode === 'cards' ? 'border-[#00d4ff] bg-[#071A21] text-[#00d4ff]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'}">Cards</button>
          <button type="button" data-md-view="table" class="px-2 py-0.5 border uppercase ${mdState.viewMode === 'table' ? 'border-[#00d4ff] bg-[#071A21] text-[#00d4ff]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'}">Table</button>
        </div>
      </div>

      ${mdState.collapsed ? '' : `
        <div class="p-3 space-y-2.5">
          <!-- Disclaimer Banner -->
          <div class="px-2.5 py-1.5 border border-[#f5c542]/45 bg-[#1D1808]/60 font-mono text-[9px] text-[#f5c542] flex flex-wrap items-center justify-between gap-2">
            <span>EXPOSURE &amp; COROLLARY DIRECTORY · CORRELATION ≠ CAUSATION · LIVE QUOTES REQUIRE FEED</span>
            <span class="text-[#C7C7CF]">Informational research only — zero fabricated live prices</span>
          </div>

          ${buildEventToAssetStripHtml()}

          <!-- Compact KPIs -->
          <div class="grid grid-cols-2 sm:grid-cols-5 gap-2 font-mono">
            <div class="bg-[#08080A] border border-[#1E1E24] px-2.5 py-1.5">
              <div class="text-[8px] text-[#5E5E68] uppercase">Instruments</div>
              <div class="text-sm font-bold text-[#00d4ff] tabular-nums">${all.length}</div>
            </div>
            <div class="bg-[#08080A] border border-[#1E1E24] px-2.5 py-1.5">
              <div class="text-[8px] text-[#5E5E68] uppercase">Regions</div>
              <div class="text-sm font-bold text-[#E8E8EC] tabular-nums">${(mdState.data.regions || []).length}</div>
            </div>
            <div class="bg-[#08080A] border border-[#1E1E24] px-2.5 py-1.5">
              <div class="text-[8px] text-[#5E5E68] uppercase">Allied / Global</div>
              <div class="text-sm font-bold text-[#43d98a] tabular-nums">${counts.alliedGlobal || all.filter(x => x.benchmarkFlag === 'ALLIED_GLOBAL').length}</div>
            </div>
            <div class="bg-[#08080A] border border-[#1E1E24] px-2.5 py-1.5">
              <div class="text-[8px] text-[#5E5E68] uppercase">Benchmark Only</div>
              <div class="text-sm font-bold text-[#ff8a8e] tabular-nums">${counts.benchmarkOnly || all.filter(x => x.benchmarkFlag === 'BENCHMARK_ONLY').length}</div>
            </div>
            <div class="bg-[#08080A] border border-[#1E1E24] px-2.5 py-1.5 col-span-2 sm:col-span-1">
              <div class="text-[8px] text-[#5E5E68] uppercase">SC-* Linked</div>
              <div class="text-sm font-bold text-[#A9B4DF] tabular-nums">${scLinkedCount}/${all.length}</div>
            </div>
          </div>

          <!-- Filters -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-1.5 font-mono text-[9.5px]">
            <input type="search" id="md-search" value="${esc(mdState.search)}" placeholder="Search ticker, name, CC, SC-*…" class="bg-[#08080A] border border-[#2A2A32] px-2 py-1 text-[#E8E8EC] focus:outline-none focus:border-[#00d4ff] lg:col-span-2" />
            <select id="md-region" class="bg-[#08080A] border border-[#2A2A32] px-2 py-1 text-[#E8E8EC]">
              ${regions.map(r => `<option value="${esc(r)}" ${mdState.region === r ? 'selected' : ''}>${r === 'ALL' ? 'All Regions' : esc(r)}</option>`).join('')}
            </select>
            <select id="md-asset" class="bg-[#08080A] border border-[#2A2A32] px-2 py-1 text-[#E8E8EC]">
              ${assetClasses.map(a => `<option value="${esc(a)}" ${mdState.assetClass === a ? 'selected' : ''}>${a === 'ALL' ? 'All Asset Classes' : esc(a)}</option>`).join('')}
            </select>
            <select id="md-sector" class="bg-[#08080A] border border-[#2A2A32] px-2 py-1 text-[#E8E8EC]">
              ${sectors.map(s => `<option value="${esc(s)}" ${mdState.sector === s ? 'selected' : ''}>${s === 'ALL' ? 'All Sectors' : esc(s)}</option>`).join('')}
            </select>
            <select id="md-scenario" class="bg-[#08080A] border border-[#2A2A32] px-2 py-1 text-[#E8E8EC]">
              ${scenarios.map(s => `<option value="${esc(s)}" ${mdState.scenario === s ? 'selected' : ''}>${s === 'ALL' ? 'All SC-* Scenarios' : esc(s)}</option>`).join('')}
            </select>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 font-mono text-[9px]">
            <div class="flex flex-wrap items-center gap-1">
              ${[
                ['ALL', `All (${all.length})`],
                ['ALLIED_GLOBAL', `Allied & Global (${counts.alliedGlobal || 0})`],
                ['BENCHMARK_ONLY', `Benchmark Only (${counts.benchmarkOnly || 0})`],
              ].map(([val, lbl]) => `
                <button type="button" data-md-bmk="${val}" class="px-2 py-0.5 border uppercase transition ${mdState.benchmark === val ? (val === 'BENCHMARK_ONLY' ? 'border-[#ff5a5f] bg-[#241013] text-[#ff8a8e]' : 'border-[#00d4ff] bg-[#071A21] text-[#00d4ff]') : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}">${lbl}</button>
              `).join('')}
            </div>
            <span class="text-[#5E5E68]">Showing ${visible.length} of ${filtered.length} matching (${lens.toUpperCase()} lens)</span>
          </div>

          ${filtered.length === 0
            ? `<div class="py-6 text-center font-mono text-[10px] text-[#8E8E98]">No instruments match the current filters.</div>`
            : (mdState.viewMode === 'table'
                ? renderTable(visible)
                : `<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">${visible.map(it => renderCard(it, lens)).join('')}</div>`)}

          ${filtered.length > mdState.limit ? `
            <div class="flex justify-center pt-1">
              <button type="button" id="md-load-more" class="px-3 py-1 border border-[#00d4ff]/60 bg-[#071A21] text-[#00d4ff] font-mono text-[9.5px] uppercase hover:text-[#FFFFFF]">Load All ${filtered.length} Instruments</button>
            </div>
          ` : ''}
        </div>
      `}
    </section>
  `;

  document.getElementById('md-collapse-btn')?.addEventListener('click', () => {
    mdState.collapsed = !mdState.collapsed;
    renderMarketsDirectoryPanel(hostId);
  });
  host.querySelectorAll('[data-md-view]').forEach(btn => btn.addEventListener('click', () => {
    mdState.viewMode = btn.dataset.mdView || 'cards';
    renderMarketsDirectoryPanel(hostId);
  }));
  host.querySelectorAll('[data-md-bmk]').forEach(btn => btn.addEventListener('click', () => {
    mdState.benchmark = btn.dataset.mdBmk || 'ALL';
    mdState.limit = 36;
    renderMarketsDirectoryPanel(hostId);
  }));
  document.getElementById('md-search')?.addEventListener('input', e => {
    mdState.search = e.target.value || '';
    mdState.limit = 36;
    renderMarketsDirectoryPanel(hostId);
    const el = document.getElementById('md-search');
    if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  });
  ['md-region', 'md-asset', 'md-sector', 'md-scenario'].forEach(id => {
    const map = { 'md-region': 'region', 'md-asset': 'assetClass', 'md-sector': 'sector', 'md-scenario': 'scenario' };
    document.getElementById(id)?.addEventListener('change', e => {
      mdState[map[id]] = e.target.value || 'ALL';
      mdState.limit = 36;
      renderMarketsDirectoryPanel(hostId);
    });
  });
  document.getElementById('md-load-more')?.addEventListener('click', () => {
    mdState.limit = filtered.length + 50;
    renderMarketsDirectoryPanel(hostId);
  });
}
