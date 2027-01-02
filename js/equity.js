// GTRAX v2.19 — Company / Equity Deep-Dive & Threat-Adjusted Scenario Projection Engine
import {
  state, esc, fmtUsd, fmtPrice, fmtPct, fmtBillions, chgClass, cleanNum
} from './utils.js?v=3.0b11';
import { trackEvent } from './analytics.js?v=3.0b11';
import {
  EQUITY_DATA_AS_OF, EQUITY_HISTORY, EQUITY_TICKERS,
  normalizeTickerSymbol, lookupEquityData
} from './equity_data.js?v=3.0b11';

const EQUITY_CHART_ID = 'equity-deep-dive-chart';
let _activeRange = '5Y';
let _activeCtx = null;

function destroyEquityChart() {
  if (state.charts && state.charts[EQUITY_CHART_ID]) {
    state.charts[EQUITY_CHART_ID].destroy();
    delete state.charts[EQUITY_CHART_ID];
  }
}

export function resetEquityDrawerWidth() {
  destroyEquityChart();
  _activeCtx = null;
  const drawer = document.getElementById('detail-drawer');
  if (drawer) {
    drawer.classList.remove('max-w-3xl');
    drawer.classList.add('max-w-xl');
  }
}

function widenEquityDrawer() {
  const drawer = document.getElementById('detail-drawer');
  if (drawer) {
    drawer.classList.remove('max-w-xl');
    drawer.classList.add('max-w-3xl');
  }
}

function filterPointsByRange(points, range) {
  if (!points || !points.length) return [];
  if (range === 'MAX') return points;
  const lastDate = new Date(points[points.length - 1][0] + 'T00:00:00Z');
  const years = range === '1Y' ? 1 : range === '5Y' ? 5 : 10;
  const cutoff = new Date(Date.UTC(lastDate.getUTCFullYear() - years, lastDate.getUTCMonth(), lastDate.getUTCDate()));
  const filtered = points.filter(([d]) => new Date(d + 'T00:00:00Z') >= cutoff);
  return filtered.length >= 2 ? filtered : points;
}

function findLinkedSignals(eq, row) {
  const d = state.data || {};
  const kw = new Set((eq?.keywords || []).map(k => k.toLowerCase()));
  const labelText = [row?.name, row?.ticker, row?.entity, row?.company, row?.subsector, row?.programs, row?.mechanism]
    .filter(Boolean).join(' ').toLowerCase();
  labelText.split(/[^a-z0-9\-]+/).forEach(w => { if (w.length >= 4) kw.add(w); });

  const matchRow = (haystack, idList, idField) => {
    if (idList && idList.length && idField && idList.includes(String(idField))) return true;
    const h = String(haystack || '').toLowerCase();
    for (const k of kw) {
      if (k.length >= 3 && h.includes(k)) return true;
    }
    return false;
  };

  const threats = (d.threats || []).filter(t =>
    matchRow(`${t.name} ${t.summary} ${t.domain} ${t.tickers}`, eq?.thIds, t.id)
  ).slice(0, 6);

  const scenarios = (d.scenarios || []).filter(s =>
    matchRow(`${s.title} ${s.name} ${s.trigger} ${s.marketImpact} ${s.summary}`, eq?.scIds, s.id)
  ).slice(0, 5);

  const bottlenecks = (d.supplyChain || []).filter(b =>
    matchRow(`${b.material} ${b.chokepoint} ${b.impact} ${b.exposure} ${b.mitigation}`, eq?.scmIds, b.id)
  ).slice(0, 5);

  const contracts = (d.contracts || []).filter(c =>
    matchRow(`${c.contractor} ${c.prime} ${c.program} ${c.description} ${c.ticker}`, null, null)
  ).slice(0, 5);

  const catalysts = (d.catalysts || []).filter(c =>
    matchRow(`${c.event} ${c.title} ${c.impact} ${c.domain} ${c.linkedId}`, null, null)
  ).slice(0, 5);

  return { threats, scenarios, bottlenecks, contracts, catalysts };
}

function computeScenarioModel(eq, signals) {
  const threatProbs = signals.threats
    .map(t => cleanNum(t.adjProb ?? t.probability ?? t.prob))
    .filter(v => v !== null && !isNaN(v));
  const avgThreatProb = threatProbs.length
    ? threatProbs.reduce((a, b) => a + b, 0) / threatProbs.length
    : 50;

  const deltas = signals.threats
    .map(t => cleanNum(t.delta))
    .filter(v => v !== null && !isNaN(v));
  const avgDelta = deltas.length
    ? deltas.reduce((a, b) => a + b, 0) / deltas.length
    : 0;

  const contractBoost = Math.min(signals.contracts.length * 2.5, 10);
  const supplyDrag = Math.min(signals.bottlenecks.length * 3.0, 15);
  const isPurePlay = eq?.kind === 'Prime' || eq?.kind === 'ETF';
  const isSemi = eq?.kind === 'Semi';
  const defSensitivity = isPurePlay ? 1.0 : eq?.kind === 'Minerals' ? 0.85 : isSemi ? 0.55 : 0.7;

  // Transparent illustrative 12-month & 24-month sensitivity bands (%)
  const base12 = 6.0 + (avgThreatProb - 50) * 0.12 * defSensitivity + avgDelta * 0.35 + contractBoost * 0.3 - supplyDrag * 0.15;
  const bullSpread = 12.0 + (avgThreatProb / 100) * 14.0 * defSensitivity + contractBoost;
  const bearSpread = 10.0 + supplyDrag * 0.9 + (isSemi ? 10.0 : 4.0);

  const bull12 = +(base12 + bullSpread).toFixed(1);
  const base12r = +base12.toFixed(1);
  const bear12 = +(base12 - bearSpread).toFixed(1);

  const bull24 = +(bull12 * 1.65).toFixed(1);
  const base24 = +(base12r * 1.75).toFixed(1);
  const bear24 = +(bear12 * 1.45).toFixed(1);

  // Probability weights reflect normalized threat pressure vs. disruption drag
  let pBull = Math.round(Math.min(45, Math.max(15, 22 + (avgThreatProb - 50) * 0.35 + contractBoost)));
  let pBear = Math.round(Math.min(40, Math.max(15, 20 + supplyDrag * 0.8)));
  let pBase = 100 - pBull - pBear;
  if (pBase < 20) {
    const excess = 20 - pBase;
    pBull = Math.max(15, pBull - Math.ceil(excess / 2));
    pBear = Math.max(15, pBear - Math.floor(excess / 2));
    pBase = 100 - pBull - pBear;
  }

  const weighted12 = +((pBull / 100) * bull12 + (pBase / 100) * base12r + (pBear / 100) * bear12).toFixed(1);

  return {
    avgThreatProb: +avgThreatProb.toFixed(1),
    avgDelta: +avgDelta.toFixed(1),
    contractBoost: +contractBoost.toFixed(1),
    supplyDrag: +supplyDrag.toFixed(1),
    defSensitivity,
    bull12, base12: base12r, bear12,
    bull24, base24, bear24,
    pBull, pBase, pBear,
    weighted12
  };
}

function getLensTakeaway(lens, eq, row, model, signals) {
  const sym = eq?.symbol || row?.ticker || row?.name || 'Entity';
  const thCount = signals.threats.length;
  const scCount = signals.bottlenecks.length;
  if (lens === 'policymaker') {
    return `${sym} sits across ${thCount} tracked threat vector(s) and ${scCount} supply-chain bottleneck(s). Prioritize statutory authorities (S. 6088, H.R. 1042), export-control compliance, and allied co-production timelines when evaluating program resilience.`;
  }
  if (lens === 'capital') {
    return `Weighted 12m illustrative sensitivity: ${model.weighted12 >= 0 ? '+' : ''}${model.weighted12}% (${model.pBull}% Bull / ${model.pBase}% Base / ${model.pBear}% Bear). Balance backlog/defense-revenue durability (${eq?.defProfile || 'qualitative profile'}) against ${scCount} bottleneck drag factor(s).`;
  }
  if (lens === 'military') {
    return `Operational posture readout for ${sym}: ${thCount} active theater threat linkage(s) (avg adjusted prob ${model.avgThreatProb}%). Track DTG-anchored catalysts and single-point industrial dependencies (${signals.bottlenecks.map(b => b.id).join(', ') || 'none directly mapped'}).`;
  }
  return `3-pillar synthesis: ${sym} maps to ${thCount} threat vector(s) (avg ${model.avgThreatProb}% adj. prob), ${signals.contracts.length} contract log item(s), and ${scCount} supply-chain chokepoint(s). Switch the top lens (Policymaker / Capital / Military) to tailor this brief.`;
}

function renderEquityChart(eq, range, model) {
  destroyEquityChart();
  const canvas = document.getElementById('eq-chart-canvas');
  if (!canvas || typeof Chart === 'undefined' || !eq?.points?.length) return;

  const sliced = filterPointsByRange(eq.points, range);
  const lastPt = sliced[sliced.length - 1];
  const lastPrice = lastPt[1];

  const histLabels = sliced.map(([d]) => d);
  const histData = sliced.map(([, p]) => p);

  const projLabels = ['+12M (Dec 27)', '+24M (Dec 28)'];
  const allLabels = [...histLabels, ...projLabels];
  const padNulls = new Array(Math.max(0, histLabels.length - 1)).fill(null);

  const bullLine = [...padNulls, lastPrice, +(lastPrice * (1 + model.bull12 / 100)).toFixed(2), +(lastPrice * (1 + model.bull24 / 100)).toFixed(2)];
  const baseLine = [...padNulls, lastPrice, +(lastPrice * (1 + model.base12 / 100)).toFixed(2), +(lastPrice * (1 + model.base24 / 100)).toFixed(2)];
  const bearLine = [...padNulls, lastPrice, +(lastPrice * (1 + model.bear12 / 100)).toFixed(2), +(lastPrice * (1 + model.bear24 / 100)).toFixed(2)];

  const eventMap = {};
  (eq.events || []).forEach(ev => {
    const idx = histLabels.findIndex(d => d >= ev.date);
    if (idx >= 0) eventMap[idx] = ev.label;
  });

  state.charts[EQUITY_CHART_ID] = new Chart(canvas.getContext('2d'), {
    type: 'line',
    data: {
      labels: allLabels,
      datasets: [
        {
          label: `${eq.symbol} Verified Close (USD)`,
          data: [...histData, null, null],
          borderColor: '#E8E8EC',
          backgroundColor: 'rgba(93, 127, 158, 0.08)',
          borderWidth: 1.75,
          fill: true,
          tension: 0.15,
          pointRadius: (ctx) => eventMap[ctx.dataIndex] ? 4 : 1.5,
          pointBackgroundColor: (ctx) => eventMap[ctx.dataIndex] ? '#9E7A38' : '#E8E8EC',
          pointBorderColor: '#050507',
          pointBorderWidth: 1
        },
        {
          label: `Bull (+${model.bull12}% / +${model.bull24}%)`,
          data: bullLine,
          borderColor: '#2F7D57',
          borderWidth: 1.4,
          borderDash: [5, 4],
          pointRadius: 2.5,
          pointBackgroundColor: '#2F7D57',
          fill: false,
          tension: 0.1
        },
        {
          label: `Base (${model.base12 >= 0 ? '+' : ''}${model.base12}% / ${model.base24 >= 0 ? '+' : ''}${model.base24}%)`,
          data: baseLine,
          borderColor: '#5D7F9E',
          borderWidth: 1.4,
          borderDash: [4, 4],
          pointRadius: 2.5,
          pointBackgroundColor: '#5D7F9E',
          fill: false,
          tension: 0.1
        },
        {
          label: `Bear (${model.bear12 >= 0 ? '+' : ''}${model.bear12}% / ${model.bear24 >= 0 ? '+' : ''}${model.bear24}%)`,
          data: bearLine,
          borderColor: '#9E3A41',
          borderWidth: 1.4,
          borderDash: [5, 4],
          pointRadius: 2.5,
          pointBackgroundColor: '#9E3A41',
          fill: false,
          tension: 0.1
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          display: true,
          position: 'bottom',
          labels: { color: '#8E8E98', font: { family: 'monospace', size: 10 }, boxWidth: 12, padding: 10 }
        },
        tooltip: {
          backgroundColor: '#0D0D10',
          borderColor: '#2A2A32',
          borderWidth: 1,
          titleColor: '#E8E8EC',
          bodyColor: '#E8E8EC',
          titleFont: { family: 'monospace', size: 11 },
          bodyFont: { family: 'monospace', size: 10 },
          callbacks: {
            afterTitle: (items) => {
              const idx = items?.[0]?.dataIndex;
              return idx !== undefined && eventMap[idx] ? `EVENT: ${eventMap[idx]}` : '';
            },
            label: (ctx) => ctx.parsed.y !== null ? `${ctx.dataset.label.split(' (')[0]}: $${ctx.parsed.y.toFixed(2)}` : ''
          }
        }
      },
      scales: {
        x: {
          grid: { color: '#141418' },
          ticks: { color: '#5E5E68', font: { family: 'monospace', size: 9 }, maxTicksLimit: 9 }
        },
        y: {
          grid: { color: '#1E1E24' },
          ticks: {
            color: '#8E8E98',
            font: { family: 'monospace', size: 10 },
            callback: (v) => '$' + v
          }
        }
      }
    }
  });
}

function buildRangeBarHtml(price, low, high) {
  if (!price || !low || !high || high <= low) return '<span class="text-[#5E5E68]">—</span>';
  const pct = Math.min(100, Math.max(0, ((price - low) / (high - low)) * 100));
  return `
    <div class="mt-1">
      <div class="relative h-1.5 w-full bg-[#1E1E24] overflow-hidden">
        <div class="absolute top-0 bottom-0 left-0 bg-[#5D7F9E]" style="width:${pct.toFixed(1)}%"></div>
        <div class="absolute -top-0.5 w-0.5 h-2.5 bg-[#E8E8EC]" style="left:calc(${pct.toFixed(1)}% - 1px)"></div>
      </div>
      <div class="flex justify-between text-[9px] font-mono text-[#5E5E68] mt-0.5 tabular-nums">
        <span>$${low.toFixed(2)}</span><span>${pct.toFixed(0)}%</span><span>$${high.toFixed(2)}</span>
      </div>
    </div>`;
}

function renderDeepDiveBody() {
  if (!_activeCtx) return;
  const { eq, row, rawLabel } = _activeCtx;
  const signals = findLinkedSignals(eq, row);
  const model = computeScenarioModel(eq, signals);
  const lens = state.lens || 'all';
  const titleEl = document.getElementById('drawer-title');
  const subEl = document.getElementById('drawer-subtitle');
  const badgeRow = document.getElementById('drawer-badges');
  const body = document.getElementById('drawer-body');
  if (!body || !titleEl || !subEl) return;

  const isVerified = Boolean(eq);
  const title = eq ? `${eq.symbol} — ${eq.name}` : (row?.name || row?.entity || row?.company || row?.subsector || rawLabel || 'Entity Profile');
  const subtitle = eq
    ? `${eq.exchange}:${eq.symbol} • ${eq.kind.toUpperCase()} • VERIFIED SERIES ${eq.seriesStart} → 2026-12-24`
    : `${row?.ticker || 'PRIVATE / UNCOVERED'} • ${row?.region || row?.category || row?.type || 'GTRAX PROFILE'}`;

  titleEl.textContent = title;
  subEl.textContent = subtitle;
  if (badgeRow) {
    badgeRow.innerHTML = [
      `<span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[10px] font-mono text-[#8E8E98]">EQUITY DEEP-DIVE</span>`,
      isVerified
        ? `<span class="px-1.5 py-0.5 border border-[#2F7D57] bg-[#08120C] text-[10px] font-mono text-[#2F7D57]">VERIFIED HISTORY</span>`
        : `<span class="px-1.5 py-0.5 border border-[#9E7A38] bg-[#141008] text-[10px] font-mono text-[#9E7A38]">PRIVATE / HISTORY UNAVAILABLE</span>`,
      `<span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[10px] font-mono text-[#5D7F9E]">LENS: ${lens.toUpperCase()}</span>`
    ].join('');
  }

  const dayPct = eq && eq.prevClose ? ((eq.price - eq.prevClose) / eq.prevClose) * 100 : (row?.dailyChg ?? null);
  const takeaway = getLensTakeaway(lens, eq, row, model, signals);

  const valuationHtml = eq ? `
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
      <div class="border border-[#1E1E24] bg-[#0D0D10] p-2">
        <div class="text-[9px] font-mono uppercase text-[#5E5E68]">Snapshot Close</div>
        <div class="text-sm font-mono font-semibold text-[#E8E8EC] tabular-nums">$${eq.price.toFixed(2)}</div>
        <div class="text-[10px] font-mono tabular-nums ${chgClass(dayPct)}">${dayPct !== null ? fmtPct(dayPct) : '—'} vs prev</div>
      </div>
      <div class="border border-[#1E1E24] bg-[#0D0D10] p-2">
        <div class="text-[9px] font-mono uppercase text-[#5E5E68]">Market Cap</div>
        <div class="text-sm font-mono font-semibold text-[#E8E8EC] tabular-nums">${eq.marketCapB ? '$' + eq.marketCapB.toFixed(2) + 'B' : 'ETF / N/A'}</div>
        <div class="text-[10px] font-mono text-[#8E8E98]">Div: ${eq.divYield !== null && eq.divYield !== undefined ? eq.divYield.toFixed(2) + '%' : '—'}</div>
      </div>
      <div class="border border-[#1E1E24] bg-[#0D0D10] p-2">
        <div class="text-[9px] font-mono uppercase text-[#5E5E68]">P/E &amp; EPS</div>
        <div class="text-sm font-mono font-semibold text-[#E8E8EC] tabular-nums">${eq.pe ? eq.pe.toFixed(2) + 'x' : '—'}</div>
        <div class="text-[10px] font-mono text-[#8E8E98]">EPS: ${eq.eps !== null && eq.eps !== undefined ? '$' + eq.eps.toFixed(2) : '—'}</div>
      </div>
      <div class="border border-[#1E1E24] bg-[#0D0D10] p-2">
        <div class="text-[9px] font-mono uppercase text-[#5E5E68]">52W Range</div>
        ${buildRangeBarHtml(eq.price, eq.low52w, eq.high52w)}
      </div>
    </div>
    <div class="border border-[#1E1E24] bg-[#08080A] px-2.5 py-1.5 flex flex-wrap justify-between gap-2 text-[10px] font-mono">
      <span class="text-[#8E8E98]">EXPOSURE: <span class="text-[#E8E8EC]">${esc(eq.defProfile)}</span></span>
      <span class="text-[#5E5E68]">AS OF: ${esc(EQUITY_DATA_AS_OF)}</span>
    </div>
    ${eq.dataNote ? `<div class="border border-[#9E7A38]/40 bg-[#141008] px-2.5 py-1.5 text-[10px] font-mono text-[#9E7A38]">DATA NOTE: ${esc(eq.dataNote)}</div>` : ''}
  ` : `
    <div class="border border-[#9E7A38]/50 bg-[#141008] p-3 text-[11px] font-mono text-[#E8E8EC] space-y-1">
      <div class="text-[#9E7A38] font-semibold">PRIVATE / HISTORY UNAVAILABLE</div>
      <div class="text-[#8E8E98]">No verified multi-year public equity price series is stored for this entity in the local GTRAX dataset. No synthetic prices are plotted. Snapshot metadata and threat/scenario linkages are shown below.</div>
    </div>
    <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
      <div class="border border-[#1E1E24] bg-[#0D0D10] p-2">
        <div class="text-[9px] font-mono uppercase text-[#5E5E68]">Ticker / Ref</div>
        <div class="text-xs font-mono text-[#E8E8EC]">${esc(row?.ticker || 'PRIVATE')}</div>
      </div>
      <div class="border border-[#1E1E24] bg-[#0D0D10] p-2">
        <div class="text-[9px] font-mono uppercase text-[#5E5E68]">Sheet Price</div>
        <div class="text-xs font-mono text-[#E8E8EC] tabular-nums">${row?.price !== undefined && row?.price !== null ? fmtPrice(row.price) : '—'}</div>
      </div>
      <div class="border border-[#1E1E24] bg-[#0D0D10] p-2">
        <div class="text-[9px] font-mono uppercase text-[#5E5E68]">Def Rev / Backlog</div>
        <div class="text-xs font-mono text-[#E8E8EC] tabular-nums">${row?.defRev ? fmtBillions(row.defRev) : '—'} / ${row?.backlog ? fmtBillions(row.backlog) : '—'}</div>
      </div>
    </div>
  `;

  const chartHtml = eq ? `
    <div class="border border-[#1E1E24] bg-[#08080A] p-3 space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="text-[10px] font-mono uppercase tracking-wider text-[#8E8E98]">Historical Performance + 12–24M Scenario Sensitivity</div>
        <div class="flex items-center gap-1" id="eq-range-btns">
          ${['1Y', '5Y', '10Y', 'MAX'].map(r => `
            <button type="button" data-eq-range="${r}" class="px-2 py-0.5 border font-mono text-[10px] transition ${_activeRange === r ? 'border-[#E8E8EC] bg-[#1E1E24] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#0D0D10] text-[#8E8E98] hover:text-[#E8E8EC]'}">${r}</button>
          `).join('')}
        </div>
      </div>
      <div class="h-56 sm:h-64 relative"><canvas id="eq-chart-canvas"></canvas></div>
      ${eq.events?.length ? `<div class="flex flex-wrap gap-1.5 pt-1 border-t border-[#1E1E24]">
        ${eq.events.map(ev => `<span class="text-[9px] font-mono px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[#9E7A38]">${esc(ev.date)} // ${esc(ev.label)}</span>`).join('')}
      </div>` : ''}
    </div>
  ` : '';

  const formulaHtml = `
    <div class="border border-[#1E1E24] bg-[#0D0D10] p-3 space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E1E24] pb-1.5">
        <span class="text-[10px] font-mono uppercase tracking-wider text-[#E8E8EC]">Threat-Adjusted Scenario Model (Inspectable Formula)</span>
        <span class="text-[10px] font-mono text-[#5D7F9E] tabular-nums">12M Weighted: ${model.weighted12 >= 0 ? '+' : ''}${model.weighted12}%</span>
      </div>
      <div class="grid grid-cols-3 gap-2 font-mono text-[10px] tabular-nums">
        <div class="border border-[#2F7D57]/50 bg-[#08120C] p-2">
          <div class="text-[#2F7D57] font-semibold">BULL (${model.pBull}% wt)</div>
          <div class="text-[#E8E8EC] text-xs mt-0.5">+${model.bull12}% / +${model.bull24}%</div>
          <div class="text-[#5E5E68] text-[9px] mt-0.5">Escalation + contract tailwind</div>
        </div>
        <div class="border border-[#5D7F9E]/50 bg-[#080D12] p-2">
          <div class="text-[#5D7F9E] font-semibold">BASE (${model.pBase}% wt)</div>
          <div class="text-[#E8E8EC] text-xs mt-0.5">${model.base12 >= 0 ? '+' : ''}${model.base12}% / ${model.base24 >= 0 ? '+' : ''}${model.base24}%</div>
          <div class="text-[#5E5E68] text-[9px] mt-0.5">Consensus trajectory</div>
        </div>
        <div class="border border-[#9E3A41]/50 bg-[#120809] p-2">
          <div class="text-[#9E3A41] font-semibold">BEAR (${model.pBear}% wt)</div>
          <div class="text-[#E8E8EC] text-xs mt-0.5">${model.bear12 >= 0 ? '+' : ''}${model.bear12}% / ${model.bear24 >= 0 ? '+' : ''}${model.bear24}%</div>
          <div class="text-[#5E5E68] text-[9px] mt-0.5">Supply-chain / budget drag</div>
        </div>
      </div>
      <div class="text-[10px] font-mono text-[#8E8E98] leading-relaxed bg-[#08080A] border border-[#1E1E24] p-2">
        base12 = 6.0 + (avgThreatProb[${model.avgThreatProb}%] - 50) * 0.12 * sens[${model.defSensitivity}] + avgDelta[${model.avgDelta >= 0 ? '+' : ''}${model.avgDelta}] * 0.35 + contractBoost[${model.contractBoost}] * 0.3 - supplyDrag[${model.supplyDrag}] * 0.15
      </div>
      <div class="text-[11px] text-[#E8E8EC] leading-relaxed border-l-2 border-[#5D7F9E] pl-2.5">${esc(takeaway)}</div>
    </div>
  `;

  const listBlock = (label, items, mapFn) => {
    if (!items.length) return '';
    return `
      <div class="border border-[#1E1E24] bg-[#08080A] p-2.5 space-y-1.5">
        <div class="text-[10px] font-mono uppercase tracking-wider text-[#8E8E98]">${esc(label)} (${items.length})</div>
        <div class="space-y-1">${items.map(mapFn).join('')}</div>
      </div>`;
  };

  const linksHtml = [
    listBlock('Linked Threat Vectors (TH-*)', signals.threats, t => `
      <div class="flex items-start justify-between gap-2 text-[11px] border-t border-[#1E1E24] pt-1">
        <span class="text-[#E8E8EC]"><span class="font-mono text-[10px] text-[#9E3A41] mr-1">${esc(t.id)}</span>${esc(t.name)}</span>
        <span class="font-mono text-[10px] text-[#8E8E98] shrink-0 tabular-nums">${t.adjProb ?? t.probability ?? '—'}%</span>
      </div>`),
    listBlock('Strategic Scenarios (SC-*)', signals.scenarios, s => `
      <div class="text-[11px] border-t border-[#1E1E24] pt-1 text-[#E8E8EC]">
        <span class="font-mono text-[10px] text-[#5D7F9E] mr-1">${esc(s.id)}</span>${esc(s.title || s.name)}
      </div>`),
    listBlock('Supply-Chain Bottlenecks (SC-M*)', signals.bottlenecks, b => `
      <div class="text-[11px] border-t border-[#1E1E24] pt-1 text-[#E8E8EC]">
        <span class="font-mono text-[10px] text-[#9E7A38] mr-1">${esc(b.id)}</span>${esc(b.material || b.chokepoint)}
      </div>`),
    listBlock('Contract & Catalyst Log', signals.contracts, c => `
      <div class="text-[11px] border-t border-[#1E1E24] pt-1 text-[#E8E8EC]">
        <span class="font-mono text-[10px] text-[#2F7D57] mr-1">${esc(c.date || c.id || 'LOG')}</span>${esc(c.program || c.contractor || c.description)}
      </div>`),
    listBlock('Upcoming Catalyst DTGs', signals.catalysts, c => `
      <div class="text-[11px] border-t border-[#1E1E24] pt-1 text-[#E8E8EC]">
        <span class="font-mono text-[10px] text-[#8E8E98] mr-1">${esc(c.dtg || c.date || '')}</span>${esc(c.event || c.title)}
      </div>`)
  ].join('');

  const disclaimerHtml = `
    <div class="border border-[#2A2A32] bg-[#050507] px-2.5 py-2 text-[9px] font-mono text-[#5E5E68] leading-relaxed">
      SCENARIO MODEL // NOT INVESTMENT ADVICE — Illustrative probability-weighted sensitivity bands anchored to open-source GTRAX indicators, not price targets.
    </div>
  `;

  body.innerHTML = `<div class="space-y-2.5">${valuationHtml}${chartHtml}${formulaHtml}${linksHtml}${disclaimerHtml}</div>`;

  // Bind range buttons
  body.querySelectorAll('[data-eq-range]').forEach(btn => {
    btn.addEventListener('click', () => {
      _activeRange = btn.dataset.eqRange;
      renderDeepDiveBody();
    });
  });

  if (eq) renderEquityChart(eq, _activeRange, model);
}

export function openEquityDeepDive(tickerOrRow, fallbackRow = null) {
  let raw = '';
  let row = fallbackRow;
  if (typeof tickerOrRow === 'string') {
    raw = tickerOrRow;
  } else if (tickerOrRow && typeof tickerOrRow === 'object') {
    row = tickerOrRow;
    raw = tickerOrRow.ticker || tickerOrRow.name || tickerOrRow.entity || tickerOrRow.company || '';
  }

  let eq = lookupEquityData(raw);
  if (!eq && row) {
    eq = lookupEquityData(`${row.ticker || ''} ${row.name || ''} ${row.entity || ''} ${row.company || ''} ${row.subsector || ''}`);
  }

  _activeCtx = { eq, row, rawLabel: raw };
  trackEvent('equity', eq ? eq.symbol : (row?.ticker || raw || 'private'));
  widenEquityDrawer();
  renderDeepDiveBody();

  document.getElementById('drawer-backdrop')?.classList.remove('hidden');
  document.getElementById('detail-drawer')?.classList.remove('hidden');
}

export function refreshEquityDrawerIfOpen() {
  const drawer = document.getElementById('detail-drawer');
  if (_activeCtx && drawer && !drawer.classList.contains('hidden')) {
    renderDeepDiveBody();
  }
}

export function buildEquityQuickSelectHtml() {
  const opts = EQUITY_TICKERS.map(sym => {
    const e = EQUITY_HISTORY[sym];
    return `<option value="${sym}">${sym} — ${esc(e.name)} ($${e.price.toFixed(2)})</option>`;
  }).join('');
  return `
    <div class="flex flex-wrap items-center gap-2 border border-[#1E1E24] bg-[#08080A] px-2.5 py-1.5">
      <span class="text-[10px] font-mono uppercase tracking-wider text-[#9E7A38]">Equity Deep-Dive</span>
      <select id="eq-quick-select" class="bg-[#0D0D10] border border-[#2A2A32] px-2 py-1 text-[11px] font-mono text-[#E8E8EC] min-w-[220px]">
        <option value="">Jump to covered ticker (${EQUITY_TICKERS.length} verified)…</option>
        ${opts}
      </select>
      <button id="eq-quick-open" type="button" class="px-2.5 py-1 border border-[#2A2A32] bg-[#0D0D10] text-[10px] font-mono text-[#E8E8EC] hover:border-[#5D7F9E]">OPEN BRIEF →</button>
    </div>`;
}

export function bindEquityQuickSelect(container) {
  const sel = container.querySelector('#eq-quick-select');
  const btn = container.querySelector('#eq-quick-open');
  if (!sel) return;
  const open = () => {
    if (sel.value) openEquityDeepDive(sel.value);
  };
  sel.addEventListener('change', open);
  if (btn) btn.addEventListener('click', open);
}

export function extractTickerChipsHtml(text) {
  if (!text) return '';
  const found = [];
  const str = String(text);
  for (const sym of EQUITY_TICKERS) {
    if (new RegExp(`\\b${sym}\\b`).test(str)) {
      found.push(sym);
    }
  }
  if (!found.length) return '';
  return `<div class="flex flex-wrap items-center gap-1 mt-1.5">
    <span class="text-[9px] font-mono text-[#5E5E68] mr-1">DEEP-DIVE:</span>
    ${found.map(sym => `<button type="button" data-eq-chip="${sym}" class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] font-mono text-[9px] text-[#5D7F9E] hover:text-[#E8E8EC] hover:border-[#5D7F9E]">${sym} ↗</button>`).join('')}
  </div>`;
}
