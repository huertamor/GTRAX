// GTRAX v2.0 — Executive Decision Views, Threat Predictive Model & 6 New Tab Renderers
// Austere dark obsidian design system (#050507 / #0D0D10 / #1E1E24 / 0-2px radius / tabular-nums)
import { state, esc, safeUrl } from './utils.js?v=3.0b1';
import { loadDossierManifest, getDossierFileSync, openScenarioDossier } from './dossiers.js?v=3.0b1';
import { renderRiskMatrixPanel } from './risk_matrix.js?v=3.0b1';
import { renderInnovationPanel } from './innovation.js?v=3.0b1';
import { renderExposureGraphPanel } from './exposure_graph.js?v=3.0b1';
import { freshnessBadgeHtml } from './freshness.js?v=3.0b1';
import { formatCoordBlock } from './coords.js?v=3.0b1';

function pct(v, digits = 1) {
  if (v === null || v === undefined || v === '' || Number.isNaN(Number(v))) return '—';
  const n = Number(v);
  return `${(n <= 1.5 ? n * 100 : n).toFixed(digits)}%`;
}

function moneyB(v) {
  if (v === null || v === undefined || v === '' || Number.isNaN(Number(v))) return '—';
  return `$${Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}B`;
}

function safeLink(url, label = 'Src') {
  if (!url || !/^https?:\/\//i.test(url)) return '<span class="text-[#5E5E68]">—</span>';
  return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="underline text-[#5D7F9E] hover:text-[#E8E8EC] whitespace-nowrap">${esc(label)}</a>`;
}

function sevBadge(val) {
  const s = String(val || '');
  const n = Number(s);
  if (n >= 5 || /critical|extreme/i.test(s)) return `<span class="px-1.5 py-0.5 border border-[#9E3A41] text-[#9E3A41] bg-[#160B0C] font-mono text-[10px]">${esc(s)}</span>`;
  if (n >= 4 || /high|severe/i.test(s)) return `<span class="px-1.5 py-0.5 border border-[#9E7A38] text-[#9E7A38] bg-[#16120B] font-mono text-[10px]">${esc(s)}</span>`;
  if (n >= 3 || /moderate|medium/i.test(s)) return `<span class="px-1.5 py-0.5 border border-[#5D7F9E] text-[#5D7F9E] bg-[#0B1116] font-mono text-[10px]">${esc(s)}</span>`;
  return `<span class="px-1.5 py-0.5 border border-[#2A2A32] text-[#8E8E98] bg-[#0D0D10] font-mono text-[10px]">${esc(s || '—')}</span>`;
}

function heatCellBg(v) {
  if (v === null || v === undefined || v === '—') return 'bg-[#08080A] text-[#5E5E68]';
  const n = Number(v);
  if (n >= 3) return 'bg-[#2B1517] text-[#E8E8EC] border border-[#9E3A41]/60 font-semibold';
  if (n === 2) return 'bg-[#1D170E] text-[#E8E8EC] border border-[#9E7A38]/40';
  if (n === 1) return 'bg-[#0F151B] text-[#8E8E98] border border-[#5D7F9E]/30';
  return 'bg-[#0D0D10] text-[#5E5E68]';
}

function showDetail(title, subtitle, badges, sections) {
  const body = sections.filter(s => s && s.value).map(s => `
    <div class="border border-[#1E1E24] bg-[#08080A] p-2.5">
      <div class="text-[10px] font-mono uppercase tracking-wider text-[#5E5E68] mb-1">${esc(s.label)}</div>
      <div class="text-xs text-[#E8E8EC] leading-relaxed whitespace-pre-wrap">${s.isHtml ? s.value : esc(s.value)}</div>
    </div>
  `).join('');
  if (false) {
    
  } else {
    const d = document.getElementById('detail-drawer');
    const b = document.getElementById('drawer-backdrop');
    if (!d) return;
    const t = document.getElementById('drawer-title');
    const st = document.getElementById('drawer-subtitle');
    const bg = document.getElementById('drawer-badges');
    const bd = document.getElementById('drawer-body');
    if (t) t.textContent = title || '';
    if (st) st.textContent = subtitle || '';
    if (bg) bg.innerHTML = badges || '';
    if (bd) bd.innerHTML = body;
    d.classList.remove('hidden');
    b?.classList.remove('hidden');
  }
}

// 1. EXECUTIVE DECISION SUMMARY (6 PANELS) + "WHAT CHANGED IN THE LAST 24 HOURS?"
export function buildExecSummaryHtml(d) {
  const threats = d.threats || [];
  const critHigh = threats.filter(t => /critical|high/i.test(t.severity || '')).length;
  const sc = d.scenarios || [];
  const scSev = sc.filter(x => Number(x.severity) >= 4).length;
  const sup = d.supplyChain || [];
  const supCrit = sup.filter(x => Number(x.vulnerability) >= 4).length;
  const fa = d.forecasts || [];
  const faPending = fa.filter(x => /pending/i.test(x.outcome || '')).length;
  const bg = splitDefenseBudgetsAndMacro(d.defenseBudgets || [], d.macroBaselines).budgets;
  const budgetTotal = d.meta?.budgetTotalB || bg.reduce((a, b) => a + (Number(b.expenditureB) || 0), 0);
  const disc = d.meta?.disciplineCounts || { OSINT: 225, 'Commercial Telemetry': 11, SIGINT: 2 };
  const arc = (d.archive || []).slice().reverse();
  const tm = d.threatModelMeta || {};

  const panels = [
    {
      label: '01 // Global Geopolitical Risk',
      kpi: `${scSev}/${sc.length} Severe`,
      sub: `${critHigh}/${threats.length} Crit/High threat vectors • Avg Adj Prob ${pct(tm.avgAdjustedProb || 0.66)}`,
      tone: 'border-t-[#9E3A41]',
      jump: 'scenarios'
    },
    {
      label: '02 // Defense-Industrial Activity',
      kpi: `${(d.contracts || []).length} Catalysts`,
      sub: `${bg.length} budgets tracked • $${budgetTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}B verified total`,
      tone: 'border-t-[#5D7F9E]',
      jump: 'budgets'
    },
    {
      label: '03 // Financial Intelligence',
      kpi: `${(d.corePrimes || []).length + (d.globalTech || []).length} Equities`,
      sub: `${(d.nuclearEntities || []).length} nuclear/strategic • ${(d.powerPlayers || []).length} power players`,
      tone: 'border-t-[#2F7D57]',
      jump: 'markets'
    },
    {
      label: '04 // Supply-Chain Vulnerabilities',
      kpi: `${supCrit}/${sup.length} Critical`,
      sub: `7×7 contagion coupling ${d.contagion?.totalCoupling || 85} • Jan 1/10 RE cliffs`,
      tone: 'border-t-[#9E7A38]',
      jump: 'supply'
    },
    {
      label: '05 // Cyber & Emerging Tech',
      kpi: `${(d.aiBots || []).length} Fed/IC AI`,
      sub: `${(d.cyberBlack || []).length} Black Hat • ${(d.cisaAdvisories || []).length} CISA advisories • TH-23 ARTEX`,
      tone: 'border-t-[#9E3A41]',
      jump: 'threats_cyber'
    },
    {
      label: '06 // Intelligence Quality',
      kpi: `${(d.unifiedHub || []).length} Nodes`,
      sub: `Admiralty A–B: ${d.meta?.admiraltyAB || 95} • C–F: ${d.meta?.admiraltyCF || 143} • ${faPending}/${fa.length} forecasts pending`,
      tone: 'border-t-[#5D7F9E]',
      jump: 'forecasts'
    },
  ];

  const recentArc = arc.slice(0, 5);
  return `
    <div class="space-y-2.5 mb-3">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E1E24] pb-1.5">
        <div class="flex items-center gap-2">
          <span class="text-[10px] font-mono uppercase tracking-[0.14em] text-[#E8E8EC] font-semibold">GTRAX v2.54 // 6-Panel Executive Decision Summary</span>
          <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[10px] font-mono text-[#8E8E98]">${faPending}/${fa.length} Forecasts Pending</span>
        </div>
        <div class="text-[10px] font-mono text-[#5E5E68] tabular-nums">13 TABS • MODEL ${esc(tm.modelVersion || 'v1.0-extensible')} • UPDATED ${esc(tm.lastUpdatedDtg || '250130Z DEC 26')}</div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
        ${panels.map(p => `
          <div class="bg-[#0D0D10] border border-[#1E1E24] border-t-2 ${p.tone} p-3 hover:bg-[#121216] cursor-pointer v2-jump-card" data-jump="${p.jump}">
            <div class="text-[10px] font-mono uppercase tracking-wider text-[#8E8E98]">${esc(p.label)}</div>
            <div class="text-lg font-mono font-semibold text-[#E8E8EC] tabular-nums mt-1">${esc(p.kpi)}</div>
            <div class="text-[11px] text-[#8E8E98] mt-1">${esc(p.sub)}</div>
          </div>
        `).join('')}
      </div>

      <div class="bg-[#0D0D10] border border-[#1E1E24] p-3">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span class="text-[10px] font-mono uppercase tracking-[0.12em] text-[#9E7A38] font-semibold">What Changed in the Last 24 Hours? // ARC-001–ARC-014 &amp; Dec 24 Catalysts</span>
          <button type="button" class="text-[10px] font-mono uppercase text-[#5D7F9E] hover:text-[#E8E8EC] underline v2-jump-card" data-jump="archive">Open Full Archive (${(d.archive || []).length})</button>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-[11px]">
          <div class="border border-[#1E1E24] bg-[#08080A] px-2.5 py-1.5">
            <span class="font-mono text-[#9E3A41] mr-1.5">DEC 24</span>
            <span class="text-[#E8E8EC] font-medium">S. 6088 Export Controls veto-signal reversal</span>
            <span class="text-[#8E8E98]"> — signing announced; 100001Z JAN 27 heavy-RE truce risk elevated.</span>
          </div>
          <div class="border border-[#1E1E24] bg-[#08080A] px-2.5 py-1.5">
            <span class="font-mono text-[#9E7A38] mr-1.5">DEC 24</span>
            <span class="text-[#E8E8EC] font-medium">Bangladesh AF / China CATIC J-10CE G2G deal</span>
            <span class="text-[#8E8E98]"> — logged qualitatively to protect contract SUM integrity.</span>
          </div>
          ${recentArc.map(a => `
            <div class="border border-[#1E1E24] bg-[#08080A] px-2.5 py-1.5 truncate" title="${esc(a.updated)}">
              <span class="font-mono text-[#5D7F9E] mr-1.5">${esc(a.id)}</span>
              <span class="font-mono text-[#5E5E68] mr-1.5">${esc(a.dtg)}</span>
              <span class="text-[#E8E8EC]">${esc(a.tabAffected)}:</span>
              <span class="text-[#8E8E98]"> ${esc(a.reason)}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <div id="automation-pipelines-panel" class="bg-[#0D0D10] border border-[#1E1E24] p-3 space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E1E24] pb-1.5">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-[10px] font-mono uppercase tracking-[0.12em] text-[#E8E8EC] font-semibold">Automation &amp; Pipelines Status</span>
            <span class="px-1.5 py-0.5 border border-[#2F7D57]/60 bg-[#102019] text-[9px] font-mono text-[#54A47D] uppercase tracking-wider">3 ACTIVE · 1 PAUSED</span>
          </div>
          <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[9px] font-mono text-[#8E8E98]">SCOPE: Public, official, unclassified clear-net records only — zero private/personal tracking</span>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2 text-[11px]">
          <div class="border border-[#1E1E24] bg-[#08080A] p-2.5 space-y-1">
            <div class="flex items-center justify-between gap-1.5">
              <span class="font-semibold text-[#E8E8EC]">Breaking News Watch</span>
              <span class="px-1.5 py-0.5 border border-[#2F7D57]/60 bg-[#102019] text-[9px] font-mono text-[#54A47D] whitespace-nowrap">ACTIVE</span>
            </div>
            <div class="font-mono text-[10px] text-[#5D7F9E]">Hourly 24/7 (PT)</div>
            <div class="text-[10px] text-[#8E8E98] leading-snug">Direct Auto-Push (<span class="font-mono text-[#C7C7CF]">Reviewed = TRUE</span>, no staging queue). Layer 1/2 + clear-net official public appearances for tracked <span class="text-[#C7C7CF]">Administration Principals</span>.</div>
          </div>
          <div class="border border-[#1E1E24] bg-[#08080A] p-2.5 space-y-1">
            <div class="flex items-center justify-between gap-1.5">
              <span class="font-semibold text-[#E8E8EC]">Weekday Watchlist</span>
              <span class="px-1.5 py-0.5 border border-[#2F7D57]/60 bg-[#102019] text-[9px] font-mono text-[#54A47D] whitespace-nowrap">ACTIVE</span>
            </div>
            <div class="font-mono text-[10px] text-[#5D7F9E]">Weekdays ~9:00 AM PT</div>
            <div class="text-[10px] text-[#8E8E98] leading-snug">2-layer schema, academic/institutional/archival research (<span class="font-mono text-[#C7C7CF]">CRS/GAO, FRUS, NSArchive</span>, think tanks), Cross-Cultural Self-Reporting, Market Corollary Basket (<span class="font-mono text-[#C7C7CF]">correlation ≠ causation</span>), and clear-net principal public-activity refresh.</div>
          </div>
          <div class="border border-[#1E1E24] bg-[#08080A] p-2.5 space-y-1">
            <div class="flex items-center justify-between gap-1.5">
              <span class="font-semibold text-[#E8E8EC]">Daily Executive Brief</span>
              <span class="px-1.5 py-0.5 border border-[#2F7D57]/60 bg-[#102019] text-[9px] font-mono text-[#54A47D] whitespace-nowrap">ACTIVE</span>
            </div>
            <div class="font-mono text-[10px] text-[#5D7F9E]">Daily ~6:00 AM PT</div>
            <div class="text-[10px] text-[#8E8E98] leading-snug">13-tab reconcile + clear-net <span class="text-[#C7C7CF]">Administration Principals</span> public-activity refresh.</div>
          </div>
          <div class="border border-[#1E1E24] bg-[#08080A] p-2.5 space-y-1">
            <div class="flex items-center justify-between gap-1.5">
              <span class="font-semibold text-[#8E8E98]">Legacy Snapshot Sync Schedule</span>
              <span class="px-1.5 py-0.5 border border-[#9E7A38]/60 bg-[#221B10] text-[9px] font-mono text-[#C2994A] whitespace-nowrap">PAUSED</span>
            </div>
            <div class="font-mono text-[10px] text-[#5E5E68]">Superseded Schedule</div>
            <div class="text-[10px] text-[#8E8E98] leading-snug">Replaced by GitHub Actions <span class="font-mono text-[#C7C7CF]">sync-snapshot.yml</span> with <span class="font-mono text-[#C7C7CF]">concurrency:</span> lock.</div>
          </div>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#1E1E24] text-[10px]">
          <span class="font-mono text-[#8E8E98]">Last-Known Official Public Activity · Auto-refreshed via clear-net mentions (official/public events only)</span>
          <button type="button" class="font-mono uppercase text-[#5D7F9E] hover:text-[#E8E8EC] underline v2-jump-card" data-jump="pdb">Open PDB Principals</button>
        </div>
      </div>

      <details id="methodology-charters-panel" class="bg-[#0D0D10] border border-[#1E1E24] group">
        <summary class="px-3 py-2 cursor-pointer select-none flex flex-wrap items-center justify-between gap-2 bg-[#08080A] hover:bg-[#121216] list-none">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-[10px] font-mono uppercase tracking-[0.12em] text-[#E8E8EC] font-semibold">Methodology &amp; Charters</span>
            <span class="px-1.5 py-0.5 border border-[#5D7F9E]/50 bg-[#1B1D29] text-[9px] font-mono text-[#A9B4DF]">ARC-050 · ARC-051</span>
            <span class="text-[9px] font-mono text-[#5E5E68]">3-Tier Sourcing &amp; Framing Rule • 4-Check Propaganda &amp; Narrative-Coordination Lens</span>
          </div>
          <span class="text-[9px] font-mono text-[#5D7F9E] group-open:hidden">Expand ▾</span>
          <span class="text-[9px] font-mono text-[#5D7F9E] hidden group-open:inline">Collapse ▴</span>
        </summary>
        <div class="p-3 grid grid-cols-1 lg:grid-cols-2 gap-2.5 border-t border-[#1E1E24] text-[11px]">
          <div class="border border-[#1E1E24] bg-[#08080A] p-2.5 space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <span class="font-mono text-[10px] uppercase tracking-wider text-[#E8E8EC] font-semibold">3-Tier Sourcing &amp; Framing Rule</span>
              <span class="font-mono text-[9px] text-[#5D7F9E]">ARC-050</span>
            </div>
            <ul class="space-y-1 text-[10px] text-[#C7C7CF] leading-snug list-disc pl-4">
              <li><strong class="text-[#E8E8EC]">Tier 1 — Mainstream General News:</strong> Treated as <em>baseline / status-quo framing</em> — maps dominant narrative boundaries, never used alone as ground truth.</li>
              <li><strong class="text-[#E8E8EC]">Tier 2 — Financial Press (WSJ / Bloomberg):</strong> Elevated weight for target economies, capital flows, sanctions transmission, and corporate posture.</li>
              <li><strong class="text-[#E8E8EC]">Tier 3 — Primary Records &amp; Counter-Perspectives:</strong> Official filings, readouts, treaties, CRS/GAO, and posture-tagged domestic/cross-cultural outlets.</li>
            </ul>
          </div>
          <div class="border border-[#1E1E24] bg-[#08080A] p-2.5 space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <span class="font-mono text-[10px] uppercase tracking-wider text-[#E8E8EC] font-semibold">4-Check Narrative-Coordination Lens</span>
              <span class="font-mono text-[9px] text-[#C2994A]">ARC-051</span>
            </div>
            <div class="text-[9px] font-mono text-[#5E5E68]">Lippmann · Bernays · Ellul · Herman &amp; Chomsky — observable effects, no unproven covert claims</div>
            <ol class="space-y-1 text-[10px] text-[#C7C7CF] leading-snug list-decimal pl-4">
              <li><strong class="text-[#E8E8EC]">Angle Sought:</strong> Intended takeaway or framing boundary pushed by the source.</li>
              <li><strong class="text-[#E8E8EC]">Cross-Channel Sync:</strong> Timing/phrasing overlap across spokespeople, press, and platforms.</li>
              <li><strong class="text-[#E8E8EC]">Omissions:</strong> Primary records, timelines, or counter-voices systematically excluded.</li>
              <li><strong class="text-[#E8E8EC]">Observable Effect vs. Intent:</strong> Documented policy, market, or public-behavior shift separated from speculation.</li>
            </ol>
          </div>
        </div>
      </details>
    </div>
  `;
}

// 2. THREAT MODEL v1.0-extensible + DEEP LADDERS + 34 PRECEDENTS + 7x7 CONTAGION MATRIX
export function buildThreatV2Html(d) {
  const threats = d.threats || [];
  const ladders = d.deepLadders || [];
  const precs = d.precedents || [];
  const cg = d.contagion || { headers: [], rows: [], inbound: [], totalCoupling: 85 };
  const tm = d.threatModelMeta || {};

  return `
    <div class="space-y-3 mt-3">
      <div class="bg-[#0D0D10] border border-[#1E1E24] p-3">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div>
            <h2 class="text-xs font-semibold uppercase tracking-wider text-[#E8E8EC]">Predictive Threat Model Matrix (${threats.length} Vectors • ${esc(tm.modelVersion || 'v1.0-extensible')})</h2>
            <p class="text-[10px] font-mono text-[#5E5E68]">Bayesian-style calibrated estimates: Prior, Indicator Adj, Adjusted Prob, Delta, Confidence, Stage, Time-to-Impact &amp; Falsification</p>
          </div>
          <div class="flex flex-wrap gap-1.5 text-[10px] font-mono tabular-nums">
            <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[#E8E8EC]">Avg Adj: ${pct(tm.avgAdjustedProb)}</span>
            <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[#9E7A38]">Avg Δ: +${((Number(tm.avgDeltaVsPrior || 0)) * 100).toFixed(1)}pp</span>
            <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[#8E8E98]">Deep: ${tm.deepCount || 10} / Baseline: ${tm.baselineCount || 13}</span>
            <span class="px-1.5 py-0.5 border border-[#9E3A41]/60 bg-[#160B0C] text-[#9E3A41]">7×7 Coupling: ${cg.totalCoupling || 85}</span>
          </div>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-[11px]">
            <thead>
              <tr class="border-b border-[#1E1E24] text-[10px] font-mono uppercase text-[#8E8E98]">
                <th class="py-1.5 pr-2">ID</th>
                <th class="py-1.5 pr-2">Threat Vector</th>
                <th class="py-1.5 pr-2">Depth</th>
                <th class="py-1.5 pr-2 text-right">Prior</th>
                <th class="py-1.5 pr-2 text-right">Adj</th>
                <th class="py-1.5 pr-2 text-right">Adj Prob</th>
                <th class="py-1.5 pr-2 text-right">Δ pp</th>
                <th class="py-1.5 pr-2">Conf</th>
                <th class="py-1.5 pr-2">Escalation Stage</th>
                <th class="py-1.5 pr-2">TTI</th>
                <th class="py-1.5 pr-2">Anchors</th>
              </tr>
            </thead>
            <tbody>
              ${threats.map((t, i) => `
                <tr class="border-b border-[#1E1E24] hover:bg-[#121216] cursor-pointer v2-threat-row" data-tidx="${i}">
                  <td class="py-1.5 pr-2 font-mono text-[#5D7F9E] whitespace-nowrap">${esc(t.id)}</td>
                  <td class="py-1.5 pr-2 text-[#E8E8EC] max-w-[260px] truncate" title="${esc(t.vector)}">${esc(t.vector)}</td>
                  <td class="py-1.5 pr-2 font-mono text-[10px] text-[#8E8E98] whitespace-nowrap">${esc(t.modelDepth)}</td>
                  <td class="py-1.5 pr-2 font-mono tabular-nums text-right text-[#8E8E98]">${pct(t.baselinePrior, 0)}</td>
                  <td class="py-1.5 pr-2 font-mono tabular-nums text-right text-[#9E7A38]">${t.indicatorAdj != null ? `+${(t.indicatorAdj * 100).toFixed(0)}pp` : '—'}</td>
                  <td class="py-1.5 pr-2 font-mono tabular-nums text-right font-semibold text-[#E8E8EC]">${pct(t.adjustedProb, 0)}</td>
                  <td class="py-1.5 pr-2 font-mono tabular-nums text-right ${Number(t.deltaVsPrior) > 0 ? 'text-[#9E3A41]' : 'text-[#8E8E98]'}">${t.deltaVsPrior != null ? `+${(t.deltaVsPrior * 100).toFixed(0)}pp` : '—'}</td>
                  <td class="py-1.5 pr-2 font-mono text-[10px] text-[#8E8E98]">${esc(t.confidence)}</td>
                  <td class="py-1.5 pr-2 whitespace-nowrap">${sevBadge(t.escalationStage)}</td>
                  <td class="py-1.5 pr-2 font-mono text-[10px] text-[#8E8E98] whitespace-nowrap">${esc(t.timeToImpact)}</td>
                  <td class="py-1.5 pr-2 font-mono text-[10px] text-[#5E5E68] max-w-[140px] truncate">${esc(t.historicalAnchors)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="bg-[#0D0D10] border border-[#1E1E24] p-3">
        <h3 class="text-xs font-semibold uppercase tracking-wider text-[#E8E8EC] mb-2">Section B // Top 10 Deep Escalation Ladders (TH-Deep-01–TH-Deep-10)</h3>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-[11px]">
            <thead>
              <tr class="border-b border-[#1E1E24] text-[10px] font-mono uppercase text-[#8E8E98]">
                <th class="py-1.5 pr-2">ID</th>
                <th class="py-1.5 pr-2">Linked Vector</th>
                <th class="py-1.5 pr-2">S1 Watch</th>
                <th class="py-1.5 pr-2">S2 Warning</th>
                <th class="py-1.5 pr-2">S3 Pre-Kinetic</th>
                <th class="py-1.5 pr-2">S4 Disruptive</th>
                <th class="py-1.5 pr-2">S5 Systemic</th>
                <th class="py-1.5 pr-2">Cadence</th>
              </tr>
            </thead>
            <tbody>
              ${ladders.map((l, i) => `
                <tr class="border-b border-[#1E1E24] hover:bg-[#121216] cursor-pointer v2-ladder-row" data-lidx="${i}">
                  <td class="py-1.5 pr-2 font-mono text-[#5D7F9E] whitespace-nowrap">${esc(l.id)}</td>
                  <td class="py-1.5 pr-2 text-[#E8E8EC] min-w-[180px]">${esc(l.linkedVector)}</td>
                  <td class="py-1.5 pr-2 text-[#8E8E98] min-w-[130px]">${esc(l.stage1)}</td>
                  <td class="py-1.5 pr-2 text-[#8E8E98] min-w-[130px]">${esc(l.stage2)}</td>
                  <td class="py-1.5 pr-2 text-[#9E7A38] min-w-[130px]">${esc(l.stage3)}</td>
                  <td class="py-1.5 pr-2 text-[#9E3A41] min-w-[130px]">${esc(l.stage4)}</td>
                  <td class="py-1.5 pr-2 text-[#E8E8EC] min-w-[130px]">${esc(l.stage5)}</td>
                  <td class="py-1.5 pr-2 font-mono text-[10px] text-[#5E5E68] whitespace-nowrap">${esc(l.cadence)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="grid grid-cols-1 xl:grid-cols-12 gap-3">
        <div class="xl:col-span-5 bg-[#0D0D10] border border-[#1E1E24] p-3">
          <div class="flex items-center justify-between mb-2">
            <h3 class="text-xs font-semibold uppercase tracking-wider text-[#E8E8EC]">Section D // 7×7 Cross-Domain Contagion</h3>
            <span class="font-mono text-[10px] text-[#9E3A41] tabular-nums">TOTAL COUPLING: ${cg.totalCoupling || 85}</span>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-center text-[10px] font-mono tabular-nums border-collapse">
              <thead>
                <tr class="text-[#8E8E98] border-b border-[#1E1E24]">
                  <th class="text-left py-1 pr-2">Source \ Target</th>
                  ${(cg.headers || []).map(h => `<th class="px-1 py-1" title="${esc(h)}">${esc(h.split(' ')[0].slice(0, 6))}</th>`).join('')}
                </tr>
              </thead>
              <tbody>
                ${(cg.rows || []).map(r => `
                  <tr class="border-b border-[#1E1E24]">
                    <td class="text-left py-1.5 pr-2 text-[#E8E8EC] whitespace-nowrap">${esc(r.domain)}</td>
                    ${(r.values || []).map((v, idx) => {
                      const isSum = idx === (r.values.length - 1);
                      return `<td class="px-1.5 py-1.5 ${isSum ? 'text-[#E8E8EC] bg-[#08080A] font-semibold' : heatCellBg(v)}">${v === null ? '—' : esc(v)}</td>`;
                    }).join('')}
                  </tr>
                `).join('')}
                <tr class="bg-[#08080A] font-semibold text-[#E8E8EC]">
                  <td class="text-left py-1.5 pr-2">Inbound</td>
                  ${(cg.inbound || []).map(v => `<td class="px-1.5 py-1.5">${esc(v)}</td>`).join('')}
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="xl:col-span-7 bg-[#0D0D10] border border-[#1E1E24] p-3">
          <h3 class="text-xs font-semibold uppercase tracking-wider text-[#E8E8EC] mb-2">Section C // Historical Base-Rate Corpus (${precs.length} Precedents • HP-01–HP-34)</h3>
          <div class="overflow-x-auto max-h-[340px] thin-scroll">
            <table class="w-full text-left text-[11px]">
              <thead class="sticky top-0 bg-[#0D0D10]">
                <tr class="border-b border-[#1E1E24] text-[10px] font-mono uppercase text-[#8E8E98]">
                  <th class="py-1.5 pr-2">ID</th>
                  <th class="py-1.5 pr-2">Date</th>
                  <th class="py-1.5 pr-2">Event</th>
                  <th class="py-1.5 pr-2">Domain</th>
                  <th class="py-1.5 pr-2">Vectors</th>
                  <th class="py-1.5">Src</th>
                </tr>
              </thead>
              <tbody>
                ${precs.map((p, i) => `
                  <tr class="border-b border-[#1E1E24] hover:bg-[#121216] cursor-pointer v2-prec-row" data-pidx="${i}">
                    <td class="py-1.5 pr-2 font-mono text-[#5D7F9E] whitespace-nowrap">${esc(p.id)}</td>
                    <td class="py-1.5 pr-2 font-mono text-[10px] text-[#8E8E98] whitespace-nowrap">${esc(p.date)}</td>
                    <td class="py-1.5 pr-2 text-[#E8E8EC]">${esc(p.event)}</td>
                    <td class="py-1.5 pr-2 font-mono text-[10px] text-[#8E8E98] whitespace-nowrap">${esc(p.domain)}</td>
                    <td class="py-1.5 pr-2 font-mono text-[10px] text-[#9E7A38] whitespace-nowrap">${esc(p.linkedVectors)}</td>
                    <td class="py-1.5">${safeLink(p.url)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function bindThreatV2Events(container, d) {
  container.querySelectorAll('.v2-threat-row').forEach(el => {
    el.addEventListener('click', () => {
      const t = (d.threats || [])[Number(el.dataset.tidx)];
      if (!t) return;
      showDetail(`${t.id} // ${t.sector}`, `${t.escalationStage || ''} • ${t.modelDepth || ''}`, sevBadge(t.severity), [
        { label: 'Threat Vector', value: t.vector },
        { label: 'Predictive Calibration', value: `Prior: ${pct(t.baselinePrior)} | Indicator Adj: ${t.indicatorAdj != null ? `+${(t.indicatorAdj*100).toFixed(1)}pp` : '—'} | Adjusted Prob: ${pct(t.adjustedProb)} | Delta: ${t.deltaVsPrior != null ? `+${(t.deltaVsPrior*100).toFixed(1)}pp` : '—'} | Confidence: ${t.confidence}` },
        { label: 'Time-to-Impact & Exposure', value: `${t.timeToImpact} • Pillar: ${t.pillarExposure}` },
        { label: 'Historical Anchors', value: t.historicalAnchors },
        { label: 'Measurable Leading Indicators', value: t.leadingIndicators },
        { label: 'Falsification / De-escalation Criteria', value: t.falsification },
        { label: 'Mitigation / Intervention', value: t.mitigation },
        { label: 'Affected Entities / Tickers', value: t.affected },
      ]);
    });
  });
  container.querySelectorAll('.v2-ladder-row').forEach(el => {
    el.addEventListener('click', () => {
      const l = (d.deepLadders || [])[Number(el.dataset.lidx)];
      if (!l) return;
      showDetail(`${l.id} // Escalation Ladder`, l.linkedVector, `<span class="font-mono text-[10px] text-[#5D7F9E]">${esc(l.cadence)}</span>`, [
        { label: 'Stage 1 — Watch', value: l.stage1 },
        { label: 'Stage 2 — Warning', value: l.stage2 },
        { label: 'Stage 3 — Pre-Kinetic', value: l.stage3 },
        { label: 'Stage 4 — Disruptive', value: l.stage4 },
        { label: 'Stage 5 — Systemic', value: l.stage5 },
        { label: 'Indicator Weights', value: l.weights },
        { label: 'Sector / ETF Sensitivity', value: l.sensitivity },
        { label: 'Defensive / Policy Posture', value: l.posture },
      ]);
    });
  });
  container.querySelectorAll('.v2-prec-row').forEach(el => {
    el.addEventListener('click', () => {
      const p = (d.precedents || [])[Number(el.dataset.pidx)];
      if (!p) return;
      showDetail(`${p.id} // ${p.event}`, `${p.date} • ${p.domain}`, `<span class="font-mono text-[10px] text-[#9E7A38]">${esc(p.linkedVectors)}</span>`, [
        { label: 'Sphere / Bloc', value: p.sphere },
        { label: 'Duration / Resolution', value: p.duration },
        { label: 'Observed Economic / Market Impact', value: p.impact },
        { label: 'Base-Rate Lesson / Pattern', value: p.lesson },
        { label: 'Primary Source', value: safeLink(p.url, p.url), isHtml: true },
      ]);
    });
  });
}

// 3. CONTRACT QUALITY & UNIFIED HUB ADMIRALTY SUPPLEMENTS
export function buildContractQualityHtml(d) {
  const rows = d.contracts || [];
  return `
    <div class="bg-[#0D0D10] border border-[#1E1E24] p-3 mt-3">
      <h3 class="text-xs font-semibold uppercase tracking-wider text-[#E8E8EC] mb-2">Contract &amp; Catalyst Quality Columns (v2.0 • L:R)</h3>
      <div class="gt-table-scroll overflow-x-auto">
        <table class="w-full text-left text-[11px]">
          <thead>
            <tr class="border-b border-[#1E1E24] text-[10px] font-mono uppercase text-[#8E8E98]">
              <th class="py-1.5 pr-2">Date</th>
              <th class="py-1.5 pr-2">Entity</th>
              <th class="py-1.5 pr-2">Award Type</th>
              <th class="py-1.5 pr-2 text-right">Funded ($B)</th>
              <th class="py-1.5 pr-2 text-right">Obligated ($B)</th>
              <th class="py-1.5 pr-2 text-right">Ceiling ($B)</th>
              <th class="py-1.5 pr-2">Duration</th>
              <th class="py-1.5 pr-2">Awardee Share</th>
              <th class="py-1.5">Margin / Execution Risk Note</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(c => `
              <tr class="border-b border-[#1E1E24] hover:bg-[#121216]">
                <td class="py-1.5 pr-2 font-mono text-[10px] text-[#8E8E98] whitespace-nowrap">${esc(c.date)}</td>
                <td class="py-1.5 pr-2 text-[#E8E8EC] whitespace-nowrap">${esc(c.entity)}</td>
                <td class="py-1.5 pr-2 font-mono text-[10px] text-[#5D7F9E] whitespace-nowrap">${esc(c.awardType || c.type)}</td>
                <td class="py-1.5 pr-2 font-mono tabular-nums text-right text-[#8E8E98]">${moneyB(c.fundedB)}</td>
                <td class="py-1.5 pr-2 font-mono tabular-nums text-right text-[#8E8E98]">${moneyB(c.obligatedB)}</td>
                <td class="py-1.5 pr-2 font-mono tabular-nums text-right text-[#E8E8EC]">${moneyB(c.ceilingB)}</td>
                <td class="py-1.5 pr-2 font-mono text-[10px] text-[#8E8E98] whitespace-nowrap">${esc(c.duration || '—')}</td>
                <td class="py-1.5 pr-2 text-[#8E8E98]">${esc(c.awardeeShare || '—')}</td>
                <td class="py-1.5 text-[#8E8E98]">${esc(c.riskNote || '—')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

export function buildUnifiedHubBannerHtml(d) {
  const hub = d.unifiedHub || [];
  const grpCounts = {};
  const disc = { OSINT: 0, 'Commercial Telemetry': 0, SIGINT: 0, HUMINT: 0 };
  let ab = 0, cf = 0;
  hub.forEach(h => {
    const g = h.sourceGroup || 'Other';
    grpCounts[g] = (grpCounts[g] || 0) + 1;
    const di = h.discipline || 'OSINT';
    disc[di] = (disc[di] || 0) + 1;
    const rel = String(h.reliability || '').toUpperCase().slice(0, 1);
    if (rel === 'A' || rel === 'B') ab++;
    else if (['C', 'D', 'E', 'F'].includes(rel)) cf++;
  });
  const grpSummary = Object.entries(grpCounts).map(([k, v]) => `${v} ${k}`).join(' + ');
  return `
    <div class="bg-[#0D0D10] border border-[#1E1E24] p-3 mb-3">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div>
          <h3 class="text-xs font-semibold uppercase tracking-wider text-[#E8E8EC]">Unified Intel &amp; OSINT Hub (${hub.length} = ${esc(grpSummary)})</h3>
          <p class="text-[10px] font-mono text-[#5E5E68]">Corrected IC discipline taxonomy &amp; Admiralty A–F / 1–6 reliability/credibility grading</p>
        </div>
        <div class="flex flex-wrap gap-1.5 text-[10px] font-mono tabular-nums">
          <span class="px-1.5 py-0.5 border border-[#5D7F9E]/60 bg-[#0B1116] text-[#5D7F9E]">OSINT: ${disc.OSINT || 0}</span>
          <span class="px-1.5 py-0.5 border border-[#2F7D57]/60 bg-[#0B1611] text-[#2F7D57]">Comm Telemetry: ${disc['Commercial Telemetry'] || 0}</span>
          <span class="px-1.5 py-0.5 border border-[#9E7A38]/60 bg-[#16120B] text-[#9E7A38]">SIGINT: ${disc.SIGINT || 0}</span>
          <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[#8E8E98]">HUMINT: ${disc.HUMINT || 0}</span>
          <span class="px-1.5 py-0.5 border border-[#2F7D57]/60 bg-[#0B1611] text-[#2F7D57]">Adm A–B: ${ab}</span>
          <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[#8E8E98]">Adm C–F: ${cf}</span>
        </div>
      </div>
      <div class="overflow-x-auto max-h-[260px] thin-scroll">
        <table class="w-full text-left text-[11px]">
          <thead class="sticky top-0 bg-[#0D0D10]">
            <tr class="border-b border-[#1E1E24] text-[10px] font-mono uppercase text-[#8E8E98]">
              <th class="py-1 pr-2">ID</th>
              <th class="py-1 pr-2">Source / Channel</th>
              <th class="py-1 pr-2">Group</th>
              <th class="py-1 pr-2">Domain</th>
              <th class="py-1 pr-2">Discipline</th>
              <th class="py-1 pr-2">Admiralty</th>
              <th class="py-1 pr-2">Status</th>
              <th class="py-1">Link</th>
            </tr>
          </thead>
          <tbody>
            ${hub.map(h => `
              <tr class="border-b border-[#1E1E24] hover:bg-[#121216]">
                <td class="py-1 pr-2 font-mono text-[#5D7F9E] whitespace-nowrap">${esc(h.id)}</td>
                <td class="py-1 pr-2 text-[#E8E8EC] max-w-[240px] truncate">${esc(h.name)}</td>
                <td class="py-1 pr-2 font-mono text-[10px] text-[#8E8E98] whitespace-nowrap">${esc(h.sourceGroup)}</td>
                <td class="py-1 pr-2 text-[#8E8E98] whitespace-nowrap">${esc(h.domain)}</td>
                <td class="py-1 pr-2 font-mono text-[10px] text-[#2F7D57] whitespace-nowrap">${esc(h.discipline)}</td>
                <td class="py-1 pr-2 font-mono text-[10px] text-[#E8E8EC] whitespace-nowrap">${esc(h.reliability || '—')} / ${esc(h.credibility || '—')}</td>
                <td class="py-1 pr-2 font-mono text-[10px] text-[#8E8E98] whitespace-nowrap">${esc(h.verification)}</td>
                <td class="py-1">${safeLink(h.url)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// 4. INTERACTIVE TAB: STRATEGIC SCENARIO WORKBENCH (SC-01..SC-22)
function _scSevPill(label, sevNum) {
  const n = Number(sevNum) || 0;
  const txt = esc(label || (n >= 5 ? 'Critical' : n === 4 ? 'Severe' : n === 3 ? 'High' : 'Elevated'));
  if (n >= 5) return `<span class="sc-badge sc-sev-crit">${txt}</span>`;
  if (n === 4) return `<span class="sc-badge sc-sev-sev">${txt}</span>`;
  if (n === 3) return `<span class="sc-badge sc-sev-high">${txt}</span>`;
  return `<span class="sc-badge sc-sev-elev">${txt}</span>`;
}

function _scStatusPill(status) {
  const st = (status || '').toLowerCase();
  const cls = st.includes('escalat') ? 'sc-st-esc' : st.includes('active') ? 'sc-st-act' : st.includes('elevat') ? 'sc-st-elev' : 'sc-st-mon';
  return `<span class="sc-badge ${cls}">${esc(status || 'Monitoring')}</span>`;
}

function _scLensScore(r, lens) {
  const l = (lens || 'all').toLowerCase();
  if (l === 'all') return { rank: 0, match: 'neutral' };
  const pl = (r.primaryLens || '').toLowerCase();
  if (pl === l) return { rank: 0, match: 'primary' };
  if (pl.includes('cross')) return { rank: 1, match: 'cross' };
  return { rank: 2, match: 'dim' };
}

function _scTheaterBucket(region) {
  const r = (region || '').toLowerCase();
  if (/taiwan|china|indo-pacific|south china|korea|dprk/.test(r)) return 'Indo-Pacific';
  if (/iran|israel|levant|red sea|hormuz|gulf|lebanon|syria/.test(r)) return 'Middle East / Red Sea';
  if (/russia|ukraine|nato|europe|baltic|arctic|greenland/.test(r)) return 'Europe / Arctic';
  if (/india|pakistan|south asia|kashmir/.test(r)) return 'South Asia';
  if (/panama|latam|americas|central|south america/.test(r)) return 'Americas';
  if (/orbital|space/.test(r)) return 'Space / Orbital';
  return 'Global / Cross-Theater';
}

let _scManifestLoaded = false;

let _impactPtsCache = null;
const _insetMaps = new Map();

function destroyInsetMaps() {
  for (const m of _insetMaps.values()) {
    try { m.remove(); } catch (_) {}
  }
  _insetMaps.clear();
}

function hydrateImpactInsets(hostId = 'impact-points-inset-panel') {
  const host = document.getElementById(hostId);
  if (!host) return;
  const render = (data) => {
    destroyInsetMaps();
    const pts = data?.points || [];
    if (!pts.length) { host.innerHTML = ''; return; }
    const badgeCls = (t) => /exact/i.test(t)
      ? 'border-[#00d4ff]/60 bg-[#071A21] text-[#00d4ff]'
      : /near|approx/i.test(t)
      ? 'border-[#9E7A38]/70 bg-[#1B1508] text-[#E6C987]'
      : 'border-[#9E3A41]/70 bg-[#241013] text-[#E37A80]';
    const ringColor = (t) => /exact/i.test(t) ? '#00d4ff' : /near|approx/i.test(t) ? '#E6C987' : '#E37A80';

    host.innerHTML = `
      <div class="bg-[#0D0D10] border border-[#2A2A32] p-3 space-y-2 mb-3">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E1E24] pb-1.5">
          <div class="flex flex-wrap items-center gap-2">
            <h3 class="text-xs font-semibold uppercase tracking-wider text-[#E8E8EC]">Precision Target &amp; Point-of-Impact Insets (${pts.length})</h3>
            <span class="px-1.5 py-0.5 border border-[#43d98a]/50 bg-[#0D1E16] text-[#43d98a] font-mono text-[8px] uppercase">Building-Level z17–19 · Esri Satellite / Dark Toggle</span>
          </div>
          <span class="font-mono text-[8.5px] text-[#6E6E7A]">EXACT defaults to z17 · APPROX / UNVERIFIED auto-fits uncertainty circle</span>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
          ${pts.map(p => {
            const cb = formatCoordBlock(p.lat, p.lon);
            const u = safeUrl(p.sourceUrl || '');
            const isExact = /exact/i.test(p.precisionTag);
            return `
              <div class="bg-[#08080A] border border-[#1E1E24] p-2.5 space-y-1.5 flex flex-col justify-between">
                <div class="space-y-1.5">
                  <div class="flex items-center justify-between gap-1 font-mono text-[8px]">
                    <span class="px-1 py-0.5 border uppercase ${badgeCls(p.precisionTag)}">${esc(p.precisionTag)}</span>
                    <span class="text-[#6E6E7A]">${esc(p.id)} · ${esc(p.scenarioId || '')}</span>
                  </div>
                  <div class="text-[11px] font-medium text-[#E8E8EC] leading-snug">${esc(p.name)}</div>

                  <!-- Interactive Building-Level Leaflet Inset Mini-Map -->
                  <div class="relative h-36 w-full border border-[#2A2A32] bg-[#050507] overflow-hidden">
                    <div id="poi-inset-${esc(p.id)}" class="h-full w-full"></div>
                    <!-- Crisp crosshair reticle -->
                    <div class="pointer-events-none absolute inset-0 flex items-center justify-center z-[420]">
                      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" style="filter:drop-shadow(0 0 2px rgba(0,0,0,0.9))">
                        <circle cx="12" cy="12" r="7" fill="none" stroke="${ringColor(p.precisionTag)}" stroke-width="1" opacity="0.85"/>
                        <line x1="12" y1="2" x2="12" y2="8" stroke="${ringColor(p.precisionTag)}" stroke-width="1.2"/>
                        <line x1="12" y1="16" x2="12" y2="22" stroke="${ringColor(p.precisionTag)}" stroke-width="1.2"/>
                        <line x1="2" y1="12" x2="8" y2="12" stroke="${ringColor(p.precisionTag)}" stroke-width="1.2"/>
                        <line x1="16" y1="12" x2="22" y2="12" stroke="${ringColor(p.precisionTag)}" stroke-width="1.2"/>
                        <circle cx="12" cy="12" r="1.2" fill="${ringColor(p.precisionTag)}"/>
                      </svg>
                    </div>
                    <!-- SAT / DARK basemap toggle -->
                    <div class="absolute top-1.5 right-1.5 z-[450] inline-flex border border-[#2A2A32] bg-[#08080A]/90 font-mono text-[7.5px]">
                      <button type="button" data-inset-basemap="sat" data-inset-id="${esc(p.id)}" class="px-1.5 py-0.5 text-[#00d4ff] bg-[#071A21] uppercase cursor-pointer">SAT</button>
                      <button type="button" data-inset-basemap="dark" data-inset-id="${esc(p.id)}" class="px-1.5 py-0.5 text-[#8E8E98] border-l border-[#2A2A32] uppercase cursor-pointer">DARK</button>
                    </div>
                    <div class="absolute bottom-1 right-1.5 z-[450] px-1 py-0.5 bg-[#08080A]/80 font-mono text-[7px] text-[#C7C7CF] pointer-events-none">${isExact ? 'z17–19 BUILDING' : `±${esc(p.radiusKm || 10)}km UNCERTAINTY`}</div>
                  </div>

                  <div class="bg-[#050507] border border-[#1E1E24] px-2 py-1 font-mono text-[8.5px] space-y-0.5">
                    <div class="flex items-center justify-between gap-2">
                      <span><span class="text-[#6E6E7A]">DD:</span> <span class="text-[#E8E8EC]">${esc(cb.dd)}</span></span>
                      <button type="button" data-copy-coord="${esc(`${cb.dd} | ${cb.dms} | ${cb.mgrs}`)}" class="text-[7.5px] px-1 border border-[#2A2A32] text-[#8BB4D9] hover:text-[#E8E8EC] uppercase cursor-pointer">Copy</button>
                    </div>
                    <div><span class="text-[#6E6E7A]">DMS:</span> <span class="text-[#C7C7CF]">${esc(cb.dms)}</span></div>
                    <div><span class="text-[#6E6E7A]">MGRS:</span> <span class="text-[#00d4ff]">${esc(cb.mgrs)}</span></div>
                  </div>
                  <div class="font-mono text-[8.5px] text-[#E6C987]">${esc(p.bdaStatus)} · ${esc(p.dtg)}</div>
                </div>
                <div class="pt-1 border-t border-[#1E1E24] flex items-center justify-between gap-2 font-mono text-[8.5px]">
                  <button type="button" data-zoom-poi="${esc(p.id)}" class="px-2 py-0.5 border border-[#00d4ff]/60 bg-[#071A21] text-[#00d4ff] hover:text-[#E8E8EC] uppercase cursor-pointer">Zoom COP ⌖</button>
                  ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" class="text-[#5D7F9E] underline truncate">${esc(p.source)} ↗</a>` : `<span class="text-[#6E6E7A] truncate">${esc(p.source)}</span>`}
                </div>
              </div>`;
          }).join('')}
        </div>
      </div>`;

    // Initialize interactive Leaflet mini-maps with Esri World Imagery + CARTO Dark toggle
    if (window.L) {
      pts.forEach(p => {
        const elId = `poi-inset-${p.id}`;
        const mEl = document.getElementById(elId);
        if (!mEl || !Number.isFinite(p.lat) || !Number.isFinite(p.lon)) return;
        const isExact = /exact/i.test(p.precisionTag);
        const col = ringColor(p.precisionTag);
        const map = window.L.map(mEl, {
          center: [p.lat, p.lon],
          zoom: isExact ? 17 : 10,
          minZoom: 3,
          maxZoom: 19,
          zoomControl: true,
          attributionControl: true,
          scrollWheelZoom: false,
        });
        const satLayer = window.L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
          maxZoom: 19,
          maxNativeZoom: 18,
          attribution: 'Tiles &copy; Esri',
        }).addTo(map);
        const darkLayer = window.L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
          maxZoom: 19,
          subdomains: 'abcd',
          attribution: '&copy; OSM &copy; CARTO',
        });
        try { window.L.control.scale({ imperial: false, metric: true, position: 'bottomleft' }).addTo(map); } catch (_) {}

        if (Number.isFinite(p.radiusKm) && p.radiusKm > 0) {
          const circ = window.L.circle([p.lat, p.lon], {
            radius: p.radiusKm * 1000,
            color: col,
            weight: 1.2,
            opacity: 0.85,
            fillColor: col,
            fillOpacity: isExact ? 0.06 : 0.14,
            dashArray: isExact ? undefined : '5 4',
          }).addTo(map);
          if (!isExact) {
            try { map.fitBounds(circ.getBounds(), { padding: [14, 14] }); } catch (_) {}
          }
        }
        map._gtraxSat = satLayer;
        map._gtraxDark = darkLayer;
        _insetMaps.set(p.id, map);
        setTimeout(() => { try { map.invalidateSize(false); } catch (_) {} }, 120);
      });
    }

    host.querySelectorAll('[data-inset-basemap]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.insetId;
        const mode = btn.dataset.insetBasemap;
        const map = _insetMaps.get(id);
        if (!map) return;
        if (mode === 'sat') {
          if (map.hasLayer(map._gtraxDark)) map.removeLayer(map._gtraxDark);
          if (!map.hasLayer(map._gtraxSat)) map._gtraxSat.addTo(map);
        } else {
          if (map.hasLayer(map._gtraxSat)) map.removeLayer(map._gtraxSat);
          if (!map.hasLayer(map._gtraxDark)) map._gtraxDark.addTo(map);
        }
        host.querySelectorAll(`[data-inset-id="${id}"]`).forEach(b => {
          const act = b.dataset.insetBasemap === mode;
          b.className = `px-1.5 py-0.5 uppercase cursor-pointer ${b.dataset.insetBasemap === 'dark' ? 'border-l border-[#2A2A32] ' : ''}${act ? 'text-[#00d4ff] bg-[#071A21]' : 'text-[#8E8E98]'}`;
        });
      });
    });

    host.querySelectorAll('[data-copy-coord]').forEach(btn => {
      btn.addEventListener('click', () => {
        const txt = btn.dataset.copyCoord || '';
        try { navigator.clipboard?.writeText(txt); } catch (_) {}
        const orig = btn.textContent;
        btn.textContent = 'Copied';
        setTimeout(() => { btn.textContent = orig; }, 1200);
      });
    });

    host.querySelectorAll('[data-zoom-poi]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (window.__gtraxZoomToImpactPoint) window.__gtraxZoomToImpactPoint(btn.dataset.zoomPoi);
      });
    });
  };
  if (_impactPtsCache) { render(_impactPtsCache); return; }
  fetch('./data/impact_points.json?v=3.0b1', { cache: 'no-cache' })
    .then(r => r.ok ? r.json() : { points: [] })
    .then(d => { _impactPtsCache = d; render(d); })
    .catch(() => { host.innerHTML = ''; });
}


let _dossierTimelinesCache = null;
const _tlState = { dossier: 'ALL', sort: 'desc' }; // 'desc' = newest first

function hydrateDossierTimelines(hostId = 'dossier-timelines-panel') {
  const host = document.getElementById(hostId);
  if (!host) return;
  const render = (data) => {
    const groups = data?.timelines || [];
    if (!groups.length) { host.innerHTML = ''; return; }
    const filteredGroups = _tlState.dossier === 'ALL'
      ? groups
      : groups.filter(g => g.dossierId === _tlState.dossier);
    const confCls = (c) => /document/i.test(c)
      ? 'border-[#2F7D57]/60 bg-[#0D1E16] text-[#54A47D]'
      : /corroborated/i.test(c)
      ? 'border-[#5D7F9E]/60 bg-[#0B1116] text-[#8BB4D9]'
      : 'border-[#9E7A38]/70 bg-[#1B1508] text-[#E6C987]';

    host.innerHTML = `
      <div class="bg-[#0D0D10] border border-[#2A2A32] p-3 space-y-2.5 mb-3">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E1E24] pb-1.5">
          <div class="flex flex-wrap items-center gap-2">
            <h3 class="text-xs font-semibold uppercase tracking-wider text-[#E8E8EC]">Structured Dossier Event Timelines</h3>
            <span class="px-1.5 py-0.5 border border-[#00d4ff]/50 bg-[#071A21] text-[#00d4ff] font-mono text-[8px] uppercase">DTG · Location · Assets · Confidence</span>
          </div>
          <div class="flex flex-wrap items-center gap-1 font-mono text-[8.5px]">
            ${['ALL', ...groups.map(g => g.dossierId)].map(id => `
              <button type="button" data-tl-filter="${esc(id)}" class="px-2 py-0.5 border uppercase cursor-pointer ${_tlState.dossier === id ? 'border-[#00d4ff] bg-[#071A21] text-[#00d4ff]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}">${esc(id === 'ALL' ? 'All Dossiers' : id)}</button>
            `).join('')}
            <button type="button" data-tl-sort="toggle" class="ml-1 px-2 py-0.5 border border-[#5D7F9E]/60 bg-[#0B1116] text-[#8BB4D9] uppercase cursor-pointer">${_tlState.sort === 'desc' ? 'Newest First ↓' : 'Oldest First ↑'}</button>
          </div>
        </div>

        <div class="space-y-3">
          ${filteredGroups.map(g => {
            const evs = (g.events || []).slice().sort((a, b) => {
              const ta = Date.parse(a.isoDate || '') || 0;
              const tb = Date.parse(b.isoDate || '') || 0;
              return _tlState.sort === 'desc' ? tb - ta : ta - tb;
            });
            return `
              <div class="bg-[#08080A] border border-[#1E1E24] p-2.5 space-y-2">
                <div class="flex items-center justify-between gap-2 font-mono text-[9.5px] border-b border-[#1E1E24] pb-1">
                  <span class="font-semibold text-[#E8E8EC] uppercase tracking-wider">${esc(g.title)}</span>
                  <span class="text-[#8E8E98]">${esc(g.theater)} · ${evs.length} events</span>
                </div>
                <div class="relative pl-4 space-y-2.5 border-l border-[#2A2A32] ml-1.5">
                  ${evs.map(ev => {
                    const u = safeUrl(ev.sourceUrl || '');
                    const hasCoord = Number.isFinite(ev.lat) && Number.isFinite(ev.lon);
                    return `
                      <div class="relative bg-[#0D0D10] border border-[#1E1E24] p-2 space-y-1">
                        <span class="absolute -left-[21px] top-3 w-2.5 h-2.5 rounded-full border border-[#00d4ff] bg-[#071A21]"></span>
                        <div class="flex flex-wrap items-center justify-between gap-1.5 font-mono text-[8.5px]">
                          <div class="flex flex-wrap items-center gap-1.5">
                            <span class="text-[#00d4ff] font-semibold">${esc(ev.dtg)}</span>
                            <span class="text-[#C7C7CF]">${esc(ev.location)}</span>
                            ${hasCoord ? `<button type="button" data-tl-jump-poi="${esc(ev.poiId || '')}" data-tl-lat="${ev.lat}" data-tl-lon="${ev.lon}" data-tl-label="${esc(ev.location)}" class="px-1.5 py-0.5 border border-[#00d4ff]/50 bg-[#071A21] text-[#00d4ff] hover:text-[#E8E8EC] text-[7.5px] uppercase cursor-pointer">Jump ⌖</button>` : ''}
                          </div>
                          <span class="px-1 py-0.5 border uppercase text-[7.5px] ${confCls(ev.confidence)}">${esc(ev.confidence)}</span>
                        </div>
                        <div class="flex flex-wrap items-center gap-1">
                          ${(ev.assets || []).map(a => `<span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] font-mono text-[7.5px] text-[#A9B4DF]">${esc(a)}</span>`).join('')}
                          ${ev.bdaStatus ? `<span class="px-1.5 py-0.5 border border-[#9E7A38]/50 bg-[#1B1508] font-mono text-[7.5px] text-[#E6C987] uppercase">${esc(ev.bdaStatus)}</span>` : ''}
                        </div>
                        <div class="text-[11px] text-[#E8E8EC] leading-snug">${esc(ev.summary)}</div>
                        <div class="flex flex-wrap items-center justify-between gap-2 font-mono text-[8px] pt-0.5 border-t border-[#1E1E24]">
                          <span class="text-[#6E6E7A]">${esc(ev.precisionTag || 'UNCLASSIFIED')}</span>
                          ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" class="text-[#5D7F9E] hover:text-[#E8E8EC] underline">${esc(ev.sourceLabel || 'Source')} ↗</a>` : `<span class="text-[#6E6E7A]">${esc(ev.sourceLabel || '')}</span>`}
                        </div>
                      </div>`;
                  }).join('')}
                </div>
              </div>`;
          }).join('')}
        </div>
      </div>`;

    host.querySelectorAll('[data-tl-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        _tlState.dossier = btn.dataset.tlFilter || 'ALL';
        render(data);
      });
    });
    host.querySelector('[data-tl-sort="toggle"]')?.addEventListener('click', () => {
      _tlState.sort = _tlState.sort === 'desc' ? 'asc' : 'desc';
      render(data);
    });
    host.querySelectorAll('[data-tl-jump-poi]').forEach(btn => {
      btn.addEventListener('click', () => {
        const poiId = btn.dataset.tlJumpPoi;
        if (poiId && window.__gtraxZoomToImpactPoint) {
          window.__gtraxZoomToImpactPoint(poiId);
        } else if (window.__gtraxZoomToCoord) {
          const lat = Number(btn.dataset.tlLat);
          const lon = Number(btn.dataset.tlLon);
          window.__gtraxZoomToCoord(lat, lon, btn.dataset.tlLabel || '', 11);
        }
      });
    });
  };
  if (_dossierTimelinesCache) { render(_dossierTimelinesCache); return; }
  fetch('./data/dossier_timelines.json?v=3.0b1', { cache: 'no-cache' })
    .then(r => r.ok ? r.json() : { timelines: [] })
    .then(d => { _dossierTimelinesCache = d; render(d); })
    .catch(() => { host.innerHTML = ''; });
}


let _strikeWavesCache = null;
let _activeWaveFilter = 'All Waves';

function hydrateStrikeWaves(hostId = 'strike-waves-panel') {
  const host = document.getElementById(hostId);
  if (!host) return;
  const render = (data) => {
    const waves = data?.waves || [];
    if (!waves.length) { host.innerHTML = ''; return; }
    const sm = data.summaryMetrics || {};
    const filterOpts = ['All Waves', 'Wave 1', 'Wave 2', 'Wave 3', 'Retaliation'];
    const filtered = _activeWaveFilter === 'All Waves'
      ? waves
      : waves.filter(w => w.wave === _activeWaveFilter);
    const confCls = (c) => /document/i.test(c)
      ? 'border-[#2F7D57]/60 bg-[#0D1E16] text-[#54A47D]'
      : /corroborated/i.test(c)
      ? 'border-[#5D7F9E]/60 bg-[#0B1116] text-[#8BB4D9]'
      : 'border-[#9E3A41]/70 bg-[#241013] text-[#E37A80]';

    host.innerHTML = `
      <div class="bg-[#0D0D10] border border-[#2A2A32] p-3 space-y-2.5 mb-3">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E1E24] pb-1.5">
          <div class="flex flex-wrap items-center gap-2">
            <h3 class="text-xs font-semibold uppercase tracking-wider text-[#E8E8EC]">Multi-Wave Strike Sequencing · ${esc(data.operationTitle || 'SC-04')}</h3>
            <span class="px-1.5 py-0.5 border border-[#E6C987]/60 bg-[#1B1508] text-[#E6C987] font-mono text-[8px] uppercase">ARC-050 / ARC-051</span>
          </div>
          <div class="flex flex-wrap items-center gap-1 font-mono text-[8.5px]">
            ${filterOpts.map(w => `
              <button type="button" data-wave-pill="${esc(w)}" class="px-2 py-0.5 border uppercase cursor-pointer ${_activeWaveFilter === w ? 'border-[#00d4ff] bg-[#071A21] text-[#00d4ff]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}">${esc(w)}</button>
            `).join('')}
            <button type="button" data-wave-map-btn="1" class="ml-1 px-2 py-0.5 border border-[#E6C987]/60 bg-[#1B1508] text-[#E6C987] uppercase cursor-pointer">Plot Vectors on COP ⌖</button>
          </div>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-5 gap-2 font-mono text-[9.5px]">
          <div class="bg-[#08080A] border border-[#1E1E24] px-2 py-1.5"><div class="text-[8px] text-[#8E8E98] uppercase">Missiles</div><div class="text-sm font-semibold text-[#E8E8EC] tabular-nums">${esc(sm.missilesReported ?? '—')}</div></div>
          <div class="bg-[#08080A] border border-[#1E1E24] px-2 py-1.5"><div class="text-[8px] text-[#8E8E98] uppercase">Total Drones</div><div class="text-sm font-semibold text-[#E8E8EC] tabular-nums">${esc(sm.dronesTotal ?? '—')}</div></div>
          <div class="bg-[#08080A] border border-[#1E1E24] px-2 py-1.5"><div class="text-[8px] text-[#8E8E98] uppercase">Jet Shahed</div><div class="text-sm font-semibold text-[#E6C987] tabular-nums">${esc(sm.jetShahedCount ?? '—')}</div></div>
          <div class="bg-[#08080A] border border-[#1E1E24] px-2 py-1.5"><div class="text-[8px] text-[#8E8E98] uppercase">Outage Regions</div><div class="text-sm font-semibold text-[#E37A80] tabular-nums">${esc(sm.regionsEmergencyOutages ?? '—')}</div></div>
          <div class="bg-[#08080A] border border-[#1E1E24] px-2 py-1.5 col-span-2 sm:col-span-1"><div class="text-[8px] text-[#8E8E98] uppercase">POW Swap</div><div class="text-sm font-semibold text-[#54A47D] tabular-nums">${esc(sm.powSwap || '—')}</div></div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
          ${filtered.map(w => {
            const u = safeUrl(w.sourceUrl || '');
            return `
              <div class="bg-[#08080A] border border-[#1E1E24] p-2.5 space-y-1.5">
                <div class="flex items-center justify-between gap-2 font-mono text-[8.5px]">
                  <span class="text-[#00d4ff] font-semibold uppercase">${esc(w.wave)} · ${esc(w.dtg)}</span>
                  <span class="px-1 py-0.5 border uppercase text-[7.5px] ${confCls(w.confidence)}">${esc(w.confidence)}</span>
                </div>
                <div class="text-[10.5px] font-medium text-[#E8E8EC]">${esc(w.weaponClass)}</div>
                <div class="text-[10.5px] text-[#C7C7CF] leading-snug">${esc(w.summary)}</div>
                ${w.unverifiedCounterclaim ? `
                  <div class="px-2 py-1 border border-dashed border-[#9E7A38]/70 bg-[#1B1508]/60 font-mono text-[8.5px] text-[#E6C987]">
                    <strong>Unverified Counter-Claim (Not Confirmed):</strong> ${esc(w.unverifiedCounterclaim)}
                  </div>` : ''}
                <div class="flex items-center justify-between gap-2 font-mono text-[8px] pt-1 border-t border-[#1E1E24]">
                  <span class="text-[#6E6E7A] truncate">${esc(w.location)}</span>
                  ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" class="text-[#5D7F9E] underline shrink-0">${esc(w.sourceLabel)} ↗</a>` : ''}
                </div>
              </div>`;
          }).join('')}
        </div>
        <div class="font-mono text-[8.5px] text-[#6E6E7A] border-t border-[#1E1E24] pt-1">${esc(data.sourcingNote || '')}</div>
      </div>`;

    host.querySelectorAll('[data-wave-pill]').forEach(btn => {
      btn.addEventListener('click', () => {
        _activeWaveFilter = btn.dataset.wavePill || 'All Waves';
        if (window.__gtraxSetStrikeWaveFilter) {
          window.__gtraxSetStrikeWaveFilter(_activeWaveFilter === 'All Waves' ? 'ALL' : _activeWaveFilter, false);
        }
        render(data);
      });
    });
    host.querySelector('[data-wave-map-btn]')?.addEventListener('click', () => {
      if (window.__gtraxSwitchTab) window.__gtraxSwitchTab('overview');
      setTimeout(() => {
        if (window.__gtraxSetStrikeWaveFilter) {
          window.__gtraxSetStrikeWaveFilter(_activeWaveFilter === 'All Waves' ? 'ALL' : _activeWaveFilter, true);
        }
        if (window.__gtraxZoomToCoord) window.__gtraxZoomToCoord(50.45, 30.52, 'Kyiv / Ukraine Grid', 5);
      }, 150);
    });
  };
  if (_strikeWavesCache) { render(_strikeWavesCache); return; }
  fetch('./data/strike_waves.json?v=3.0b1', { cache: 'no-cache' })
    .then(r => r.ok ? r.json() : { waves: [] })
    .then(d => { _strikeWavesCache = d; render(d); })
    .catch(() => { host.innerHTML = ''; });
}

export function renderScenarios() {
  const el = document.getElementById('tab-scenarios');
  if (!el || !state.data) return;
  if (!_scManifestLoaded) {
    _scManifestLoaded = true;
    loadDossierManifest().then(() => { if (state.activeTab === 'scenarios') renderScenarios(); });
  }
  const rows = state.data.scenarios || [];
  const q = (state.v2ScSearch || '').trim().toLowerCase();
  const hz = state.v2ScHorizon || 'all';
  const sev = state.v2ScMinSev || 'all';
  const theater = state.v2ScTheater || 'all';
  const cTier = state.v2ScCTier || 'all';
  const eGrade = state.v2ScEGrade || 'all';
  const cTiers = [...new Set(rows.map(r => r.conflictTier).filter(Boolean))].sort();
  const eGrades = [...new Set(rows.map(r => r.evidenceGrade).filter(Boolean))].sort();
  const activeLens = (state.lens || state.activeLens || 'all').toLowerCase();

  const theaters = [...new Set(rows.map(r => _scTheaterBucket(r.region)))].sort();

  const critSevCount = rows.filter(r => Number(r.severity) >= 4).length;
  const avgProb = rows.length ? rows.reduce((a, b) => a + (Number(b.probability) || 0), 0) / rows.length : 0;
  const activeWatchCount = rows.filter(r => String(r.status || '').toLowerCase() === 'active watch').length;
  const hz030 = rows.filter(r => String(r.horizon || '').toUpperCase() === '0-30D').length;
  const hz16m = rows.filter(r => String(r.horizon || '').toUpperCase() === '1-6M').length;
  const hz624 = rows.filter(r => String(r.horizon || '').toUpperCase() === '6-24M').length;

  const filtered = rows
    .filter(r => {
      if (hz !== 'all' && String(r.horizon || '').toUpperCase() !== hz.toUpperCase()) return false;
      if (sev === 'crit' && Number(r.severity) < 5) return false;
      if (sev === 'crit_sev' && Number(r.severity) < 4) return false;
      if (sev === 'high' && String(r.severityLabel || '').toLowerCase() !== 'high') return false;
      if (sev === 'elev' && String(r.severityLabel || '').toLowerCase() !== 'elevated') return false;
      if (theater !== 'all' && _scTheaterBucket(r.region) !== theater) return false;
      if (cTier !== 'all' && (r.conflictTier || '') !== cTier) return false;
      if (eGrade !== 'all' && (r.evidenceGrade || '') !== eGrade) return false;
      if (!q) return true;
      return [
        r.id, r.title, r.region, r.linkedVectors, r.severityLabel,
        r.status, r.primaryLens, r.tickers, r.deescalation, r.baseline,
        r.escalation, r.newsTerms, r.hubRefs, r.horizon
      ].join(' ').toLowerCase().includes(q);
    })
    .map(r => ({ r, ls: _scLensScore(r, activeLens) }))
    .sort((a, b) => {
      if (a.ls.rank !== b.ls.rank) return a.ls.rank - b.ls.rank;
      if (Number(b.r.severity) !== Number(a.r.severity)) return Number(b.r.severity) - Number(a.r.severity);
      return (Number(b.r.probability) || 0) - (Number(a.r.probability) || 0);
    });

  const lensLabel = activeLens === 'all' ? 'ALL LENSES' : `LENS: ${activeLens.toUpperCase()}`;

  el.innerHTML = `
    <div id="dossier-risk-matrix-panel" class="mb-3"></div>
    <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
      <div class="bg-[#0D0D10] border border-[#1E1E24] p-2.5"><div class="text-[9px] font-mono uppercase text-[#8E8E98]">Total</div><div class="text-lg font-mono tabular-nums text-[#E8E8EC]">${rows.length}</div></div>
      <div class="bg-[#0D0D10] border border-[#1E1E24] p-2.5"><div class="text-[9px] font-mono uppercase text-[#8E8E98]">Critical / Severe</div><div class="text-lg font-mono tabular-nums text-[#9E3A41]">${critSevCount}</div></div>
      <div class="bg-[#0D0D10] border border-[#1E1E24] p-2.5"><div class="text-[9px] font-mono uppercase text-[#8E8E98]">Avg Prob.</div><div class="text-lg font-mono tabular-nums text-[#9E7A38]">${(avgProb * 100).toFixed(1)}%</div></div>
      <div class="bg-[#0D0D10] border border-[#1E1E24] p-2.5"><div class="text-[9px] font-mono uppercase text-[#8E8E98]">Active Watch</div><div class="text-lg font-mono tabular-nums text-[#5D7F9E]">${activeWatchCount}</div></div>
      <div class="bg-[#0D0D10] border border-[#1E1E24] p-2.5"><div class="text-[9px] font-mono uppercase text-[#8E8E98]">0-30D</div><div class="text-lg font-mono tabular-nums text-[#E8E8EC]">${hz030}</div></div>
      <div class="bg-[#0D0D10] border border-[#1E1E24] p-2.5"><div class="text-[9px] font-mono uppercase text-[#8E8E98]">1-6M</div><div class="text-lg font-mono tabular-nums text-[#E8E8EC]">${hz16m}</div></div>
      <div class="bg-[#0D0D10] border border-[#1E1E24] p-2.5"><div class="text-[9px] font-mono uppercase text-[#8E8E98]">6-24M</div><div class="text-lg font-mono tabular-nums text-[#E8E8EC]">${hz624}</div></div>
    </div>

    <div class="bg-[#0D0D10] border border-[#1E1E24] p-3 space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2 flex-wrap">
          <h2 class="text-xs font-semibold uppercase tracking-wider text-[#E8E8EC]">Strategic Scenario Workbench (SC-01–SC-${String((state.data?.scenarios||[]).length || 23).padStart(2,'0')})</h2>
          <span class="px-1.5 py-0.5 text-[9px] font-mono uppercase border border-[#2A2A34] bg-[#08080A] text-[#8E8E98]">${esc(lensLabel)}</span>
          <span class="text-[10px] font-mono text-[#5E5E68]">Showing ${filtered.length} / ${rows.length}</span>
        </div>
        <div class="text-[10px] font-mono text-[#5E5E68]">Unclassified OSINT estimates • Not deterministic forecasts</div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <input id="v2-sc-search" type="search" value="${esc(state.v2ScSearch || '')}" placeholder="Search SC-ID, title, tickers, TH-*, paths..." class="px-2.5 py-1.5 text-xs font-mono w-full sm:w-auto sm:flex-1 sm:min-w-[200px]" />
        <div class="flex items-center gap-1 flex-wrap" id="v2-sc-hz-pills">
          ${[['all', `All (${rows.length})`], ['0-30D', `0-30D (${hz030})`], ['1-6M', `1-6M (${hz16m})`], ['6-24M', `6-24M (${hz624})`]].map(([val, lbl]) => `
            <button type="button" class="sc-hz-pill ${hz === val ? 'active' : ''}" data-hz="${val}">${lbl}</button>
          `).join('')}
        </div>
        <select id="v2-sc-sev" class="px-2 py-1.5 text-xs font-mono">
          <option value="all" ${sev === 'all' ? 'selected' : ''}>All Severities</option>
          <option value="crit" ${sev === 'crit' ? 'selected' : ''}>Critical Only</option>
          <option value="crit_sev" ${sev === 'crit_sev' ? 'selected' : ''}>Critical / Severe</option>
          <option value="high" ${sev === 'high' ? 'selected' : ''}>High</option>
          <option value="elev" ${sev === 'elev' ? 'selected' : ''}>Elevated</option>
        </select>
        <select id="v2-sc-theater" class="px-2 py-1.5 text-xs font-mono">
          <option value="all" ${theater === 'all' ? 'selected' : ''}>All Theaters</option>
          ${theaters.map(t => `<option value="${esc(t)}" ${theater === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
        </select>
        <select id="v2-sc-ctier" class="px-2 py-1.5 text-xs font-mono">
          <option value="all" ${cTier === 'all' ? 'selected' : ''}>All Conflict Tiers</option>
          ${cTiers.map(t => `<option value="${esc(t)}" ${cTier === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
        </select>
        <select id="v2-sc-egrade" class="px-2 py-1.5 text-xs font-mono">
          <option value="all" ${eGrade === 'all' ? 'selected' : ''}>All Evidence Grades</option>
          ${eGrades.map(g => `<option value="${esc(g)}" ${eGrade === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}
        </select>
      </div>
    </div>

    <div class="sc-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
      ${filtered.length ? filtered.map(({ r, ls }) => {
        const probPct = `${Math.round((Number(r.probability) || 0) * 100)}%`;
        const lensCls = ls.match === 'primary' ? 'sc-lens-match' : ls.match === 'dim' ? 'sc-lens-dim' : '';
        const trendCls = r.trend === '↑' ? 'text-[#9E3A41]' : r.trend === '↓' ? 'text-[#3F8060]' : 'text-[#8E8E98]';
        const tickerSplit = String(r.tickers || '').split('|');
        const tickerPart = (tickerSplit[0] || '').trim();
        const bottleneckPart = (tickerSplit[1] || '').trim();
        const hasCoords = typeof r.lat === 'number' && typeof r.lon === 'number';
        const qPrimary = (r.newsTerms || r.title || '').split(',')[0].trim() || r.title || r.id;
        const qEnc = encodeURIComponent(qPrimary);
        const qTag = encodeURIComponent(qPrimary.replace(/[^a-zA-Z0-9]+/g, '').toLowerCase() || 'defense');
        const newsHref = safeUrl(`https://news.google.com/search?q=${qEnc}&hl=en-US&gl=US&ceid=US:en`);
        const xHref = safeUrl(r.xUrl) || safeUrl(`https://x.com/search?q=${qEnc}&f=live`);
        const bskyHref = safeUrl(r.bskyUrl) || safeUrl(`https://bsky.app/search?q=${qEnc}`);
        const igHref = safeUrl(`https://www.instagram.com/explore/tags/${qTag}/`);
        const tiktokHref = safeUrl(`https://www.tiktok.com/search?q=${qEnc}`);
        const redditHref = safeUrl(`https://www.reddit.com/search/?q=${qEnc}&sort=new`);
        const substackHref = safeUrl(`https://substack.com/search/${qEnc}`);
        const ytHref = safeUrl(`https://www.youtube.com/results?search_query=${qEnc}`);
        const hubTags = String(r.hubRefs || '').split(',').map(x => x.trim()).filter(Boolean);
        const isOpen = state.v2ScOpenSources === r.id;
        return `
          <article class="sc-card ${lensCls}" data-sc-id="${esc(r.id)}" data-lens="${esc(r.primaryLens || 'Cross-Lens')}">
            <div class="flex items-start justify-between gap-2 pb-2 border-b border-[#1E1E24]">
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap mb-1">
                  <span class="font-mono text-[11px] font-semibold text-[#5D7F9E]">${esc(r.id)}</span>
                  ${_scSevPill(r.severityLabel, r.severity)}
                  ${_scStatusPill(r.status)}
                  <span class="sc-badge sc-meta-tag">${esc(r.horizon || '—')}</span>
                  <span class="sc-badge sc-meta-tag">ADM ${esc(r.confidence || '—')}</span>
                  <span class="sc-badge sc-lens-tag">${esc(r.primaryLens || 'Cross-Lens')}</span>
                  ${r.conflictTier ? `<span class="sc-badge tx-ct">${esc(r.conflictTier)}</span>` : ''}
                  ${r.evidenceGrade ? `<span class="sc-badge tx-eg">${esc(r.evidenceGrade)}</span>` : ''}
                </div>
                <h3 class="text-[13px] font-semibold text-[#E8E8EC] leading-snug">${esc(r.title)}</h3>
                <div class="text-[10px] font-mono text-[#8E8E98] mt-0.5">${esc(r.region)}</div>
              </div>
            </div>

            <div class="sc-prob-strip">
              <div class="flex items-baseline gap-1.5">
                <span class="text-[9px] font-mono uppercase text-[#8E8E98]">GTRAX Prob</span>
                <span class="font-mono tabular-nums text-sm font-semibold text-[#E8E8EC]">${probPct}</span>
                <span class="font-mono text-xs ${trendCls}" title="Trend">${esc(r.trend || '→')}</span>
              </div>
              <div class="text-[10px] font-mono text-[#8E8E98] truncate">
                Odds Anchor: <span class="text-[#9E7A38]">${esc(r.marketOdds || 'No liquid market / Unverified')}</span>
              </div>
            </div>

            <div class="sc-branches">
              <div class="sc-branch-band sc-branch-deesc">
                <span class="sc-branch-lbl">De-escalation</span>
                <span class="sc-branch-txt">${esc(r.deescalation || '—')}</span>
              </div>
              <div class="sc-branch-band sc-branch-base">
                <span class="sc-branch-lbl">Baseline</span>
                <span class="sc-branch-txt">${esc(r.baseline || '—')}</span>
              </div>
              <div class="sc-branch-band sc-branch-esc">
                <span class="sc-branch-lbl">Escalation</span>
                <span class="sc-branch-txt">${esc(r.escalation || '—')}</span>
              </div>
            </div>

            <div class="space-y-1 pt-2 border-t border-[#1E1E24]">
              <div class="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-[10px] font-mono">
                <span class="text-[#8E8E98]">Tickers: <span class="text-[#E8E8EC]">${esc(tickerPart || '—')}</span></span>
                ${bottleneckPart ? `<span class="text-[#8E8E98]">Bottlenecks: <span class="text-[#9E7A38]">${esc(bottleneckPart)}</span></span>` : ''}
              </div>
              <div class="text-[10px] font-mono text-[#5E5E68]">
                Threats: <span class="text-[#8E8E98]">${esc(r.linkedVectors || '—')}</span>
                ${hasCoords ? ` • <span class="tabular-nums">${r.lat.toFixed(2)}, ${r.lon.toFixed(2)}</span>` : ''}
              </div>
            </div>

            <div class="sc-card-footer pt-2 border-t border-[#1E1E24]">
              <div class="flex flex-wrap items-center gap-2">
                ${getDossierFileSync(r) ? `<button type="button" class="sc-action-btn min-h-[40px] sm:min-h-[30px] px-3 py-1.5 font-semibold border-[#4aa3ff]/60 bg-[#0E1824] text-[#4aa3ff] hover:text-[#E8E8EC] sc-dossier-btn" data-sc-dossier="${esc(r.id)}" data-sc-dfile="${esc(getDossierFileSync(r))}">Open Dossier</button><button type="button" class="sc-action-btn min-h-[40px] sm:min-h-[30px] px-3 py-1.5 border-[#43d98a]/60 bg-[#0D1E16] text-[#43d98a] hover:text-[#E8E8EC] sc-focus-btn" data-sc-focus="${esc(r.id)}">Focus on Map</button>` : (hasCoords ? `<button type="button" class="sc-action-btn min-h-[40px] sm:min-h-[30px] px-3 py-1.5 sc-map-btn" data-sc-map="${esc(r.id)}">MAP →</button>` : '')}
                <button type="button" class="sc-action-btn min-h-[40px] sm:min-h-[30px] px-3 py-1.5 sc-sources-toggle ${isOpen ? 'active' : ''}" data-sc-src-toggle="${esc(r.id)}" aria-expanded="${isOpen ? 'true' : 'false'}" aria-controls="sc-src-panel-${esc(r.id)}">SOURCES ${isOpen ? '▴' : '▾'}</button>
              </div>
            </div>

            <div id="sc-src-panel-${esc(r.id)}" class="sc-sources-panel ${isOpen ? '' : 'hidden'}" role="region" aria-label="Sources for ${esc(r.id)}">
              <div class="sc-src-group">
                <div class="sc-src-label">News &amp; Wire</div>
                <div class="sc-src-links">
                  ${newsHref ? `<a href="${esc(newsHref)}" target="_blank" rel="noopener noreferrer" class="sc-src-link">Google News ↗</a>` : '<span class="text-[10px] font-mono text-[#5E5E68]">—</span>'}
                </div>
              </div>
              <div class="sc-src-group">
                <div class="sc-src-label">Social Media &amp; Open OSINT</div>
                <div class="sc-src-links">
                  ${xHref ? `<a href="${esc(xHref)}" target="_blank" rel="noopener noreferrer" class="sc-src-link">X ↗</a>` : ''}
                  ${bskyHref ? `<a href="${esc(bskyHref)}" target="_blank" rel="noopener noreferrer" class="sc-src-link">Bluesky ↗</a>` : ''}
                  ${igHref ? `<a href="${esc(igHref)}" target="_blank" rel="noopener noreferrer" class="sc-src-link">Instagram ↗</a>` : ''}
                  ${tiktokHref ? `<a href="${esc(tiktokHref)}" target="_blank" rel="noopener noreferrer" class="sc-src-link">TikTok ↗</a>` : ''}
                  ${redditHref ? `<a href="${esc(redditHref)}" target="_blank" rel="noopener noreferrer" class="sc-src-link">Reddit ↗</a>` : ''}
                  ${substackHref ? `<a href="${esc(substackHref)}" target="_blank" rel="noopener noreferrer" class="sc-src-link">Substack ↗</a>` : ''}
                  ${ytHref ? `<a href="${esc(ytHref)}" target="_blank" rel="noopener noreferrer" class="sc-src-link">YouTube ↗</a>` : ''}
                </div>
              </div>
              <div class="sc-src-group">
                <div class="sc-src-label">OSINT Hub / Telegram Refs</div>
                <div class="sc-src-links">
                  ${hubTags.length ? hubTags.map(tag => `<span class="sc-hub-tag">${esc(tag)}</span>`).join('') : '<span class="text-[10px] font-mono text-[#5E5E68]">None logged</span>'}
                </div>
              </div>
              <div class="sc-src-group">
                <div class="sc-src-label">Market Odds Anchor</div>
                <div class="text-[10px] font-mono text-[#9E7A38]">${esc(r.marketOdds || 'No liquid market / Unverified')}</div>
              </div>
            </div>
          </article>
        `;
      }).join('') : `<div class="bg-[#0D0D10] border border-[#1E1E24] p-6 text-center text-xs font-mono text-[#8E8E98]">No scenarios match the current filters.</div>`}
    </div>
    <div id="impact-points-inset-panel" class="mt-4 mb-3"></div>
    <div id="strike-waves-panel" class="mb-3"></div>
    <div id="dossier-timelines-panel" class="mb-3"></div>
  `;

  hydrateImpactInsets('impact-points-inset-panel');
  hydrateStrikeWaves('strike-waves-panel');
  hydrateDossierTimelines('dossier-timelines-panel');
  renderRiskMatrixPanel('dossier-risk-matrix-panel');
  document.getElementById('v2-sc-search')?.addEventListener('input', e => { state.v2ScSearch = e.target.value; renderScenarios(); });
  document.getElementById('v2-sc-sev')?.addEventListener('change', e => { state.v2ScMinSev = e.target.value; renderScenarios(); });
  document.getElementById('v2-sc-theater')?.addEventListener('change', e => { state.v2ScTheater = e.target.value; renderScenarios(); });
  document.getElementById('v2-sc-ctier')?.addEventListener('change', e => { state.v2ScCTier = e.target.value; renderScenarios(); });
  document.getElementById('v2-sc-egrade')?.addEventListener('change', e => { state.v2ScEGrade = e.target.value; renderScenarios(); });
  el.querySelectorAll('.sc-hz-pill').forEach(btn => btn.addEventListener('click', () => {
    state.v2ScHorizon = btn.dataset.hz || 'all';
    renderScenarios();
  }));
  el.querySelectorAll('.sc-dossier-btn').forEach(btn => btn.addEventListener('click', () => {
    openScenarioDossier(btn.dataset.scDossier, 'defenseTerrain', btn.dataset.scDfile || '');
  }));
  el.querySelectorAll('.sc-focus-btn').forEach(btn => btn.addEventListener('click', () => {
    if (window.__gtraxFocusScenarioMap) window.__gtraxFocusScenarioMap(btn.dataset.scFocus);
  }));
  el.querySelectorAll('.sc-map-btn').forEach(btn => btn.addEventListener('click', () => {
    if (window.__gtraxFocusScenarioOnMap) window.__gtraxFocusScenarioOnMap(btn.dataset.scMap);
  }));
  el.querySelectorAll('.sc-sources-toggle').forEach(btn => btn.addEventListener('click', () => {
    const id = btn.dataset.scSrcToggle;
    state.v2ScOpenSources = state.v2ScOpenSources === id ? null : id;
    renderScenarios();
  }));
  if (!window.__gtraxScEscBound) {
    window.__gtraxScEscBound = true;
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && state.v2ScOpenSources) {
        state.v2ScOpenSources = null;
        if (state.activeTab === 'scenarios') renderScenarios();
      }
    });
  }
}

// 5. NEW TAB: SUPPLY CHAIN BOTTLENECKS (SC-M01..SC-M20)
export function renderSupplyChain() {
  const el = document.getElementById('tab-supply');
  if (!el || !state.data) return;
  const rows = state.data.supplyChain || [];
  const q = (state.v2SupSearch || '').toLowerCase();
  const cat = state.v2SupCat || 'all';
  const cats = [...new Set(rows.map(r => r.category).filter(Boolean))];
  const filtered = rows.filter(r => {
    if (cat !== 'all' && r.category !== cat) return false;
    if (!q) return true;
    return [r.id, r.component, r.countries, r.suppliers, r.programs, r.tickers, r.restrictions].join(' ').toLowerCase().includes(q);
  });

  el.innerHTML = `
    <div id="exposure-graph-panel" class="mb-3"></div>
    <div id="innovation-portfolio-panel" class="mb-3"></div>
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-2">
      <div class="bg-[#0D0D10] border border-[#1E1E24] p-3"><div class="text-[10px] font-mono uppercase text-[#8E8E98]">Tracked Materials</div><div class="text-lg font-mono tabular-nums text-[#E8E8EC]">${rows.length}</div></div>
      <div class="bg-[#0D0D10] border border-[#1E1E24] p-3"><div class="text-[10px] font-mono uppercase text-[#8E8E98]">Critical Vuln (4–5)</div><div class="text-lg font-mono tabular-nums text-[#9E3A41]">${rows.filter(r => Number(r.vulnerability) >= 4).length}</div></div>
      <div class="bg-[#0D0D10] border border-[#1E1E24] p-3"><div class="text-[10px] font-mono uppercase text-[#8E8E98]">Export-Restricted</div><div class="text-lg font-mono tabular-nums text-[#9E7A38]">${rows.filter(r => r.restrictions).length}</div></div>
      <div class="bg-[#0D0D10] border border-[#1E1E24] p-3"><div class="text-[10px] font-mono uppercase text-[#8E8E98]">Industrial Categories</div><div class="text-lg font-mono tabular-nums text-[#5D7F9E]">${cats.length}</div></div>
    </div>
    <div class="bg-[#0D0D10] border border-[#1E1E24] p-3 space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-xs font-semibold uppercase tracking-wider text-[#E8E8EC]">Defense Industrial Supply Chain Bottlenecks (${esc(rows[0]?.id || 'SC-M01')}–${esc(rows[rows.length - 1]?.id || 'SC-M' + String(rows.length).padStart(2, '0'))})</h2>
        <div class="flex items-center gap-2">
          <input id="v2-sup-search" type="search" value="${esc(state.v2SupSearch || '')}" placeholder="Search mineral, ticker, program..." class="px-2 py-1 text-xs font-mono w-56" />
          <select id="v2-sup-cat" class="px-2 py-1 text-xs font-mono">
            <option value="all">All Categories</option>
            ${cats.map(c => `<option value="${esc(c)}" ${cat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="gt-table-scroll overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-[#1E1E24] text-[10px] font-mono uppercase text-[#8E8E98]">
              <th class="py-1.5 pr-2">ID</th>
              <th class="py-1.5 pr-2">Component / Material</th>
              <th class="py-1.5 pr-2">Category</th>
              <th class="py-1.5 pr-2">Primary Countries</th>
              <th class="py-1.5 pr-2">Concentration</th>
              <th class="py-1.5 pr-2">Subst.</th>
              <th class="py-1.5 pr-2">Tickers</th>
              <th class="py-1.5 text-center">Vuln</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.map((r, i) => `
              <tr class="border-b border-[#1E1E24] hover:bg-[#121216] cursor-pointer v2-sup-row" data-idx="${i}">
                <td class="py-1.5 pr-2 font-mono text-[#5D7F9E] whitespace-nowrap">${esc(r.id)}</td>
                <td class="py-1.5 pr-2 text-[#E8E8EC] font-medium">${esc(r.component)}</td>
                <td class="py-1.5 pr-2 font-mono text-[10px] text-[#8E8E98] whitespace-nowrap">${esc(r.category)}</td>
                <td class="py-1.5 pr-2 text-[#8E8E98] max-w-[200px] truncate">${esc(r.countries)}</td>
                <td class="py-1.5 pr-2 text-[#8E8E98] max-w-[180px] truncate">${esc(r.concentration)}</td>
                <td class="py-1.5 pr-2 font-mono text-[10px] text-[#9E7A38] whitespace-nowrap">${esc(r.substitutionDifficulty)}</td>
                <td class="py-1.5 pr-2 font-mono text-[10px] text-[#8E8E98] whitespace-nowrap">${esc(r.tickers)}</td>
                <td class="py-1.5 text-center">${sevBadge(r.vulnerability)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
  renderExposureGraphPanel('exposure-graph-panel');
  renderInnovationPanel('innovation-portfolio-panel');
  document.getElementById('v2-sup-search')?.addEventListener('input', e => { state.v2SupSearch = e.target.value; renderSupplyChain(); });
  document.getElementById('v2-sup-cat')?.addEventListener('change', e => { state.v2SupCat = e.target.value; renderSupplyChain(); });
  el.querySelectorAll('.v2-sup-row').forEach(tr => tr.addEventListener('click', () => {
    const r = filtered[Number(tr.dataset.idx)];
    if (!r) return;
    showDetail(`${r.id} // ${r.component}`, `${r.category} • Link: ${r.linkType}`, sevBadge(r.vulnerability), [
      { label: 'Primary Producing Countries', value: r.countries },
      { label: 'Major Suppliers', value: r.suppliers },
      { label: 'Concentration / HHI Note', value: r.concentration },
      { label: 'Alternative Suppliers & Substitution', value: `${r.alternatives} (Difficulty: ${r.substitutionDifficulty})` },
      { label: 'Export Restrictions / Bans', value: r.restrictions },
      { label: 'Affected Defense Programs', value: r.programs },
      { label: 'Associated Companies / Tickers', value: r.tickers },
    ]);
  }));
}

// 6. NEW TAB: FORECAST AUDIT & BRIER SCORE (FA-01..FA-14)
export function renderForecasts() {
  const el = document.getElementById('tab-forecasts');
  if (!el || !state.data) return;
  const rows = state.data.forecasts || [];
  const resolved = rows.filter(r => !/pending/i.test(r.outcome || '') && r.brierScore !== null);
  const meanBrier = resolved.length ? (resolved.reduce((a, b) => a + Number(b.brierScore), 0) / resolved.length).toFixed(4) : 'N/A — Pending';
  const hasProbHist = rows.some(r => String(r.probabilityHistory || '').trim().length > 0);
  const firstFaId = rows[0]?.id || 'FA-01';
  const lastFaId = rows[rows.length - 1]?.id || `FA-${String(rows.length).padStart(2, '0')}`;

  const statusCounts = rows.reduce((acc, r) => {
    const o = String(r.outcome || 'Pending').toLowerCase();
    if (/confirm|true|hit|met|occurred|yes/.test(o)) acc.confirmed += 1;
    else if (/revis|partial|amend/.test(o)) acc.revised += 1;
    else if (/expir|false|miss|no\b/.test(o)) acc.expired += 1;
    else acc.pending += 1;
    return acc;
  }, { pending: 0, confirmed: 0, revised: 0, expired: 0 });
  const totalResolvedAll = statusCounts.confirmed + statusCounts.revised + statusCounts.expired;
  const resolutionRatePct = rows.length ? ((totalResolvedAll / rows.length) * 100).toFixed(1) : '0.0';
  const icod = state.data?.meta?.snapshotTimestamp || '';

  el.innerHTML = `
    <div class="bg-[#0D0D10] border border-[#2A2A32] p-3 space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <h2 class="text-xs font-semibold uppercase tracking-wider text-[#E8E8EC]">Accuracy &amp; Resolution Scoreboard</h2>
          <span class="px-1.5 py-0.5 border border-[#2F7D57]/60 bg-[#0D1E16] text-[#54A47D] font-mono text-[8.5px] uppercase">Truthful Ledger · Zero Fabricated Scores</span>
        </div>
        ${freshnessBadgeHtml(icod)}
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-5 gap-2 font-mono text-[10px]">
        <div class="bg-[#08080A] border border-[#1E1E24] px-2.5 py-1.5"><div class="text-[8.5px] uppercase text-[#8E8E98]">Pending</div><div class="text-base font-semibold text-[#E6C987] tabular-nums">${statusCounts.pending}</div></div>
        <div class="bg-[#08080A] border border-[#1E1E24] px-2.5 py-1.5"><div class="text-[8.5px] uppercase text-[#8E8E98]">Confirmed</div><div class="text-base font-semibold text-[#54A47D] tabular-nums">${statusCounts.confirmed}</div></div>
        <div class="bg-[#08080A] border border-[#1E1E24] px-2.5 py-1.5"><div class="text-[8.5px] uppercase text-[#8E8E98]">Revised</div><div class="text-base font-semibold text-[#8BB4D9] tabular-nums">${statusCounts.revised}</div></div>
        <div class="bg-[#08080A] border border-[#1E1E24] px-2.5 py-1.5"><div class="text-[8.5px] uppercase text-[#8E8E98]">Expired / Missed</div><div class="text-base font-semibold text-[#E37A80] tabular-nums">${statusCounts.expired}</div></div>
        <div class="bg-[#08080A] border border-[#1E1E24] px-2.5 py-1.5 col-span-2 sm:col-span-1"><div class="text-[8.5px] uppercase text-[#8E8E98]">Resolution Rate</div><div class="text-base font-semibold text-[#00d4ff] tabular-nums">${totalResolvedAll}/${rows.length} (${resolutionRatePct}%)</div></div>
      </div>
      <div class="w-full h-1.5 bg-[#16181F] flex overflow-hidden">
        ${statusCounts.confirmed ? `<div class="bg-[#54A47D] h-full" style="width:${(statusCounts.confirmed / rows.length) * 100}%"></div>` : ''}
        ${statusCounts.revised ? `<div class="bg-[#5D7F9E] h-full" style="width:${(statusCounts.revised / rows.length) * 100}%"></div>` : ''}
        ${statusCounts.expired ? `<div class="bg-[#9E3A41] h-full" style="width:${(statusCounts.expired / rows.length) * 100}%"></div>` : ''}
        ${statusCounts.pending ? `<div class="bg-[#9E7A38]/70 h-full" style="width:${(statusCounts.pending / rows.length) * 100}%"></div>` : ''}
      </div>
    </div>
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-2">
      <div class="bg-[#0D0D10] border border-[#1E1E24] p-3"><div class="text-[10px] font-mono uppercase text-[#8E8E98]">Total Forecasts</div><div class="text-lg font-mono tabular-nums text-[#E8E8EC]">${rows.length}</div></div>
      <div class="bg-[#0D0D10] border border-[#1E1E24] p-3"><div class="text-[10px] font-mono uppercase text-[#8E8E98]">Open / Pending</div><div class="text-lg font-mono tabular-nums text-[#9E7A38]">${rows.length - resolved.length}</div></div>
      <div class="bg-[#0D0D10] border border-[#1E1E24] p-3"><div class="text-[10px] font-mono uppercase text-[#8E8E98]">Resolved</div><div class="text-lg font-mono tabular-nums text-[#2F7D57]">${resolved.length}</div></div>
      <div class="bg-[#0D0D10] border border-[#1E1E24] p-3"><div class="text-[10px] font-mono uppercase text-[#8E8E98]">Mean Brier Score</div><div class="text-lg font-mono tabular-nums text-[#5D7F9E]">${meanBrier}</div></div>
    </div>
    ${rows.length < 30 ? `
      <div class="border border-[#9E7A38]/60 bg-[#221B10] px-3 py-2 text-[10px] font-mono text-[#E6C987] flex flex-wrap items-center justify-between gap-2">
        <span><strong class="text-[#C2994A]">SMALL-SAMPLE WARNING (n=${rows.length}):</strong> Calibration &amp; Brier skill metrics (${meanBrier}) are statistically noisy below n=30 resolved forecasts. Treat probabilities as structured priors only.</span>
        <span class="text-[#C2994A]">ARC-046+ GOVERNANCE</span>
      </div>
    ` : ''}
    <div class="bg-[#0D0D10] border border-[#1E1E24] p-3 space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-xs font-semibold uppercase tracking-wider text-[#E8E8EC]">Forecast Audit &amp; Validation Ledger (${esc(firstFaId)}–${esc(lastFaId)})</h2>
        <span class="text-[10px] font-mono text-[#5E5E68]">Brier Scale: 0.00 = perfect • 0.25 = coin flip at 50% • lower is better</span>
      </div>
      <div class="gt-table-scroll overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-[#1E1E24] text-[10px] font-mono uppercase text-[#8E8E98]">
              <th class="py-1.5 pr-2">ID</th>
              <th class="py-1.5 pr-2">Linked</th>
              <th class="py-1.5 pr-2">Falsifiable Statement</th>
              <th class="py-1.5 pr-2 text-right">Prob</th>
              ${hasProbHist ? '<th class="py-1.5 pr-2">Probability History</th>' : ''}
              <th class="py-1.5 pr-2">Deadline DTG</th>
              <th class="py-1.5 pr-2">Outcome</th>
              <th class="py-1.5 pr-2 text-right">Brier</th>
              <th class="py-1.5">Src</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((r, i) => `
              <tr class="border-b border-[#1E1E24] hover:bg-[#121216] cursor-pointer v2-fa-row" data-idx="${i}">
                <td class="py-1.5 pr-2 font-mono text-[#5D7F9E] whitespace-nowrap">${esc(r.id)}</td>
                <td class="py-1.5 pr-2 font-mono text-[10px] text-[#9E7A38] whitespace-nowrap">${esc(r.linked)}</td>
                <td class="py-1.5 pr-2 text-[#E8E8EC]">${esc(r.prediction)}</td>
                <td class="py-1.5 pr-2 font-mono tabular-nums text-right text-[#E8E8EC]">${pct(r.probability, 0)}</td>
                ${hasProbHist ? `<td class="py-1.5 pr-2 font-mono text-[10px] text-[#A9B4DF] whitespace-nowrap">${esc(r.probabilityHistory || '—')}</td>` : ''}
                <td class="py-1.5 pr-2 font-mono text-[10px] text-[#8E8E98] whitespace-nowrap">${esc(r.deadlineDtg)}</td>
                <td class="py-1.5 pr-2 font-mono text-[10px] text-[#9E7A38] whitespace-nowrap">${esc(r.outcome)}</td>
                <td class="py-1.5 pr-2 font-mono tabular-nums text-right text-[#5E5E68]">${r.brierScore != null ? Number(r.brierScore).toFixed(4) : '—'}</td>
                <td class="py-1.5">${safeLink(r.url)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
  el.querySelectorAll('.v2-fa-row').forEach(tr => tr.addEventListener('click', () => {
    const r = rows[Number(tr.dataset.idx)];
    if (!r) return;
    showDetail(`${r.id} // ${r.linked}`, `Predicted ${r.predictionDtg} • Due ${r.deadlineDtg}`, `<span class="font-mono text-[10px] text-[#9E7A38]">${esc(r.outcome)}</span>`, [
      { label: 'Original Prediction', value: r.prediction },
      { label: 'Probability', value: pct(r.probability) },
      { label: 'Resolution Criteria', value: r.criteria },
      { label: 'Brier Score / Error (o - p)', value: `${r.brierScore ?? 'Pending'} / ${r.error ?? 'Pending'}` },
      { label: 'Post-Mortem', value: r.postMortem || 'Pending resolution' },
      { label: 'Verification Source', value: safeLink(r.url, r.url), isHtml: true },
    ]);
  }));
}

// 7. GLOBAL DEFENSE BUDGETS & PROCUREMENT (SANITIZED, DENSE COCKPIT LAYOUT)
let budgetChartInstance = null;

function splitDefenseBudgetsAndMacro(rawRows, explicitMacro) {
  const budgets = [];
  const seenBudget = new Set();
  const swallowedMacro = [];
  const seenMacro = new Set();
  let vintageNote = state.data?.meta?.factbookMacroNote || '';

  const isNoteRow = (c) => {
    const s = String(c || '').trim();
    return !s || s.length > 65 || /^(?:Source\s*&|Source:|Note:|Total|SECTION|Methodology)/i.test(s);
  };
  const isMacroRow = (r) => {
    const reg = String(r.region || '').trim();
    const bud = String(r.budget || '').trim();
    return (/^[A-Z]{2}$/.test(reg) && /\b(?:trillion|billion|million)\b/i.test(bud))
      || (r.expenditureB === undefined && !r.fiscalYear && /\b(?:trillion|billion)\b/i.test(bud));
  };

  (rawRows || []).forEach(r => {
    if (!r || typeof r !== 'object') return;
    const c = String(r.country || '').trim();
    if (isNoteRow(c)) {
      if (/^Source\s*&|^Source:/i.test(c) && !vintageNote) vintageNote = c;
      return;
    }
    const key = c.toLowerCase();
    if (isMacroRow(r)) {
      if (!seenMacro.has(key)) {
        seenMacro.add(key);
        swallowedMacro.push({
          country: c,
          fips: String(r.region || '').trim(),
          gdpPpp: String(r.budget || '').trim(),
          realGrowth: String(r.gdpPct || '').trim(),
          inflation: String(r.yoy || '').trim(),
          debtPctGdp: String(r.priority || '').trim(),
          currentAccount: String(r.notes || '').trim(),
        });
      }
      return;
    }
    if (!seenBudget.has(key)) {
      seenBudget.add(key);
      budgets.push(r);
    }
  });

  const macroList = Array.isArray(explicitMacro) && explicitMacro.length ? explicitMacro : swallowedMacro;
  return { budgets, macroList, vintageNote };
}

function makeHatchPattern(ctx, bg = 'rgba(230,201,135,0.22)', stripe = '#E6C987') {
  const c = document.createElement('canvas');
  c.width = 8;
  c.height = 8;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, 8, 8);
  g.strokeStyle = stripe;
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(0, 8);
  g.lineTo(8, 0);
  g.moveTo(-2, 2);
  g.lineTo(2, -2);
  g.moveTo(6, 10);
  g.lineTo(10, 6);
  g.stroke();
  return ctx.createPattern(c, 'repeat');
}

export function renderBudgets(targetEl) {
  const el = targetEl || document.getElementById('tab-budgets');
  if (!el || !state.data) return;
  const { budgets: allRows, macroList, vintageNote } = splitDefenseBudgetsAndMacro(
    state.data.defenseBudgets || [],
    state.data.macroBaselines
  );

  const q = (state.v2BgSearch || '').trim().toLowerCase();
  const filterMode = state.v2BgFilter || 'all'; // 'all' | 'top15' | 'adversaries' | 'allies' | 'verified' | 'opaque'
  const scaleMode = state.v2BgScale || 'log'; // 'log' | 'linear'
  const sortKey = state.v2BgSort || 'exp'; // 'exp' | 'gdp' | 'country'
  const sortDir = state.v2BgDir || 'desc';
  const macroQ = (state.v2MacroSearch || '').trim().toLowerCase();

  const isEst = (r) => Boolean(r.isEstimate || /est|opaque/i.test(String(r.evidenceTier || r.basis || '')));
  const isAdv = (r) => /adversary/i.test(String(r.alignment || '')) || /china|russia|iran|north korea|dprk/i.test(String(r.country || ''));
  const isAlly = (r) => /allied/i.test(String(r.alignment || ''));

  const totalVerified = allRows.filter(r => !isEst(r)).reduce((a, b) => a + (Number(b.expenditureB) || 0), 0);
  const totalEst = allRows.filter(r => isEst(r)).reduce((a, b) => a + (Number(b.expenditureB) || 0), 0);
  const verifiedCount = allRows.filter(r => !isEst(r)).length;
  const estCount = allRows.filter(r => isEst(r)).length;
  const advCount = allRows.filter(isAdv).length;
  const allyCount = allRows.filter(isAlly).length;
  const maxExp = Math.max(...allRows.map(r => Number(r.expenditureB) || 0), 1);

  const top15Set = new Set(allRows.slice().sort((a, b) => (Number(b.expenditureB) || 0) - (Number(a.expenditureB) || 0)).slice(0, 15).map(r => r.country));
  const filtered = allRows
    .filter(r => {
      if (filterMode === 'top15' && !top15Set.has(r.country)) return false;
      if (filterMode === 'verified' && isEst(r)) return false;
      if (filterMode === 'opaque' && !isEst(r)) return false;
      if (filterMode === 'adversaries' && !isAdv(r)) return false;
      if (filterMode === 'allies' && !isAlly(r)) return false;
      if (!q) return true;
      return [r.country, r.fiscalYear, r.basis, r.mix, r.programs, r.procShare, r.status, r.note, r.alignment, r.sourceLabel].join(' ').toLowerCase().includes(q);
    })
    .slice()
    .sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1;
      if (sortKey === 'country') return mul * String(a.country || '').localeCompare(String(b.country || ''));
      if (sortKey === 'gdp') {
        const av = a.pctGdp != null ? Number(a.pctGdp) : -1;
        const bv = b.pctGdp != null ? Number(b.pctGdp) : -1;
        return mul * (av - bv);
      }
      const av = a.expenditureB != null ? Number(a.expenditureB) : -1;
      const bv = b.expenditureB != null ? Number(b.expenditureB) : -1;
      return mul * (av - bv);
    });

  const filteredMacro = macroList.filter(m => {
    if (!macroQ) return true;
    return [m.country, m.fips, m.gdpPpp, m.debtPctGdp, m.inflation].join(' ').toLowerCase().includes(macroQ);
  });

  const sortArrowLbl = (k) => sortKey === k ? (sortDir === 'asc' ? ' ▲' : ' ▼') : '';
  const pctTone = (v) => {
    if (v == null || Number.isNaN(Number(v))) return 'text-[#5E5E68]';
    const p = Number(v) <= 1.5 ? Number(v) * 100 : Number(v);
    if (p >= 5) return 'text-[#E37A80] font-semibold';
    if (p >= 3) return 'text-[#E6C987] font-semibold';
    if (p >= 2) return 'text-[#54A47D]';
    return 'text-[#C7C7CF]';
  };
  const evidenceBadge = (r) => {
    if (isEst(r)) return `<span class="inline-block px-1.5 py-0.5 border border-[#9E7A38]/70 bg-[#1B1508] text-[#E6C987] font-mono text-[8.5px] uppercase whitespace-nowrap">${esc(String(r.evidenceTier || 'Est. / Opaque'))}</span>`;
    return `<span class="inline-block px-1.5 py-0.5 border border-[#2F7D57]/60 bg-[#0D1E16] text-[#54A47D] font-mono text-[8.5px] uppercase whitespace-nowrap">Documented</span>`;
  };
  const barWidthPct = (exp) => {
    const v = Number(exp);
    if (!Number.isFinite(v) || v <= 0) return 0;
    return Math.max(6, Math.min(100, Math.round((Math.log10(v + 1) / Math.log10(maxExp + 1)) * 100)));
  };
  const icod = state.data?.meta?.snapshotTimestamp || '';

  el.innerHTML = `
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-2">
      <div class="bg-[#0D0D10] border border-[#1E1E24] px-3 py-2"><div class="text-[9.5px] font-mono uppercase text-[#8E8E98]">Tracked Countries / Blocs</div><div class="text-base font-mono tabular-nums text-[#E8E8EC]">${allRows.length} <span class="text-[10px] text-[#6E6E7A]">(${allyCount} Ally · ${advCount} Adv)</span></div></div>
      <div class="bg-[#0D0D10] border border-[#1E1E24] px-3 py-2"><div class="text-[9.5px] font-mono uppercase text-[#8E8E98]">Verified Official Total</div><div class="text-base font-mono tabular-nums text-[#54A47D]">$${totalVerified.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}B</div></div>
      <div class="bg-[#0D0D10] border border-[#1E1E24] px-3 py-2"><div class="text-[9.5px] font-mono uppercase text-[#8E8E98]">Est. / Opaque Midpoint</div><div class="text-base font-mono tabular-nums text-[#E6C987]">$${totalEst.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}B <span class="text-[10px]">(${estCount})</span></div></div>
      <div class="bg-[#0D0D10] border border-[#1E1E24] px-3 py-2"><div class="text-[9.5px] font-mono uppercase text-[#8E8E98]">Combined Tracked Total</div><div class="text-base font-mono tabular-nums text-[#8BB4D9]">$${(totalVerified + totalEst).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}B</div></div>
    </div>

    <div class="bg-[#0D0D10] border border-[#1E1E24] p-2.5 space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="space-y-0.5">
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="text-[11px] font-semibold uppercase tracking-wider text-[#E8E8EC]">Global Defense Expenditure ($B USD · ${scaleMode === 'log' ? 'Log Scale' : 'Linear Scale'})</h2>
            <span class="font-mono text-[9px] text-[#8BB4D9]">■ Verified Official (${verifiedCount})</span>
            <span class="font-mono text-[9px] text-[#E6C987]">▤ Est. / Opaque Range (${estCount})</span>
          </div>
          <div class="font-mono text-[9px] text-[#6E6E7A]">Allies &amp; adversaries side-by-side · SIPRI Apr 2026, NATO 2026, IISS &amp; 2026 DoW China Military Power Report · Hover any bar for range &amp; source</div>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          ${freshnessBadgeHtml(icod)}
          <div class="inline-flex border border-[#2A2A32] font-mono text-[9px]">
            <button type="button" data-bg-scale="log" class="px-2 py-0.5 uppercase cursor-pointer ${scaleMode === 'log' ? 'bg-[#071A21] text-[#00d4ff]' : 'bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}">Log</button>
            <button type="button" data-bg-scale="linear" class="px-2 py-0.5 uppercase cursor-pointer border-l border-[#2A2A32] ${scaleMode === 'linear' ? 'bg-[#071A21] text-[#00d4ff]' : 'bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}">Linear</button>
          </div>
        </div>
      </div>
      <div class="h-56"><canvas id="chart-v2-budgets"></canvas></div>
      <div class="pt-1 border-t border-[#1E1E24] font-mono text-[9px] text-[#6E6E7A]">Non-plotted low-transparency states (no comparable SIPRI current-USD series — never fabricated): <span class="text-[#9E7A38]">North Korea · Cuba · Belarus · Venezuela · Syria</span></div>
    </div>

    <div class="bg-[#0D0D10] border border-[#1E1E24] p-2.5 space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <h3 class="text-xs font-semibold uppercase tracking-wider text-[#E8E8EC]">Global Defense Budgets &amp; Procurement (${filtered.length}/${allRows.length})</h3>
          <div class="inline-flex flex-wrap items-center gap-1 font-mono text-[9.5px]">
            ${[
              ['all', `All (${allRows.length})`],
              ['top15', 'Top 15'],
              ['adversaries', `Adversaries (${advCount})`],
              ['allies', `Allies (${allyCount})`],
              ['verified', `Verified (${verifiedCount})`],
              ['opaque', `Est. / Opaque (${estCount})`],
            ].map(([k, lbl]) => `
              <button type="button" data-bg-filter="${k}" class="px-2 py-0.5 border uppercase cursor-pointer ${filterMode === k ? 'border-[#5D7F9E] bg-[#121A24] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}">${lbl}</button>
            `).join('')}
          </div>
        </div>
        <input id="v2-bg-search" type="search" value="${esc(state.v2BgSearch || '')}" placeholder="Filter country, program, mix..." class="px-2 py-1 text-xs font-mono w-full sm:w-60" />
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs border-collapse">
          <thead>
            <tr class="border-b border-[#2A2A32] text-[10px] font-mono uppercase text-[#8E8E98]">
              <th class="py-1.5 pr-2 sortable w-[140px]" data-bg-sort="country">Country / Bloc${sortArrowLbl('country')}</th>
              <th class="py-1.5 pr-2 w-[150px]">FY / Source</th>
              <th class="py-1.5 pr-3 text-right sortable w-[165px]" data-bg-sort="exp">Exp ($B USD)${sortArrowLbl('exp')}</th>
              <th class="py-1.5 pr-2 text-right sortable w-[68px]" data-bg-sort="gdp">% GDP${sortArrowLbl('gdp')}</th>
              <th class="py-1.5 pr-2 text-right w-[62px]">YoY</th>
              <th class="py-1.5 pr-2">Key Modernization Programs</th>
              <th class="py-1.5 pr-2 w-[92px]">Evidence</th>
              <th class="py-1.5 w-[36px] text-right">Src</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.map(r => {
              const est = isEst(r);
              const hasExp = r.expenditureB != null && !Number.isNaN(Number(r.expenditureB));
              const bw = barWidthPct(r.expenditureB);
              const yoyVal = r.yoyRealGrowth != null && !Number.isNaN(Number(r.yoyRealGrowth)) ? Number(r.yoyRealGrowth) : null;
              const yoyStr = yoyVal == null ? '—' : `${yoyVal >= 0 ? '+' : ''}${(Math.abs(yoyVal) <= 1.5 ? yoyVal * 100 : yoyVal).toFixed(1)}%`;
              const yoyCls = yoyVal == null ? 'text-[#5E5E68]' : yoyVal >= 0 ? 'text-[#54A47D]' : 'text-[#E37A80]';
              const rangeNote = (r.estimateLowB != null && r.estimateHighB != null) ? `Range $${r.estimateLowB}B–$${r.estimateHighB}B` : '';
              return `
                <tr class="border-b border-[#1E1E24] hover:bg-[#121216] cursor-pointer v2-bg-row" data-country="${esc(r.country)}">
                  <td class="py-1.5 pr-2 text-[#E8E8EC] font-medium max-w-[148px] truncate" title="${esc(r.country)}">${esc(r.country)}${isAdv(r) ? ' <span class="text-[8px] font-mono text-[#E37A80] uppercase">ADV</span>' : ''}</td>
                  <td class="py-1.5 pr-2 font-mono text-[10px] text-[#8E8E98] max-w-[160px] truncate" title="${esc(`${r.fiscalYear || ''} · ${r.sourceLabel || r.basis || ''}`)}">${esc(r.sourceLabel || r.basis || r.fiscalYear || '—')}</td>
                  <td class="py-1.5 pr-3 font-mono tabular-nums text-right whitespace-nowrap" title="${esc(rangeNote)}">
                    ${hasExp
                      ? `<div class="inline-flex items-center justify-end gap-2 w-full">
                           <div class="hidden md:block w-14 h-1.5 bg-[#16181F] overflow-hidden shrink-0"><div class="h-full ${est ? 'bg-[#E6C987]' : 'bg-[#5D7F9E]'}" style="width:${bw}%;${est ? 'background-image:repeating-linear-gradient(45deg,#E6C987,#E6C987 2px,#1B1508 2px,#1B1508 4px);' : ''}"></div></div>
                           <span class="${est ? 'text-[#E6C987]' : 'text-[#E8E8EC]'} font-medium">${moneyB(r.expenditureB)}${est ? '*' : ''}</span>
                         </div>`
                      : `<span class="text-[10px] text-[#9E7A38]">Est. Only</span>`}
                  </td>
                  <td class="py-1.5 pr-2 font-mono tabular-nums text-right whitespace-nowrap ${pctTone(r.pctGdp)}">${pct(r.pctGdp, 2)}</td>
                  <td class="py-1.5 pr-2 font-mono tabular-nums text-right whitespace-nowrap ${yoyCls}">${esc(yoyStr)}</td>
                  <td class="py-1.5 pr-2 text-[#C7C7CF] max-w-[260px] truncate" title="${esc(r.programs || r.procShare || '')}">${esc(r.programs || r.procShare || '—')}</td>
                  <td class="py-1.5 pr-2">${evidenceBadge(r)}</td>
                  <td class="py-1.5 text-right">${safeLink(r.url, '↗')}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>

    ${macroList.length ? `
      <div class="bg-[#0D0D10] border border-[#1E1E24] p-2.5 space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="text-xs font-semibold uppercase tracking-wider text-[#E8E8EC]">GTRAX Country Profile Baseline — Macro &amp; Sovereign Indicators (${filteredMacro.length}/${macroList.length} States)</h3>
            <div class="font-mono text-[9.5px] text-[#6E6E7A]">Maintained public-domain baseline (CC0-1.0 Jan 2026 archive + SIPRI/NATO/IISS overlays) · GDP (PPP), Growth, CPI, Sovereign Debt &amp; CA</div>
          </div>
          <input id="v2-macro-search" type="search" value="${esc(state.v2MacroSearch || '')}" placeholder="Filter country or FIPS..." class="px-2 py-1 text-xs font-mono w-full sm:w-52" />
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs border-collapse">
            <thead>
              <tr class="border-b border-[#2A2A32] text-[10px] font-mono uppercase text-[#8E8E98]">
                <th class="py-1.5 pr-2 w-[145px]">Country</th>
                <th class="py-1.5 pr-2 w-[54px]">FIPS</th>
                <th class="py-1.5 pr-2">GDP (PPP)</th>
                <th class="py-1.5 pr-2">Real GDP Growth</th>
                <th class="py-1.5 pr-2">Inflation (CPI)</th>
                <th class="py-1.5 pr-2">Public Debt % GDP</th>
                <th class="py-1.5">Current Account</th>
              </tr>
            </thead>
            <tbody>
              ${filteredMacro.map(m => `
                <tr class="border-b border-[#1E1E24] hover:bg-[#121216]">
                  <td class="py-1.5 pr-2 text-[#E8E8EC] font-medium max-w-[150px] truncate">${esc(m.country)}</td>
                  <td class="py-1.5 pr-2 font-mono text-[10px] text-[#5D7F9E]">${esc(m.fips || '—')}</td>
                  <td class="py-1.5 pr-2 font-mono text-[11px] text-[#E8E8EC] whitespace-nowrap">${esc(m.gdpPpp || '—')}</td>
                  <td class="py-1.5 pr-2 font-mono text-[11px] ${String(m.realGrowth || '').startsWith('-') ? 'text-[#E37A80]' : 'text-[#54A47D]'} whitespace-nowrap">${esc(m.realGrowth || '—')}</td>
                  <td class="py-1.5 pr-2 font-mono text-[11px] text-[#C7C7CF] whitespace-nowrap">${esc(m.inflation || '—')}</td>
                  <td class="py-1.5 pr-2 font-mono text-[11px] text-[#E6C987] whitespace-nowrap">${esc(m.debtPctGdp || '—')}</td>
                  <td class="py-1.5 font-mono text-[11px] ${String(m.currentAccount || '').startsWith('-') ? 'text-[#E37A80]' : 'text-[#54A47D]'} whitespace-nowrap">${esc(m.currentAccount || '—')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        ${vintageNote ? `<div class="pt-1.5 border-t border-[#1E1E24] font-mono text-[9.5px] text-[#6E6E7A] leading-relaxed break-words">${esc(vintageNote)}</div>` : ''}
      </div>
    ` : ''}
  `;

  const chartData = filtered
    .filter(r => r.expenditureB !== null && !Number.isNaN(Number(r.expenditureB)))
    .slice()
    .sort((a, b) => Number(b.expenditureB) - Number(a.expenditureB));
  const canvas = document.getElementById('chart-v2-budgets');
  if (canvas && window.Chart && chartData.length) {
    if (budgetChartInstance) budgetChartInstance.destroy();
    const ctx = canvas.getContext('2d');
    const estPattern = makeHatchPattern(ctx);
    budgetChartInstance = new window.Chart(canvas, {
      type: 'bar',
      data: {
        labels: chartData.map(r => r.country.replace(' (PRC)', '').replace(' (DPRK)', '')),
        datasets: [{
          label: 'Annual Exp ($B USD)',
          data: chartData.map(r => Number(r.expenditureB)),
          backgroundColor: chartData.map(r => isEst(r) ? estPattern : '#5D7F9E'),
          borderColor: chartData.map(r => isEst(r) ? '#E6C987' : '#8BB4D9'),
          borderWidth: chartData.map(r => isEst(r) ? 1.5 : 0.5),
          borderRadius: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0D0D10',
            borderColor: '#2A2A32',
            borderWidth: 1,
            titleColor: '#E8E8EC',
            bodyColor: '#C7C7CF',
            callbacks: {
              label: (item) => {
                const r = chartData[item.dataIndex];
                const lines = [`$${Number(r.expenditureB).toFixed(2)}B USD [${isEst(r) ? 'EST. / OPAQUE' : 'VERIFIED OFFICIAL'}]`];
                if (r.officialBudgetB != null) lines.push(`Official Reported: $${Number(r.officialBudgetB).toFixed(1)}B`);
                if (r.estimateLowB != null && r.estimateHighB != null) lines.push(`Independent Range: $${r.estimateLowB}B–$${r.estimateHighB}B`);
                if (r.pctGdp != null) lines.push(`Share of GDP: ${(Number(r.pctGdp) * (Number(r.pctGdp) <= 1.5 ? 100 : 1)).toFixed(2)}%`);
                lines.push(`Source: ${r.sourceLabel || r.basis || 'OSINT'}`);
                return lines;
              }
            }
          }
        },
        scales: {
          x: { ticks: { color: '#8E8E98', maxRotation: 55, minRotation: 35, font: { family: 'JetBrains Mono', size: 9 } }, grid: { color: '#1E1E24' } },
          y: {
            type: scaleMode === 'log' ? 'logarithmic' : 'linear',
            min: scaleMode === 'log' ? 1 : 0,
            ticks: {
              color: '#8E8E98',
              font: { family: 'JetBrains Mono', size: 9.5 },
              callback: (val) => `$${val}B`
            },
            grid: { color: '#1E1E24' }
          }
        }
      }
    });
  }

  el.querySelectorAll('[data-bg-scale]').forEach(btn => btn.addEventListener('click', () => {
    state.v2BgScale = btn.dataset.bgScale || 'log';
    renderBudgets(el);
  }));
  el.querySelectorAll('[data-bg-filter]').forEach(btn => btn.addEventListener('click', () => {
    state.v2BgFilter = btn.dataset.bgFilter || 'all';
    renderBudgets(el);
  }));
  el.querySelectorAll('[data-bg-sort]').forEach(th => th.addEventListener('click', () => {
    const k = th.dataset.bgSort;
    if (state.v2BgSort === k) state.v2BgDir = state.v2BgDir === 'asc' ? 'desc' : 'asc';
    else { state.v2BgSort = k; state.v2BgDir = k === 'country' ? 'asc' : 'desc'; }
    renderBudgets(el);
  }));
  el.querySelector('#v2-bg-search')?.addEventListener('input', e => {
    state.v2BgSearch = e.target.value;
    renderBudgets(el);
    const inp = el.querySelector('#v2-bg-search');
    if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  });
  el.querySelector('#v2-macro-search')?.addEventListener('input', e => {
    state.v2MacroSearch = e.target.value;
    renderBudgets(el);
    const inp = el.querySelector('#v2-macro-search');
    if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  });
  el.querySelectorAll('.v2-bg-row').forEach(tr => tr.addEventListener('click', () => {
    const r = allRows.find(x => x.country === tr.dataset.country);
    if (!r) return;
    const m = macroList.find(x => String(x.country || '').toLowerCase() === String(r.country || '').toLowerCase());
    showDetail(r.country, `${r.fiscalYear || 'FY'} • ${r.sourceLabel || r.basis || 'OSINT'}`, evidenceBadge(r), [
      { label: 'Expenditure ($B USD)', value: `${moneyB(r.expenditureB)}${r.estimateLowB != null ? ` (Independent Range: $${r.estimateLowB}B–$${r.estimateHighB}B)` : ''}${r.officialBudgetB != null ? ` · Official: $${r.officialBudgetB}B` : ''}` },
      { label: 'Local Currency / Budget Note', value: r.localNote },
      { label: 'Key Modernization Programs', value: r.programs },
      { label: 'Procurement / Equipment Share', value: r.procShare },
      { label: 'Domestic vs. Foreign Mix', value: r.mix },
      ...(m ? [{ label: 'GTRAX Country Profile Baseline (Jan 2026 CC0 Archive)', value: `GDP (PPP): ${m.gdpPpp} · Growth: ${m.realGrowth} · CPI: ${m.inflation} · Debt: ${m.debtPctGdp} · CA: ${m.currentAccount}` }] : []),
      { label: 'Fiscal / Analytical Note', value: r.note },
      { label: 'Primary Source', value: safeLink(r.url, r.url), isHtml: true },
    ]);
  }));
}

// 8. NEW TAB: COUNTRY & REGIONAL PROFILES (CP-01..CP-18)
const CP_REGION_PILLS = [
  ['all', 'All'],
  ['china', 'China'],
  ['india', 'India'],
  ['mena', 'Middle East'],
  ['australia', 'Australia'],
  ['canada', 'Canada'],
  ['samerica', 'S. America'],
  ['europe', 'Europe'],
  ['us', 'U.S.'],
];

function _cpMatchesPill(r, pill) {
  if (!pill || pill === 'all') return true;
  const blob = `${r.country || ''} ${r.theater || ''} ${r.id || ''}`.toLowerCase();
  if (pill === 'china') return /china|prc|taiwan/.test(blob);
  if (pill === 'india') return /india|south asia/.test(blob);
  if (pill === 'mena') return /israel|iran|saudi|türkiye|turkiye|egypt|suez|mena|middle east|gulf|levant/.test(blob);
  if (pill === 'australia') return /australia|pacific|cofa|oceania/.test(blob);
  if (pill === 'canada') return /canada|arctic|greenland/.test(blob);
  if (pill === 'samerica') return /brazil|argentina|chile|peru|venezuela|guyana|south america|latam/.test(blob);
  if (pill === 'europe') return /ukraine|russia|poland|nato|europe|caucasus|greenland/.test(blob);
  if (pill === 'us') return /united states|^cp-01/.test(blob);
  return true;
}

export function renderCountries(subTab) {
  const el = document.getElementById('tab-countries');
  if (!el || !state.data) return;
  if (subTab === 'budgets' || subTab === 'profiles') state.v2CpSubTab = subTab;
  const activeSub = state.v2CpSubTab || 'profiles';
  const rows = state.data.countryProfiles || [];
  const bgRows = splitDefenseBudgetsAndMacro(state.data.defenseBudgets || [], state.data.macroBaselines).budgets;
  const firstCpId = rows[0]?.id || 'CP-01';
  const lastCpId = rows[rows.length - 1]?.id || `CP-${String(rows.length).padStart(2, '0')}`;
  const subToggleHtml = `
    <div class="flex flex-wrap items-center justify-between gap-2 bg-[#0D0D10] border border-[#1E1E24] p-2">
      <div class="inline-flex items-center gap-1" role="tablist" aria-label="Countries sub-views">
        <button type="button" role="tab" aria-selected="${activeSub === 'profiles'}" data-cp-subtab="profiles" class="px-3 py-1 text-[11px] font-mono uppercase tracking-wider border transition ${activeSub === 'profiles' ? 'border-[#5D7F9E] bg-[#1B1D29] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}">Country Profiles (${rows.length})</button>
        <button type="button" role="tab" aria-selected="${activeSub === 'budgets'}" data-cp-subtab="budgets" class="px-3 py-1 text-[11px] font-mono uppercase tracking-wider border transition ${activeSub === 'budgets' ? 'border-[#5D7F9E] bg-[#1B1D29] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}">Defense Budgets (${bgRows.length})</button>
      </div>
      <div class="text-[10px] font-mono text-[#5E5E68] uppercase tracking-wider">${activeSub === 'budgets' ? 'Consolidated FY Budgets &amp; Procurement View' : `${esc(firstCpId)}–${esc(lastCpId)} // Unclassified IC`}</div>
    </div>
  `;
  if (activeSub === 'budgets') {
    el.innerHTML = `${subToggleHtml}<div id="countries-budgets-mount" class="space-y-3"></div>`;
    el.querySelectorAll('[data-cp-subtab]').forEach(btn => btn.addEventListener('click', () => {
      state.v2CpSubTab = btn.dataset.cpSubtab || 'profiles';
      renderCountries();
    }));
    renderBudgets(document.getElementById('countries-budgets-mount'));
    return;
  }
  const q = (state.v2CpSearch || '').toLowerCase();
  const theater = state.v2CpTheater || 'all';
  const regionPill = state.v2CpRegionPill || 'all';
  const continent = state.v2CpContinent || 'all';
  const subregion = state.v2CpSubregion || 'all';
  const islandRole = state.v2CpIslandRole || 'all';
  const geoTax = state.data.geoTaxonomy || {};
  const continents = Array.isArray(geoTax.continents) && geoTax.continents.length
    ? geoTax.continents
    : [...new Set(rows.map(r => r.continent).filter(Boolean))];
  const subregionsForCont = [...new Set(
    rows.filter(r => continent === 'all' || r.continent === continent).map(r => r.subregion).filter(Boolean)
  )].sort();
  const theaters = [...new Set(rows.map(r => r.theater).filter(Boolean))];
  const filtered = rows.filter(r => {
    if (continent !== 'all' && r.continent !== continent) return false;
    if (subregion !== 'all' && r.subregion !== subregion) return false;
    if (theater !== 'all' && r.theater !== theater) return false;
    if (!_cpMatchesPill(r, regionPill)) return false;
    if (!q) return true;
    return [r.id, r.country, r.continent, r.subregion, r.geoBucketType, r.theater, r.capabilities, r.alliances, r.flashpoints, r.priorities, r.intelAgencies, r.intelLeadership, r.intelHq, r.intelOversight].join(' ').toLowerCase().includes(q);
  });
  const strategicIslands = Array.isArray(geoTax.strategicIslandsAndOutliers) ? geoTax.strategicIslandsAndOutliers : [];
  const filteredIslands = strategicIslands.filter(it => {
    if (continent !== 'all' && it.continent !== continent) return false;
    if (subregion !== 'all' && it.subregion !== subregion) return false;
    const t0 = (it.tags && it.tags[0]) || '';
    if (islandRole !== 'all' && t0 !== islandRole) return false;
    if (!q) return true;
    return [it.name, it.continent, it.subregion, t0, it.note].join(' ').toLowerCase().includes(q);
  });
  const _islandTagBadge = t => {
    if (t === 'BOTH') return `<span class="px-1 py-0.5 border border-[#c084fc]/60 bg-[#1B1024] text-[#d8b4fe] font-mono text-[8px] uppercase whitespace-nowrap">MIL + OFFSHORE</span>`;
    if (t === 'OFFSHORE/REGISTRY/SANCTIONS-EVASION') return `<span class="px-1 py-0.5 border border-[#E6C987]/60 bg-[#1B1508] text-[#E6C987] font-mono text-[8px] uppercase whitespace-nowrap">OFFSHORE / REGISTRY</span>`;
    return `<span class="px-1 py-0.5 border border-[#00d4ff]/60 bg-[#071A21] text-[#00d4ff] font-mono text-[8px] uppercase whitespace-nowrap">MIL / CHOKEPOINT</span>`;
  };

  el.innerHTML = `
    ${subToggleHtml}
    <div class="bg-[#0D0D10] border border-[#1E1E24] p-3 space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-xs font-semibold uppercase tracking-wider text-[#E8E8EC]">Country &amp; Regional Intelligence Profiles (${esc(firstCpId)}–${esc(lastCpId)} // Unclassified IC)</h2>
        <div class="flex flex-wrap items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
          <input id="v2-cp-search" type="search" value="${esc(state.v2CpSearch || '')}" placeholder="Search country, island, agency, HQ..." class="px-2 py-1 text-xs font-mono w-full sm:w-56" />
          <div class="grid grid-cols-2 sm:flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
            <select id="v2-cp-subregion" class="w-full sm:w-auto px-2 py-1 text-xs font-mono" title="Filter by Subregion / Island Bucket">
              <option value="all">All Subregions</option>
              ${subregionsForCont.map(sr => `<option value="${esc(sr)}" ${subregion === sr ? 'selected' : ''}>${esc(sr)}</option>`).join('')}
            </select>
            <select id="v2-cp-theater" class="w-full sm:w-auto px-2 py-1 text-xs font-mono">
              <option value="all">All Theaters</option>
              ${theaters.map(t => `<option value="${esc(t)}" ${theater === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
            </select>
          </div>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-1 pb-0.5" id="v2-cp-continent-pills">
        <span class="font-mono text-[9px] uppercase text-[#5E5E68] mr-1">Continent:</span>
        ${['all', ...continents].map(c => `
          <button type="button" class="sc-hz-pill whitespace-nowrap ${continent === c ? 'active' : ''}" data-cp-cont="${esc(c)}">${c === 'all' ? 'All' : esc(c)}</button>
        `).join('')}
      </div>
      <div class="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5" id="v2-cp-region-pills">
        ${CP_REGION_PILLS.map(([val, lbl]) => `
          <button type="button" class="sc-hz-pill whitespace-nowrap ${regionPill === val ? 'active' : ''}" data-cp-pill="${val}">${lbl}</button>
        `).join('')}
      </div>
      <div class="gt-table-scroll overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-[#1E1E24] text-[10px] font-mono uppercase text-[#8E8E98]">
              <th class="py-1.5 pr-2">ID</th>
              <th class="py-1.5 pr-2">Country / Region</th>
              <th class="py-1.5 pr-2">Continent → Subregion</th>
              <th class="py-1.5 pr-2">Flagship Capabilities</th>
              <th class="py-1.5 pr-2">Active Flashpoints</th>
              <th class="py-1.5 pr-2 min-w-[170px]">Primary Intel Agencies</th>
              <th class="py-1.5 pr-2 min-w-[180px]">Public Leadership</th>
              <th class="py-1.5 pr-2 min-w-[170px]">Official HQ / Commands</th>
              <th class="py-1.5 pr-2 min-w-[170px]">Missions &amp; Oversight</th>
              <th class="py-1.5">Conf</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.map((r, i) => `
              <tr class="border-b border-[#1E1E24] hover:bg-[#121216] cursor-pointer v2-cp-row" data-idx="${i}">
                <td class="py-1.5 pr-2 font-mono text-[#5D7F9E] whitespace-nowrap">${esc(r.id)}</td>
                <td class="py-1.5 pr-2 text-[#E8E8EC] font-medium whitespace-nowrap">${esc(r.country)}</td>
                <td class="py-1.5 pr-2 font-mono text-[10px] text-[#8E8E98] whitespace-nowrap">${esc(r.continent ? `${r.continent} → ${r.subregion}` : r.theater)}${r.geoBucketType === 'island' ? ' <span class="px-1 border border-[#00d4ff]/40 text-[#00d4ff] text-[8px]">ISLAND</span>' : (r.geoBucketType === 'outlier' ? ' <span class="px-1 border border-[#E6C987]/40 text-[#E6C987] text-[8px]">OUTLIER</span>' : '')}</td>
                <td class="py-1.5 pr-2 text-[#8E8E98] max-w-[260px] truncate">${esc(r.capabilities)}</td>
                <td class="py-1.5 pr-2 text-[#9E7A38] max-w-[220px] truncate">${esc(r.flashpoints)}</td>
                <td class="py-1.5 pr-2 text-[#E8E8EC] max-w-[220px] truncate" title="${esc(r.intelAgencies)}">${esc(r.intelAgencies || 'Unverified')}</td>
                <td class="py-1.5 pr-2 ${/^unverified$/i.test(r.intelLeadership || 'Unverified') ? 'text-[#5E5E68] font-mono text-[10px]' : 'text-[#9EB8D4]'} max-w-[240px] truncate" title="${esc(r.intelLeadership)}">${esc(r.intelLeadership || 'Unverified')}</td>
                <td class="py-1.5 pr-2 text-[#8E8E98] max-w-[220px] truncate" title="${esc(r.intelHq)}">${esc(r.intelHq || 'Unverified')}</td>
                <td class="py-1.5 pr-2 text-[#8E8E98] max-w-[220px] truncate" title="${esc(r.intelOversight)}">${esc(r.intelOversight || 'Unverified')}</td>
                <td class="py-1.5 font-mono text-[10px] text-[#2F7D57]">${esc(r.confidence)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
    ${strategicIslands.length ? `
    <div class="bg-[#0D0D10] border border-[#1E1E24] p-3 space-y-2 mt-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <h3 class="text-xs font-semibold uppercase tracking-wider text-[#E8E8EC]">Strategic Islands, Archipelagos &amp; Enclaves (${filteredIslands.length}/${strategicIslands.length})</h3>
          <span class="font-mono text-[9px] text-[#8E8E98]">Tagged for Military/Basing/Chokepoint &amp; Offshore Financial/Ship Registry/Sanctions-Evasion relevance</span>
        </div>
        <div class="flex flex-wrap items-center gap-1">
          ${[
            ['all', 'All'],
            ['MIL/BASING/CHOKEPOINT', 'Mil / Chokepoint'],
            ['OFFSHORE/REGISTRY/SANCTIONS-EVASION', 'Offshore / Registry'],
            ['BOTH', 'Both'],
          ].map(([k, lbl]) => `
            <button type="button" class="sc-hz-pill whitespace-nowrap ${islandRole === k ? 'active' : ''}" data-cp-island-role="${k}">${lbl}</button>
          `).join('')}
        </div>
      </div>
      <div class="gt-table-scroll overflow-x-auto">
        <table class="w-full text-left text-[11px]">
          <thead>
            <tr class="border-b border-[#1E1E24] text-[9.5px] font-mono uppercase text-[#8E8E98]">
              <th class="py-1 pr-2">ID</th>
              <th class="py-1 pr-2">Entity</th>
              <th class="py-1 pr-2">Continent → Subregion</th>
              <th class="py-1 pr-2">Strategic Tag</th>
              <th class="py-1 pr-2">Primary Role / Basing / Registry Focus</th>
              <th class="py-1">Sovereignty / X-Ref</th>
            </tr>
          </thead>
          <tbody>
            ${filteredIslands.map(it => `
              <tr class="border-b border-[#1E1E24]/70 hover:bg-[#121216]">
                <td class="py-1 pr-2 font-mono text-[9.5px] text-[#00d4ff] whitespace-nowrap">${esc(it.nodeId || '—')}</td>
                <td class="py-1 pr-2 text-[#E8E8EC] font-medium whitespace-nowrap">${esc(it.name)}</td>
                <td class="py-1 pr-2 font-mono text-[9.5px] text-[#8E8E98] whitespace-nowrap">${esc(it.continent)} → ${esc(it.subregion)}</td>
                <td class="py-1 pr-2">${_islandTagBadge((it.tags && it.tags[0]) || '')}</td>
                <td class="py-1 pr-2 text-[#C7C7CF]">${esc(it.note)}</td>
                <td class="py-1 font-mono text-[9.5px] text-[#8E8E98] whitespace-nowrap">${esc(it.sovereignty || '—')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
    ` : ''}
  `;
  el.querySelectorAll('[data-cp-subtab]').forEach(btn => btn.addEventListener('click', () => {
    state.v2CpSubTab = btn.dataset.cpSubtab || 'profiles';
    renderCountries();
  }));
  document.getElementById('v2-cp-search')?.addEventListener('input', e => { state.v2CpSearch = e.target.value; renderCountries(); });
  document.getElementById('v2-cp-subregion')?.addEventListener('change', e => { state.v2CpSubregion = e.target.value; renderCountries(); });
  document.getElementById('v2-cp-theater')?.addEventListener('change', e => { state.v2CpTheater = e.target.value; renderCountries(); });
  el.querySelectorAll('[data-cp-cont]').forEach(btn => btn.addEventListener('click', () => { state.v2CpContinent = btn.dataset.cpCont || 'all'; state.v2CpSubregion = 'all'; renderCountries(); }));
  el.querySelectorAll('[data-cp-island-role]').forEach(btn => btn.addEventListener('click', () => { state.v2CpIslandRole = btn.dataset.cpIslandRole || 'all'; renderCountries(); }));
  el.querySelectorAll('[data-cp-pill]').forEach(btn => btn.addEventListener('click', () => { state.v2CpRegionPill = btn.dataset.cpPill || 'all'; renderCountries(); }));
  el.querySelectorAll('.v2-cp-row').forEach(tr => tr.addEventListener('click', () => {
    const r = filtered[Number(tr.dataset.idx)];
    if (!r) return;
    showDetail(`${r.id} // ${r.country}`, r.theater, `<span class="font-mono text-[10px] text-[#2F7D57]">Confidence: ${esc(r.confidence)}</span>`, [
      { label: 'Political / Regime Stability', value: r.stability },
      { label: 'Defense-Industrial Base', value: r.dib },
      { label: 'Flagship Capabilities & Programs', value: r.capabilities },
      { label: 'Key Alliances & Partnerships', value: r.alliances },
      { label: 'Arms Trade Posture', value: r.armsTrade },
      { label: 'Critical Supply Chain & Minerals', value: r.supplyChain },
      { label: 'Cyber & Space Posture', value: r.cyberSpace },
      { label: 'Energy & Grid Security', value: r.energy },
      { label: 'Sanctions & Export-Control Exposure', value: r.sanctions },
      { label: 'Active Flashpoints & Threat Vectors', value: r.flashpoints },
      { label: 'Strategic Priorities', value: r.priorities },
      { label: 'Primary Intelligence Agencies', value: r.intelAgencies || 'Unverified' },
      { label: 'Publicly Named Agency Leadership', value: r.intelLeadership || 'Unverified' },
      { label: 'Official HQ / Public Regional Commands', value: r.intelHq || 'Unverified' },
      { label: 'Statutory Missions & Oversight', value: r.intelOversight || 'Unverified' },
    ]);
  }));
}

// 9. NEW TAB: INTELLIGENCE ARCHIVE & CHANGE HISTORY (ARC-001..ARC-010)
export function renderArchive() {
  const el = document.getElementById('tab-archive');
  if (!el || !state.data) return;
  const allRows = state.data.archive || [];
  const firstId = allRows[0]?.id || 'ARC-001';
  const lastId = allRows[allRows.length - 1]?.id || `ARC-${String(allRows.length).padStart(3, '0')}`;
  const rows = allRows.slice().reverse();
  const ctype = state.v2ArcType || 'all';
  const getTab = r => r.tab || r.tabAffected || '—';
  const getType = r => r.type || r.changeType || '—';
  const getSrc = r => r.source || r.url || '';
  const types = [...new Set(rows.map(r => getType(r)).filter(t => t && t !== '—'))];
  const filtered = rows.filter(r => ctype === 'all' || getType(r) === ctype);

  el.innerHTML = `
    <div class="bg-[#0D0D10] border border-[#1E1E24] p-3 space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-xs font-semibold uppercase tracking-wider text-[#E8E8EC]">Intelligence Archive &amp; Change History (${esc(firstId)}–${esc(lastId)})</h2>
        <select id="v2-arc-type" class="px-2 py-1 text-xs font-mono">
          <option value="all">All Change Types</option>
          ${types.map(t => `<option value="${esc(t)}" ${ctype === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
        </select>
      </div>
      <div class="gt-table-scroll overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-[#1E1E24] text-[10px] font-mono uppercase text-[#8E8E98]">
              <th class="py-1.5 pr-2">ID</th>
              <th class="py-1.5 pr-2">DTG</th>
              <th class="py-1.5 pr-2">Tab / Entity Affected</th>
              <th class="py-1.5 pr-2">Type</th>
              <th class="py-1.5 pr-2">Reason for Modification</th>
              <th class="py-1.5">Src</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.map((r, i) => `
              <tr class="border-b border-[#1E1E24] hover:bg-[#121216] cursor-pointer v2-arc-row" data-idx="${i}">
                <td class="py-1.5 pr-2 font-mono text-[#5D7F9E] whitespace-nowrap">${esc(r.id)}</td>
                <td class="py-1.5 pr-2 font-mono text-[10px] text-[#8E8E98] whitespace-nowrap">${esc(r.dtg)}</td>
                <td class="py-1.5 pr-2 text-[#E8E8EC] font-medium max-w-[260px] truncate" title="${esc(getTab(r))}">${esc(getTab(r))}</td>
                <td class="py-1.5 pr-2 font-mono text-[10px] text-[#9E7A38] whitespace-nowrap">${esc(getType(r))}</td>
                <td class="py-1.5 pr-2 text-[#8E8E98]">${esc(r.reason)}</td>
                <td class="py-1.5">${safeLink(getSrc(r))}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
  document.getElementById('v2-arc-type')?.addEventListener('change', e => { state.v2ArcType = e.target.value; renderArchive(); });
  el.querySelectorAll('.v2-arc-row').forEach(tr => tr.addEventListener('click', () => {
    const r = filtered[Number(tr.dataset.idx)];
    if (!r) return;
    showDetail(`${r.id} // ${getTab(r)}`, `${r.dtg} • ${getType(r)}`, `<span class="font-mono text-[10px] text-[#5D7F9E]">${esc(getType(r))}</span>`, [
      { label: 'Original Value / State', value: r.before || r.original || '—' },
      { label: 'Updated Value / State', value: r.after || r.updated || '—' },
      { label: 'Reason for Modification', value: r.reason || '—' },
      { label: 'Supporting Source', value: safeLink(getSrc(r), getSrc(r)), isHtml: true },
    ]);
  }));
}

// =============================================================================
// GTRAX v2.19 — TAB 21: ACADEMIA & THINK TANKS (30 rows)
// =============================================================================
export function renderAcademia() {
  const el = document.getElementById('tab-academia');
  if (!el || !state.data) return;
  const rowsAll = state.data.academia || [];
  const types = ['All', ...Array.from(new Set(rowsAll.map(r => r.type).filter(Boolean))).sort()];
  const q = (state.academiaSearch || '').toLowerCase().trim();
  const tf = state.academiaType || 'All';

  const rows = rowsAll.filter(r => {
    if (tf !== 'All' && r.type !== tf) return false;
    if (!q) return true;
    return [r.institution, r.type, r.region, r.doctrine, r.datasets, r.scholars, r.funding, r.reliability]
      .join(' ').toLowerCase().includes(q);
  });

  const thinkTankCnt = rowsAll.filter(r => /think tank/i.test(r.type)).length;
  const labCnt = rowsAll.filter(r => /university|ffrdc|college|lab/i.test(r.type)).length;
  const datasetCnt = rowsAll.filter(r => /dataset/i.test(r.type)).length;
  const nonUsCnt = rowsAll.filter(r => !/^U\.S\./i.test((r.region || '').trim())).length;
  const abCnt = rowsAll.filter(r => /^[AB]/i.test(r.reliability || '')).length;

  el.innerHTML = `
    <div class="space-y-3">
      <div class="border border-[#1E1E24] bg-[#08080A] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="text-xs font-semibold uppercase tracking-wider text-[#E8E8EC]">Academia &amp; Think Tanks</h2>
          <p class="text-[10px] font-mono text-[#8E8E98]">Defense Policy, Strategic Doctrine, University Labs, FFRDCs &amp; Quantitative Datasets</p>
        </div>
        <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] font-mono text-[10px] text-[#5D7F9E]">${rows.length} / ${rowsAll.length} SHOWN</span>
      </div>

      <div class="grid grid-cols-2 md:grid-cols-4 gap-2 font-mono">
        <div class="border border-[#1E1E24] bg-[#0D0D10] p-2.5">
          <div class="text-[9px] uppercase text-[#5E5E68]">Total Institutions</div>
          <div class="text-base font-semibold text-[#E8E8EC] tabular-nums">${rowsAll.length}</div>
        </div>
        <div class="border border-[#1E1E24] bg-[#0D0D10] p-2.5">
          <div class="text-[9px] uppercase text-[#5E5E68]">Think Tanks</div>
          <div class="text-base font-semibold text-[#5D7F9E] tabular-nums">${thinkTankCnt}</div>
        </div>
        <div class="border border-[#1E1E24] bg-[#0D0D10] p-2.5">
          <div class="text-[9px] uppercase text-[#5E5E68]">Labs / FFRDC / War Col.</div>
          <div class="text-base font-semibold text-[#E8E8EC] tabular-nums">${labCnt}</div>
        </div>
        <div class="border border-[#1E1E24] bg-[#0D0D10] p-2.5">
          <div class="text-[9px] uppercase text-[#5E5E68]">Non-U.S. Centers</div>
          <div class="text-base font-semibold text-[#2F7D57] tabular-nums">${nonUsCnt} <span class="text-[10px] text-[#5E5E68] font-normal">(A–B: ${abCnt} | DS: ${datasetCnt})</span></div>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2 border border-[#1E1E24] bg-[#08080A] px-2.5 py-2">
        <input id="acad-search" type="text" value="${esc(state.academiaSearch || '')}" placeholder="Filter institution, region, doctrine, scholar…" class="px-2.5 py-1.5 text-xs font-mono flex-1 min-w-[200px]" />
        <select id="acad-type-filter" class="px-2.5 py-1.5 text-xs font-mono">
          ${types.map(t => `<option value="${esc(t)}" ${tf === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
        </select>
      </div>

      <div class="border border-[#1E1E24] bg-[#0D0D10] overflow-x-auto thin-scroll">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="font-mono uppercase text-[10px] text-[#8E8E98]">
              <th class="px-2.5 py-2 whitespace-nowrap">Institution Name</th>
              <th class="px-2.5 py-2 whitespace-nowrap">Type</th>
              <th class="px-2.5 py-2 whitespace-nowrap">Region / HQ</th>
              <th class="px-2.5 py-2 min-w-[220px]">Doctrine / Policy Influence</th>
              <th class="px-2.5 py-2 min-w-[180px]">Flagship Datasets / Pubs</th>
              <th class="px-2.5 py-2 min-w-[160px]">Key Scholars / Directors</th>
              <th class="px-2.5 py-2 min-w-[160px]">Funding Transparency</th>
              <th class="px-2.5 py-2 whitespace-nowrap">Rel.</th>
              <th class="px-2.5 py-2 whitespace-nowrap">Verified</th>
              <th class="px-2.5 py-2 whitespace-nowrap">Source</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(r => {
              const isUnv = /unverified|not publicly/i.test(r.scholars || '');
              const url = safeUrl(r.url);
              return `
                <tr class="border-t border-[#1E1E24] hover:bg-[#121216] align-top">
                  <td class="px-2.5 py-2 font-medium text-[#E8E8EC] min-w-[190px]">${esc(r.institution)}</td>
                  <td class="px-2.5 py-2 font-mono text-[10px] text-[#5D7F9E] whitespace-nowrap">${esc(r.type)}</td>
                  <td class="px-2.5 py-2 text-[#8E8E98] whitespace-nowrap">${esc(r.region)}</td>
                  <td class="px-2.5 py-2 text-[#E8E8EC] text-[11px]">${esc(r.doctrine)}</td>
                  <td class="px-2.5 py-2 text-[#8E8E98] text-[11px]">${esc(r.datasets)}</td>
                  <td class="px-2.5 py-2 text-[11px] ${isUnv ? 'text-[#9E7A38] font-mono text-[10px]' : 'text-[#E8E8EC]'}">${esc(r.scholars || 'Unverified')}</td>
                  <td class="px-2.5 py-2 text-[#8E8E98] text-[11px]">${esc(r.funding || 'Not publicly disclosed in this pass')}</td>
                  <td class="px-2.5 py-2 font-mono text-[10px] text-[#2F7D57] whitespace-nowrap">${esc(r.reliability || '—')}</td>
                  <td class="px-2.5 py-2 font-mono text-[10px] text-[#5E5E68] whitespace-nowrap">${esc(r.verifiedDate || '—')}</td>
                  <td class="px-2.5 py-2 whitespace-nowrap">${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="font-mono text-[10px] underline text-[#5D7F9E] hover:text-[#E8E8EC]">LINK ↗</a>` : '<span class="text-[#5E5E68] font-mono text-[10px]">—</span>'}</td>
                </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  el.querySelector('#acad-search')?.addEventListener('input', e => {
    state.academiaSearch = e.target.value;
    renderAcademia();
    const inp = el.querySelector('#acad-search');
    if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  });
  el.querySelector('#acad-type-filter')?.addEventListener('change', e => {
    state.academiaType = e.target.value;
    renderAcademia();
  });
}

// =============================================================================
// GTRAX v2.19 — TAB 22: LOBBYING & INFLUENCE GROUPS (32 rows)
// =============================================================================
export function renderLobbying() {
  const el = document.getElementById('tab-lobbying');
  if (!el || !state.data) return;
  const rowsAll = state.data.lobbying || [];
  const cats = ['All', ...Array.from(new Set(rowsAll.map(r => r.category).filter(Boolean))).sort()];
  const q = (state.lobbyingSearch || '').toLowerCase().trim();
  const cf = state.lobbyingCat || 'All';

  const rows = rowsAll.filter(r => {
    if (cf !== 'All' && r.category !== cf) return false;
    if (!q) return true;
    return [r.group, r.category, r.leadership, r.title, r.scope, r.spend, r.registration, r.reliability]
      .join(' ').toLowerCase().includes(q);
  });

  const tradeCnt = rowsAll.filter(r => /trade association/i.test(r.category)).length;
  const kStreetCnt = rowsAll.filter(r => /k-street|lobbying firm/i.test(r.category)).length;
  const primeGrCnt = rowsAll.filter(r => /prime|in-house/i.test(r.category)).length;
  const pacCnt = rowsAll.filter(r => /^pac$/i.test((r.category || '').trim())).length;
  const faraCnt = rowsAll.filter(r => /fara/i.test(r.category)).length;
  const coalCnt = rowsAll.filter(r => /coalition/i.test(r.category)).length;

  el.innerHTML = `
    <div class="space-y-3">
      <div class="border border-[#1E1E24] bg-[#08080A] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="text-xs font-semibold uppercase tracking-wider text-[#E8E8EC]">Lobbying &amp; Influence Groups</h2>
          <p class="text-[10px] font-mono text-[#8E8E98]">Defense Trade Associations, K-Street Firms, Prime In-House GR, PACs, FARA Registrants &amp; Coalitions</p>
        </div>
        <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] font-mono text-[10px] text-[#9E7A38]">${rows.length} / ${rowsAll.length} SHOWN</span>
      </div>

      <div class="grid grid-cols-2 md:grid-cols-4 gap-2 font-mono">
        <div class="border border-[#1E1E24] bg-[#0D0D10] p-2.5">
          <div class="text-[9px] uppercase text-[#5E5E68]">Total Entities</div>
          <div class="text-base font-semibold text-[#E8E8EC] tabular-nums">${rowsAll.length}</div>
        </div>
        <div class="border border-[#1E1E24] bg-[#0D0D10] p-2.5">
          <div class="text-[9px] uppercase text-[#5E5E68]">Trade Assoc. / K-Street</div>
          <div class="text-base font-semibold text-[#5D7F9E] tabular-nums">${tradeCnt} / ${kStreetCnt}</div>
        </div>
        <div class="border border-[#1E1E24] bg-[#0D0D10] p-2.5">
          <div class="text-[9px] uppercase text-[#5E5E68]">Prime In-House GR</div>
          <div class="text-base font-semibold text-[#E8E8EC] tabular-nums">${primeGrCnt}</div>
        </div>
        <div class="border border-[#1E1E24] bg-[#0D0D10] p-2.5">
          <div class="text-[9px] uppercase text-[#5E5E68]">PACs / FARA / Coalition</div>
          <div class="text-base font-semibold text-[#9E7A38] tabular-nums">${pacCnt} / ${faraCnt} / ${coalCnt}</div>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2 border border-[#1E1E24] bg-[#08080A] px-2.5 py-2">
        <input id="lob-search" type="text" value="${esc(state.lobbyingSearch || '')}" placeholder="Filter group, leader, scope, spend, FARA…" class="px-2.5 py-1.5 text-xs font-mono flex-1 min-w-[200px]" />
        <select id="lob-cat-filter" class="px-2.5 py-1.5 text-xs font-mono">
          ${cats.map(c => `<option value="${esc(c)}" ${cf === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
        </select>
      </div>

      <div class="border border-[#1E1E24] bg-[#0D0D10] overflow-x-auto thin-scroll">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="font-mono uppercase text-[10px] text-[#8E8E98]">
              <th class="px-2.5 py-2 whitespace-nowrap">Group / Organization</th>
              <th class="px-2.5 py-2 whitespace-nowrap">Category</th>
              <th class="px-2.5 py-2 min-w-[190px]">Key Leadership / Lobbyists</th>
              <th class="px-2.5 py-2 min-w-[140px]">Title</th>
              <th class="px-2.5 py-2 min-w-[150px]">Term / Tenure</th>
              <th class="px-2.5 py-2 min-w-[200px]">Scope &amp; Operations</th>
              <th class="px-2.5 py-2 min-w-[170px]">Reported Spend / Clients</th>
              <th class="px-2.5 py-2 whitespace-nowrap">Tier / Rel.</th>
              <th class="px-2.5 py-2 whitespace-nowrap">Verified</th>
              <th class="px-2.5 py-2 whitespace-nowrap">Reg / Source</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(r => {
              const spendUndisc = /not publicly|unverified/i.test(r.spend || '');
              const url = safeUrl(r.url);
              return `
                <tr class="border-t border-[#1E1E24] hover:bg-[#121216] align-top">
                  <td class="px-2.5 py-2 font-medium text-[#E8E8EC] min-w-[190px]">${esc(r.group)}</td>
                  <td class="px-2.5 py-2 font-mono text-[10px] text-[#9E7A38] whitespace-nowrap">${esc(r.category)}</td>
                  <td class="px-2.5 py-2 text-[#E8E8EC] text-[11px]">${esc(r.leadership || 'Unverified')}</td>
                  <td class="px-2.5 py-2 text-[#8E8E98] text-[11px]">${esc(r.title || '—')}</td>
                  <td class="px-2.5 py-2 text-[#8E8E98] font-mono text-[10px]">${esc(r.tenure || 'Unverified')}</td>
                  <td class="px-2.5 py-2 text-[#E8E8EC] text-[11px]">${esc(r.scope)}</td>
                  <td class="px-2.5 py-2 text-[11px] ${spendUndisc ? 'text-[#5E5E68] font-mono text-[10px]' : 'text-[#E8E8EC]'}">${esc(r.spend || 'Not publicly disclosed in this pass')}</td>
                  <td class="px-2.5 py-2 font-mono text-[10px] text-[#2F7D57]">${esc(r.reliability || '—')}</td>
                  <td class="px-2.5 py-2 font-mono text-[10px] text-[#5E5E68] whitespace-nowrap">${esc(r.verifiedDate || '—')}</td>
                  <td class="px-2.5 py-2 whitespace-nowrap">${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="font-mono text-[10px] underline text-[#5D7F9E] hover:text-[#E8E8EC]">SOURCE ↗</a>` : '<span class="text-[#5E5E68] font-mono text-[10px]">—</span>'}</td>
                </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  el.querySelector('#lob-search')?.addEventListener('input', e => {
    state.lobbyingSearch = e.target.value;
    renderLobbying();
    const inp = el.querySelector('#lob-search');
    if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  });
  el.querySelector('#lob-cat-filter')?.addEventListener('change', e => {
    state.lobbyingCat = e.target.value;
    renderLobbying();
  });
}

// =============================================================================
// GTRAX v2.19 — TAB 23: CYBER OPERATIONS & THREAT ECOSYSTEM (70 rows, 48 geo)
// =============================================================================
export function renderCyber(targetId = 'tab-threats_cyber', mode = 'all') {
  const el = document.getElementById(targetId);
  if (!el || !state.data) return;
  const blueAll = state.data.cyberBlue || [];
  const redAll = state.data.cyberRed || [];
  const whiteAll = state.data.cyberWhite || [];
  const blackAll = state.data.cyberBlack || [];
  const incAll = state.data.cyberIncidents || [];
  const feedsAll = state.data.cyberFeeds || [];
  const advAll = state.data.cyberAdvisories || [];
  const linkAll = state.data.cyberLinkedVectors || [];
  const total = blueAll.length + redAll.length + whiteAll.length + blackAll.length;
  const geoTotal = [...blueAll, ...redAll, ...whiteAll].filter(x => typeof x.lat === 'number' && typeof x.lon === 'number').length;

  const hat = state.cyberHat || 'All';
  const q = (state.cyberSearch || '').toLowerCase().trim();
  const matchQ = (arr, fields) => arr.filter(r => !q || fields.map(f => r[f] || '').join(' ').toLowerCase().includes(q));

  const blue = (hat === 'All' || hat === 'Blue') ? matchQ(blueAll, ['name', 'ticker', 'hq', 'capabilities', 'revenue', 'metrics', 'defenseExposure']) : [];
  const red = (hat === 'All' || hat === 'Red') ? matchQ(redAll, ['name', 'type', 'region', 'mandate', 'oversight']) : [];
  const white = (hat === 'All' || hat === 'White') ? matchQ(whiteAll, ['name', 'type', 'hq', 'scope', 'program']) : [];
  const black = (hat === 'All' || hat === 'Black') ? matchQ(blackAll, ['name', 'category', 'origin', 'targets', 'crossLink', 'attributionSource', 'status']) : [];

  const hatBtn = (k, lbl, col) => `<button type="button" data-cy-hat="${k}" class="cy-hat-btn px-2.5 py-1 border font-mono text-[10px] uppercase ${hat === k ? `border-[${col}] bg-[#121216] text-[#E8E8EC]` : 'border-[#2A2A32] bg-[#0D0D10] text-[#8E8E98] hover:text-[#E8E8EC]'}">${lbl}</button>`;

  const cisaDossiers = (state.data.cisaAdvisories || []).slice(0, 6);
  const topContracts = (state.data.contracts || []).slice(0, 6);
  const threatDossiersHtml = (cisaDossiers.length || topContracts.length) ? `
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-3 mb-3">
      <div class="bg-[#0D0D10] border border-[#1E1E24] p-2.5 space-y-2">
        <div class="flex items-center justify-between border-b border-[#1E1E24] pb-1">
          <span class="text-[10px] font-mono uppercase tracking-wider text-[#E37A80]">Threat &amp; Vulnerability Dossiers (CISA KEV / BOD 26-04)</span>
          <span class="px-1 py-0.5 border border-[#2F7D57]/60 bg-[#0D1E16] text-[#54A47D] font-mono text-[8px] uppercase">Documented</span>
        </div>
        <div class="space-y-1.5">
          ${cisaDossiers.map(a => {
            const u = safeUrl(a.url || '');
            return `
              <div class="bg-[#08080A] border border-[#1E1E24] p-2 space-y-1">
                <div class="flex items-center justify-between gap-2 font-mono text-[9px]">
                  <span class="text-[#E6C987] truncate">${esc(a.advisoryId || 'ADVISORY')}</span>
                  <span class="text-[#6E6E7A] shrink-0">${esc(a.date || '')}</span>
                </div>
                <div class="text-[11px] text-[#E8E8EC] leading-snug">${esc(a.title || '')}</div>
                <div class="flex items-center justify-between gap-2 text-[9.5px] font-mono">
                  <span class="text-[#8E8E98] truncate">${esc(a.attribution || 'Attribution: None publicly confirmed')}</span>
                  ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" class="text-[#5D7F9E] hover:text-[#E8E8EC] underline shrink-0">Primary Src ↗</a>` : ''}
                </div>
              </div>`;
          }).join('')}
        </div>
      </div>
      <div class="bg-[#0D0D10] border border-[#1E1E24] p-2.5 space-y-2">
        <div class="flex items-center justify-between border-b border-[#1E1E24] pb-1">
          <span class="text-[10px] font-mono uppercase tracking-wider text-[#54A47D]">Major Defense Contracts &amp; Benchmarks</span>
          <span class="px-1 py-0.5 border border-[#2F7D57]/60 bg-[#0D1E16] text-[#54A47D] font-mono text-[8px] uppercase">Documented</span>
        </div>
        <div class="space-y-1.5">
          ${topContracts.map(c => {
            const u = safeUrl(c.url || '');
            return `
              <div class="bg-[#08080A] border border-[#1E1E24] p-2 space-y-1">
                <div class="flex items-center justify-between gap-2 font-mono text-[9px]">
                  <span class="text-[#00d4ff] truncate">${esc(c.entity || '')} · ${esc(c.registry || '')}</span>
                  <span class="text-[#54A47D] shrink-0">${c.valueB != null ? `$${Number(c.valueB).toFixed(2)}B` : esc(c.date || '')}</span>
                </div>
                <div class="text-[11px] text-[#E8E8EC] leading-snug">${esc(c.details || '')}</div>
                <div class="flex items-center justify-between gap-2 text-[9.5px] font-mono">
                  <span class="text-[#6E6E7A]">${esc(c.date || '')} · ${esc(c.region || '')}</span>
                  ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" class="text-[#5D7F9E] hover:text-[#E8E8EC] underline shrink-0">Primary Src ↗</a>` : ''}
                </div>
              </div>`;
          }).join('')}
        </div>
      </div>
    </div>` : '';

  const blueHtml = blue.length ? `
    <div class="space-y-1.5">
      <div class="text-[10px] font-mono uppercase tracking-wider text-[#5D7F9E] border-b border-[#1E1E24] pb-1">Blue Hat — Commercial Defenders &amp; Verified Earnings (${blue.length})</div>
      <div class="border border-[#1E1E24] bg-[#0D0D10] overflow-x-auto thin-scroll">
        <table class="w-full text-left text-xs">
          <thead><tr class="font-mono uppercase text-[10px] text-[#8E8E98]">
            <th class="px-2.5 py-2 whitespace-nowrap">Vendor</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Ticker / Own.</th>
            <th class="px-2.5 py-2 whitespace-nowrap">HQ</th>
            <th class="px-2.5 py-2 min-w-[180px]">Capabilities</th>
            <th class="px-2.5 py-2 min-w-[150px]">Verified Revenue</th>
            <th class="px-2.5 py-2 min-w-[160px]">ARR / Growth / Margin</th>
            <th class="px-2.5 py-2 min-w-[160px]">Defense / M&amp;A</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Rel.</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Map / Src</th>
          </tr></thead>
          <tbody>${blue.map(r => {
            const u = safeUrl(r.url);
            return `<tr class="cy-blue-row border-t border-[#1E1E24] hover:bg-[#121216] align-top">
              <td class="px-2.5 py-2 font-medium text-[#E8E8EC] whitespace-nowrap">${esc(r.name)}</td>
              <td class="px-2.5 py-2 font-mono text-[10px] text-[#5D7F9E] whitespace-nowrap">${esc(r.ticker)}</td>
              <td class="px-2.5 py-2 text-[#8E8E98] whitespace-nowrap">${esc(r.hq)}</td>
              <td class="px-2.5 py-2 text-[#E8E8EC] text-[11px]">${esc(r.capabilities)}</td>
              <td class="px-2.5 py-2 font-mono text-[10px] text-[#E8E8EC] tabular-nums">${esc(r.revenue || 'Private / Not disclosed')}</td>
              <td class="px-2.5 py-2 text-[#8E8E98] text-[11px]">${esc(r.metrics || 'Not disclosed')}</td>
              <td class="px-2.5 py-2 text-[#8E8E98] text-[11px]">${esc(r.defenseExposure)}</td>
              <td class="px-2.5 py-2 font-mono text-[10px] text-[#2F7D57]">${esc(r.reliability)}</td>
              <td class="px-2.5 py-2 whitespace-nowrap space-x-1.5">
                ${r.lat !== null && r.lon !== null ? `<button type="button" data-cy-map="blue" data-cy-id="${esc(r.id)}" class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] font-mono text-[9px] text-[#E8E8EC] hover:border-[#5D7F9E]">MAP →</button>` : ''}
                ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" class="font-mono text-[10px] underline text-[#5D7F9E]">SRC ↗</a>` : ''}
              </td>
            </tr>`;
          }).join('')}</tbody>
        </table>
      </div>
    </div>` : '';

  const redHtml = red.length ? `
    <div class="space-y-1.5">
      <div class="text-[10px] font-mono uppercase tracking-wider text-[#9E3A41] border-b border-[#1E1E24] pb-1">Red Hat — Sovereign Cyber Commands &amp; Authorized Red Teams (${red.length})</div>
      <div class="border border-[#1E1E24] bg-[#0D0D10] overflow-x-auto thin-scroll">
        <table class="w-full text-left text-xs">
          <thead><tr class="font-mono uppercase text-[10px] text-[#8E8E98]">
            <th class="px-2.5 py-2 whitespace-nowrap">Entity / Command</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Type</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Country / Region</th>
            <th class="px-2.5 py-2 min-w-[220px]">Public Mandate / Capabilities</th>
            <th class="px-2.5 py-2 min-w-[140px]">Parent / Oversight</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Rel.</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Map / Src</th>
          </tr></thead>
          <tbody>${red.map(r => {
            const u = safeUrl(r.url);
            return `<tr class="cy-red-row border-t border-[#1E1E24] hover:bg-[#121216] align-top">
              <td class="px-2.5 py-2 font-medium text-[#E8E8EC] min-w-[180px]">${esc(r.name)}</td>
              <td class="px-2.5 py-2 font-mono text-[10px] text-[#9E3A41] whitespace-nowrap">${esc(r.type)}</td>
              <td class="px-2.5 py-2 text-[#8E8E98] whitespace-nowrap">${esc(r.region)}</td>
              <td class="px-2.5 py-2 text-[#E8E8EC] text-[11px]">${esc(r.mandate)}</td>
              <td class="px-2.5 py-2 text-[#8E8E98] text-[11px]">${esc(r.oversight)}</td>
              <td class="px-2.5 py-2 font-mono text-[10px] text-[#2F7D57]">${esc(r.reliability)}</td>
              <td class="px-2.5 py-2 whitespace-nowrap space-x-1.5">
                ${r.lat !== null && r.lon !== null ? `<button type="button" data-cy-map="red" data-cy-id="${esc(r.id)}" class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] font-mono text-[9px] text-[#E8E8EC] hover:border-[#9E3A41]">MAP →</button>` : ''}
                ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" class="font-mono text-[10px] underline text-[#5D7F9E]">SRC ↗</a>` : ''}
              </td>
            </tr>`;
          }).join('')}</tbody>
        </table>
      </div>
    </div>` : '';

  const whiteHtml = white.length ? `
    <div class="space-y-1.5">
      <div class="text-[10px] font-mono uppercase tracking-wider text-[#2F7D57] border-b border-[#1E1E24] pb-1">White Hat — CERTs, Governance, Bug-Bounty &amp; Cyber Insurers (${white.length})</div>
      <div class="border border-[#1E1E24] bg-[#0D0D10] overflow-x-auto thin-scroll">
        <table class="w-full text-left text-xs">
          <thead><tr class="font-mono uppercase text-[10px] text-[#8E8E98]">
            <th class="px-2.5 py-2 whitespace-nowrap">Organization</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Type</th>
            <th class="px-2.5 py-2 whitespace-nowrap">HQ</th>
            <th class="px-2.5 py-2 min-w-[220px]">Scope / Role</th>
            <th class="px-2.5 py-2 min-w-[150px]">Program / Metrics</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Rel.</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Map / Src</th>
          </tr></thead>
          <tbody>${white.map(r => {
            const u = safeUrl(r.url);
            return `<tr class="cy-white-row border-t border-[#1E1E24] hover:bg-[#121216] align-top">
              <td class="px-2.5 py-2 font-medium text-[#E8E8EC] min-w-[180px]">${esc(r.name)}</td>
              <td class="px-2.5 py-2 font-mono text-[10px] text-[#2F7D57] whitespace-nowrap">${esc(r.type)}</td>
              <td class="px-2.5 py-2 text-[#8E8E98] whitespace-nowrap">${esc(r.hq)}</td>
              <td class="px-2.5 py-2 text-[#E8E8EC] text-[11px]">${esc(r.scope)}</td>
              <td class="px-2.5 py-2 text-[#8E8E98] text-[11px]">${esc(r.program || '—')}</td>
              <td class="px-2.5 py-2 font-mono text-[10px] text-[#2F7D57]">${esc(r.reliability)}</td>
              <td class="px-2.5 py-2 whitespace-nowrap space-x-1.5">
                ${r.lat !== null && r.lon !== null ? `<button type="button" data-cy-map="white" data-cy-id="${esc(r.id)}" class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] font-mono text-[9px] text-[#E8E8EC] hover:border-[#2F7D57]">MAP →</button>` : ''}
                ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" class="font-mono text-[10px] underline text-[#5D7F9E]">SRC ↗</a>` : ''}
              </td>
            </tr>`;
          }).join('')}</tbody>
        </table>
      </div>
    </div>` : '';

  const blackHtml = black.length ? `
    <div class="space-y-1.5">
      <div class="text-[10px] font-mono uppercase tracking-wider text-[#9E7A38] border-b border-[#1E1E24] pb-1">Black Hat — Publicly Attributed APTs &amp; RaaS Groups (${black.length})</div>
      <div class="border border-[#1E1E24] bg-[#0D0D10] overflow-x-auto thin-scroll">
        <table class="w-full text-left text-xs">
          <thead><tr class="font-mono uppercase text-[10px] text-[#8E8E98]">
            <th class="px-2.5 py-2 whitespace-nowrap">Actor / Group</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Category</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Attributed Origin</th>
            <th class="px-2.5 py-2 min-w-[190px]">Target Sectors / Theaters</th>
            <th class="px-2.5 py-2 whitespace-nowrap">APT Cross-Link</th>
            <th class="px-2.5 py-2 min-w-[140px]">Attribution Source</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Conf.</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Status</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Src</th>
          </tr></thead>
          <tbody>${black.map(r => {
            const u = safeUrl(r.url);
            return `<tr class="cy-black-row border-t border-[#1E1E24] hover:bg-[#121216] align-top">
              <td class="px-2.5 py-2 font-medium text-[#E8E8EC] whitespace-nowrap">${esc(r.name)}</td>
              <td class="px-2.5 py-2 font-mono text-[10px] text-[#9E7A38] whitespace-nowrap">${esc(r.category)}</td>
              <td class="px-2.5 py-2 text-[#8E8E98] whitespace-nowrap">${esc(r.origin)}</td>
              <td class="px-2.5 py-2 text-[#E8E8EC] text-[11px]">${esc(r.targets)}</td>
              <td class="px-2.5 py-2 font-mono text-[10px] text-[#5E5E68] whitespace-nowrap">${esc(r.crossLink)}</td>
              <td class="px-2.5 py-2 text-[#8E8E98] text-[11px]">${esc(r.attributionSource)}</td>
              <td class="px-2.5 py-2 font-mono text-[10px] text-[#2F7D57] whitespace-nowrap">${esc(r.confidence)}</td>
              <td class="px-2.5 py-2 font-mono text-[10px] text-[#E8E8EC] whitespace-nowrap">${esc(r.status)}</td>
              <td class="px-2.5 py-2 whitespace-nowrap">${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" class="font-mono text-[10px] underline text-[#5D7F9E]">SRC ↗</a>` : '—'}</td>
            </tr>`;
          }).join('')}</tbody>
        </table>
      </div>
    </div>` : '';

  el.innerHTML = `
    <div class="space-y-3">
      <div class="border border-[#1E1E24] bg-[#08080A] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="text-xs font-semibold uppercase tracking-wider text-[#E8E8EC]">Threats &amp; Cyber — Operations &amp; Threat Ecosystem</h2>
          <p class="text-[10px] font-mono text-[#8E8E98]">Blue Hat Commercial Defenders, Red Hat Commands, White Hat CERTs/Insurers &amp; Black Hat Attributed Actors (No Synthetic Attack Arcs)</p>
        </div>
        <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] font-mono text-[10px] text-[#5D7F9E]">${mode === 'incidents' ? `${incAll.length} INCIDENTS` : mode === 'cisa' ? `${feedsAll.length + advAll.length} ITEMS` : `${blue.length+red.length+white.length+black.length} / ${total} SHOWN`}</span>
      </div>
      ${(mode === 'all' || mode === 'ecosystem') ? `<div class="grid grid-cols-2 sm:grid-cols-6 gap-2 font-mono">
        <div class="border border-[#1E1E24] bg-[#0D0D10] p-2"><div class="text-[9px] uppercase text-[#5E5E68]">Total</div><div class="text-base font-semibold text-[#E8E8EC] tabular-nums">${total}</div></div>
        <div class="border border-[#1E1E24] bg-[#0D0D10] p-2"><div class="text-[9px] uppercase text-[#5E5E68]">Blue Hat</div><div class="text-base font-semibold text-[#5D7F9E] tabular-nums">${blueAll.length}</div></div>
        <div class="border border-[#1E1E24] bg-[#0D0D10] p-2"><div class="text-[9px] uppercase text-[#5E5E68]">Red Hat</div><div class="text-base font-semibold text-[#9E3A41] tabular-nums">${redAll.length}</div></div>
        <div class="border border-[#1E1E24] bg-[#0D0D10] p-2"><div class="text-[9px] uppercase text-[#5E5E68]">White Hat</div><div class="text-base font-semibold text-[#2F7D57] tabular-nums">${whiteAll.length}</div></div>
        <div class="border border-[#1E1E24] bg-[#0D0D10] p-2"><div class="text-[9px] uppercase text-[#5E5E68]">Black Hat</div><div class="text-base font-semibold text-[#9E7A38] tabular-nums">${blackAll.length}</div></div>
        <div class="border border-[#1E1E24] bg-[#0D0D10] p-2"><div class="text-[9px] uppercase text-[#5E5E68]">Geo-Mapped</div><div class="text-base font-semibold text-[#E8E8EC] tabular-nums">${geoTotal}</div></div>
      </div>
      <div class="flex flex-wrap items-center gap-2 border border-[#1E1E24] bg-[#08080A] px-2.5 py-2">
        <div class="flex flex-wrap items-center gap-1">
          ${hatBtn('All', 'All', '#E8E8EC')}
          ${hatBtn('Blue', 'Blue', '#5D7F9E')}
          ${hatBtn('Red', 'Red', '#9E3A41')}
          ${hatBtn('White', 'White', '#2F7D57')}
          ${hatBtn('Black', 'Black', '#9E7A38')}
        </div>
        <input id="cy-search" type="text" value="${esc(state.cyberSearch || '')}" placeholder="Filter vendor, command, CERT, APT, ticker…" class="px-2.5 py-1.5 text-xs font-mono flex-1 min-w-[200px]" />
      </div>` : ''}
      ${(mode === 'all' || mode === 'ecosystem') ? `${threatDossiersHtml}${blueHtml}${redHtml}${whiteHtml}${blackHtml}` : ''}
      ${((mode === 'all' || mode === 'incidents') && incAll.length) ? `
        <div class="space-y-1.5 pt-2">
          <div class="text-[10px] font-mono uppercase tracking-wider text-[#9E3A41] border-b border-[#1E1E24] pb-1">Section 5 — 2026 Critical Infrastructure &amp; Government Cyber Incidents (${incAll.length})</div>
          <div class="border border-[#1E1E24] bg-[#0D0D10] overflow-x-auto thin-scroll">
            <table class="w-full text-left text-xs">
              <thead><tr class="font-mono uppercase text-[10px] text-[#8E8E98]">
                <th class="px-2.5 py-2 whitespace-nowrap">Incident</th>
                <th class="px-2.5 py-2 whitespace-nowrap">Date</th>
                <th class="px-2.5 py-2 min-w-[210px]">Title &amp; Impact</th>
                <th class="px-2.5 py-2 whitespace-nowrap">Sector(s)</th>
                <th class="px-2.5 py-2 min-w-[140px]">Attributed Actor</th>
                <th class="px-2.5 py-2 whitespace-nowrap">Conflict Tier</th>
                <th class="px-2.5 py-2 whitespace-nowrap">Evidence Grade</th>
                <th class="px-2.5 py-2 whitespace-nowrap">Src</th>
              </tr></thead>
              <tbody>${incAll.map(inc => {
                const u = safeUrl(inc.url);
                return `<tr class="cy-inc-row border-t border-[#1E1E24] hover:bg-[#121216] align-top">
                  <td class="px-2.5 py-2 font-mono text-[10px] text-[#9E3A41] whitespace-nowrap">${esc(inc.id)}</td>
                  <td class="px-2.5 py-2 font-mono text-[10px] text-[#8E8E98] whitespace-nowrap">${esc(inc.date)}</td>
                  <td class="px-2.5 py-2 text-[#E8E8EC] text-[11px]">${esc(inc.title)}</td>
                  <td class="px-2.5 py-2 text-[#8E8E98] text-[11px]">${esc(inc.sectors)}</td>
                  <td class="px-2.5 py-2 text-[#9E7A38] text-[11px]">${esc(inc.actor)}</td>
                  <td class="px-2.5 py-2 whitespace-nowrap"><span class="sc-badge tx-ct">${esc(inc.conflictTier || '—')}</span></td>
                  <td class="px-2.5 py-2 whitespace-nowrap"><span class="sc-badge tx-eg">${esc(inc.evidenceGrade || '—')}</span></td>
                  <td class="px-2.5 py-2 whitespace-nowrap">${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" class="font-mono text-[10px] underline text-[#5D7F9E]">SRC ↗</a>` : '—'}</td>
                </tr>`;
              }).join('')}</tbody>
            </table>
          </div>
        </div>` : ''}
      ${((mode === 'all' || mode === 'cisa') && (feedsAll.length || advAll.length)) ? `
        <div class="space-y-2 pt-2">
          <div class="text-[10px] font-mono uppercase tracking-wider text-[#5D7F9E] border-b border-[#1E1E24] pb-1">Section 6 — Consolidated CISA / CVE / ICSA Advisories &amp; Live Portals (${feedsAll.length + advAll.length})</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            ${feedsAll.map(f => {
              const u = safeUrl(f.url);
              return `<a href="${esc(u || '#')}" target="_blank" rel="noopener noreferrer" class="border border-[#1E1E24] bg-[#0D0D10] hover:border-[#5D7F9E] p-2.5 block">
                <div class="font-mono text-[9px] uppercase text-[#2F7D57]">${esc(f.format)}</div>
                <div class="text-xs font-medium text-[#E8E8EC] mt-0.5">${esc(f.name)}</div>
                <div class="text-[10px] text-[#8E8E98] mt-1 leading-snug">${esc(f.tracks)}</div>
              </a>`;
            }).join('')}
          </div>
          <div class="border border-[#1E1E24] bg-[#0D0D10] overflow-x-auto thin-scroll">
            <table class="w-full text-left text-xs">
              <thead><tr class="font-mono uppercase text-[10px] text-[#8E8E98]">
                <th class="px-2.5 py-2 whitespace-nowrap">Date</th>
                <th class="px-2.5 py-2 whitespace-nowrap">Advisory / CVE</th>
                <th class="px-2.5 py-2 min-w-[200px]">Title / Target System</th>
                <th class="px-2.5 py-2 min-w-[140px]">Attribution</th>
                <th class="px-2.5 py-2 min-w-[150px]">Sector Relevance</th>
                <th class="px-2.5 py-2 whitespace-nowrap">Link</th>
              </tr></thead>
              <tbody>${advAll.map(a => {
                const u = safeUrl(a.url);
                return `<tr class="cy-adv-row border-t border-[#1E1E24] hover:bg-[#121216] align-top">
                  <td class="px-2.5 py-2 font-mono text-[10px] text-[#8E8E98] whitespace-nowrap">${esc(a.date)}</td>
                  <td class="px-2.5 py-2 font-mono text-[10px] text-[#9E7A38] whitespace-nowrap">${esc(a.id)}</td>
                  <td class="px-2.5 py-2 text-[#E8E8EC] text-[11px]">${esc(a.title)}</td>
                  <td class="px-2.5 py-2 text-[#8E8E98] text-[11px]">${esc(a.attribution)}</td>
                  <td class="px-2.5 py-2 text-[#8E8E98] text-[11px]">${esc(a.relevance)}</td>
                  <td class="px-2.5 py-2 whitespace-nowrap">${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" class="font-mono text-[10px] underline text-[#5D7F9E]">OPEN ↗</a>` : '—'}</td>
                </tr>`;
              }).join('')}</tbody>
            </table>
          </div>
          ${linkAll.length ? `<div class="border border-[#1E1E24] bg-[#08080A] p-2 flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
            <span class="text-[#8E8E98] uppercase mr-1">Linked Threat Vectors:</span>
            ${linkAll.map(v => `<span class="sc-badge sc-meta-tag">${esc(v.id)} · ${esc(v.conflictTier)} · ${esc(v.evidenceGrade)}</span>`).join('')}
          </div>` : ''}
        </div>` : ''}
    </div>
  `;

  el.querySelectorAll('.cy-hat-btn').forEach(btn => btn.addEventListener('click', () => {
    state.cyberHat = btn.dataset.cyHat;
    renderCyber(targetId, mode);
  }));
  el.querySelector('#cy-search')?.addEventListener('input', e => {
    state.cyberSearch = e.target.value;
    renderCyber(targetId, mode);
    const inp = el.querySelector('#cy-search');
    if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  });
  el.querySelectorAll('[data-cy-map]').forEach(btn => btn.addEventListener('click', () => {
    if (window.__gtraxFocusCyberOnMap) window.__gtraxFocusCyberOnMap(btn.dataset.cyMap, btn.dataset.cyId);
  }));
}

// =============================================================================
// GTRAX v2.19 — TAB 24: GOV GRANTS, ROBOTICS & ACADEMIC NEXUS (73 rows, 52 geo)
// =============================================================================
export function renderNexus() {
  const el = document.getElementById('tab-nexus');
  if (!el || !state.data) return;
  const gAll = state.data.grants || [];
  const rAll = state.data.robotics || [];
  const pAll = state.data.researchPartners || [];
  const total = gAll.length + rAll.length + pAll.length;
  const geoTotal = [...rAll, ...pAll].filter(x => typeof x.lat === 'number' && typeof x.lon === 'number').length;

  const sec = state.nexusSec || 'All';
  const q = (state.nexusSearch || '').toLowerCase().trim();
  const matchQ = (arr, fields) => arr.filter(r => !q || fields.map(f => r[f] || '').join(' ').toLowerCase().includes(q));

  const gr = (sec === 'All' || sec === 'Grants') ? matchQ(gAll, ['name', 'agency', 'mechanism', 'domains', 'awardRange', 'status', 'eligibility']) : [];
  const rb = (sec === 'All' || sec === 'Robotics') ? matchQ(rAll, ['name', 'hq', 'ticker', 'domain', 'agency', 'contract', 'status']) : [];
  const rp = (sec === 'All' || sec === 'Academic') ? matchQ(pAll, ['name', 'classification', 'region', 'agency', 'programs', 'funding', 'domains', 'crossLink']) : [];

  const secBtn = (k, lbl, col) => `<button type="button" data-nx-sec="${k}" class="nx-sec-btn px-2.5 py-1 border font-mono text-[10px] uppercase ${sec === k ? `border-[${col}] bg-[#121216] text-[#E8E8EC]` : 'border-[#2A2A32] bg-[#0D0D10] text-[#8E8E98] hover:text-[#E8E8EC]'}">${lbl}</button>`;

  const grHtml = gr.length ? `
    <div class="space-y-1.5">
      <div class="text-[10px] font-mono uppercase tracking-wider text-[#2F7D57] border-b border-[#1E1E24] pb-1">Gov Grants, SBIR/STTR, BAA/CSO-OTA &amp; Live Portals (${gr.length})</div>
      <div class="border border-[#1E1E24] bg-[#0D0D10] overflow-x-auto thin-scroll">
        <table class="w-full text-left text-xs">
          <thead><tr class="font-mono uppercase text-[10px] text-[#8E8E98]">
            <th class="px-2.5 py-2 whitespace-nowrap">Program / Portal</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Agency / Country</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Mechanism</th>
            <th class="px-2.5 py-2 min-w-[180px]">Focus Domains</th>
            <th class="px-2.5 py-2 min-w-[180px]">Award Range / Budget</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Status / Window</th>
            <th class="px-2.5 py-2 min-w-[150px]">Eligibility</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Rel.</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Portal</th>
          </tr></thead>
          <tbody>${gr.map(r => {
            const u = safeUrl(r.url);
            return `<tr class="nx-grant-row border-t border-[#1E1E24] hover:bg-[#121216] align-top">
              <td class="px-2.5 py-2 font-medium text-[#E8E8EC] min-w-[180px]">${esc(r.name)}</td>
              <td class="px-2.5 py-2 text-[#8E8E98] whitespace-nowrap">${esc(r.agency)}</td>
              <td class="px-2.5 py-2 font-mono text-[10px] text-[#2F7D57] whitespace-nowrap">${esc(r.mechanism)}</td>
              <td class="px-2.5 py-2 text-[#E8E8EC] text-[11px]">${esc(r.domains)}</td>
              <td class="px-2.5 py-2 text-[#8E8E98] text-[11px]">${esc(r.awardRange || 'See live portal')}</td>
              <td class="px-2.5 py-2 font-mono text-[10px] text-[#E8E8EC] whitespace-nowrap">${esc(r.status)}</td>
              <td class="px-2.5 py-2 text-[#8E8E98] text-[11px]">${esc(r.eligibility)}</td>
              <td class="px-2.5 py-2 font-mono text-[10px] text-[#2F7D57]">${esc(r.reliability)}</td>
              <td class="px-2.5 py-2 whitespace-nowrap">${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" class="font-mono text-[10px] underline text-[#5D7F9E]">OPEN ↗</a>` : '—'}</td>
            </tr>`;
          }).join('')}</tbody>
        </table>
      </div>
    </div>` : '';

  const rbHtml = rb.length ? `
    <div class="space-y-1.5">
      <div class="text-[10px] font-mono uppercase tracking-wider text-[#9E7A38] border-b border-[#1E1E24] pb-1">Tech &amp; Robotics Companies w/ Active NatSec Contracts (${rb.length})</div>
      <div class="border border-[#1E1E24] bg-[#0D0D10] overflow-x-auto thin-scroll">
        <table class="w-full text-left text-xs">
          <thead><tr class="font-mono uppercase text-[10px] text-[#8E8E98]">
            <th class="px-2.5 py-2 whitespace-nowrap">Company</th>
            <th class="px-2.5 py-2 whitespace-nowrap">HQ &amp; Region</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Ticker / Own.</th>
            <th class="px-2.5 py-2 min-w-[160px]">Domain / Capability</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Sponsor</th>
            <th class="px-2.5 py-2 min-w-[200px]">Active Contract / OTA</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Status</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Rel.</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Map / Src</th>
          </tr></thead>
          <tbody>${rb.map(r => {
            const u = safeUrl(r.url);
            return `<tr class="nx-rob-row border-t border-[#1E1E24] hover:bg-[#121216] align-top">
              <td class="px-2.5 py-2 font-medium text-[#E8E8EC] whitespace-nowrap">${esc(r.name)}</td>
              <td class="px-2.5 py-2 text-[#8E8E98] whitespace-nowrap">${esc(r.hq)}</td>
              <td class="px-2.5 py-2 font-mono text-[10px] text-[#9E7A38] whitespace-nowrap">${esc(r.ticker || 'Private / Not disclosed')}</td>
              <td class="px-2.5 py-2 text-[#E8E8EC] text-[11px]">${esc(r.domain)}</td>
              <td class="px-2.5 py-2 text-[#8E8E98] text-[11px] whitespace-nowrap">${esc(r.agency)}</td>
              <td class="px-2.5 py-2 text-[#E8E8EC] text-[11px]">${esc(r.contract)}</td>
              <td class="px-2.5 py-2 font-mono text-[10px] text-[#2F7D57] whitespace-nowrap">${esc(r.status)}</td>
              <td class="px-2.5 py-2 font-mono text-[10px] text-[#2F7D57]">${esc(r.reliability)}</td>
              <td class="px-2.5 py-2 whitespace-nowrap space-x-1.5">
                ${r.lat !== null && r.lon !== null ? `<button type="button" data-nx-map="robotics" data-nx-id="${esc(r.id)}" class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] font-mono text-[9px] text-[#E8E8EC] hover:border-[#9E7A38]">MAP →</button>` : ''}
                ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" class="font-mono text-[10px] underline text-[#5D7F9E]">SRC ↗</a>` : ''}
              </td>
            </tr>`;
          }).join('')}</tbody>
        </table>
      </div>
    </div>` : '';

  const rpHtml = rp.length ? `
    <div class="space-y-1.5">
      <div class="text-[10px] font-mono uppercase tracking-wider text-[#5D7F9E] border-b border-[#1E1E24] pb-1">FFRDCs, UARCs, IC CAE &amp; Allied Defense Research Hubs (${rp.length})</div>
      <div class="border border-[#1E1E24] bg-[#0D0D10] overflow-x-auto thin-scroll">
        <table class="w-full text-left text-xs">
          <thead><tr class="font-mono uppercase text-[10px] text-[#8E8E98]">
            <th class="px-2.5 py-2 whitespace-nowrap">Institution / Lab</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Class</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Location</th>
            <th class="px-2.5 py-2 min-w-[140px]">Sponsor(s)</th>
            <th class="px-2.5 py-2 min-w-[150px]">Programs</th>
            <th class="px-2.5 py-2 min-w-[150px]">Funding / Scale</th>
            <th class="px-2.5 py-2 min-w-[170px]">Research Domains</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Academia Link</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Rel.</th>
            <th class="px-2.5 py-2 whitespace-nowrap">Map / Src</th>
          </tr></thead>
          <tbody>${rp.map(r => {
            const u = safeUrl(r.url);
            return `<tr class="nx-res-row border-t border-[#1E1E24] hover:bg-[#121216] align-top">
              <td class="px-2.5 py-2 font-medium text-[#E8E8EC] min-w-[180px]">${esc(r.name)}</td>
              <td class="px-2.5 py-2 font-mono text-[10px] text-[#5D7F9E] whitespace-nowrap">${esc(r.classification)}</td>
              <td class="px-2.5 py-2 text-[#8E8E98] whitespace-nowrap">${esc(r.region)}</td>
              <td class="px-2.5 py-2 text-[#8E8E98] text-[11px]">${esc(r.agency)}</td>
              <td class="px-2.5 py-2 text-[#E8E8EC] text-[11px]">${esc(r.programs)}</td>
              <td class="px-2.5 py-2 text-[#8E8E98] text-[11px]">${esc(r.funding || 'See live portal')}</td>
              <td class="px-2.5 py-2 text-[#E8E8EC] text-[11px]">${esc(r.domains)}</td>
              <td class="px-2.5 py-2 font-mono text-[10px] text-[#5E5E68] whitespace-nowrap">${esc(r.crossLink)}</td>
              <td class="px-2.5 py-2 font-mono text-[10px] text-[#2F7D57]">${esc(r.reliability)}</td>
              <td class="px-2.5 py-2 whitespace-nowrap space-x-1.5">
                ${r.lat !== null && r.lon !== null ? `<button type="button" data-nx-map="academic" data-nx-id="${esc(r.id)}" class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] font-mono text-[9px] text-[#E8E8EC] hover:border-[#5D7F9E]">MAP →</button>` : ''}
                ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" class="font-mono text-[10px] underline text-[#5D7F9E]">SRC ↗</a>` : ''}
              </td>
            </tr>`;
          }).join('')}</tbody>
        </table>
      </div>
    </div>` : '';

  el.innerHTML = `
    <div class="space-y-3">
      <div class="border border-[#1E1E24] bg-[#08080A] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="text-xs font-semibold uppercase tracking-wider text-[#E8E8EC]">Gov Grants, Robotics &amp; Academic Nexus</h2>
          <p class="text-[10px] font-mono text-[#8E8E98]">SBIR/STTR &amp; BAA/OTA Portals, Active NatSec Robotics/Tech Contractors, FFRDCs, UARCs, IC CAE &amp; Allied Labs</p>
        </div>
        <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] font-mono text-[10px] text-[#9E7A38]">${gr.length+rb.length+rp.length} / ${total} SHOWN</span>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-5 gap-2 font-mono">
        <div class="border border-[#1E1E24] bg-[#0D0D10] p-2"><div class="text-[9px] uppercase text-[#5E5E68]">Total</div><div class="text-base font-semibold text-[#E8E8EC] tabular-nums">${total}</div></div>
        <div class="border border-[#1E1E24] bg-[#0D0D10] p-2"><div class="text-[9px] uppercase text-[#5E5E68]">Grants &amp; Portals</div><div class="text-base font-semibold text-[#2F7D57] tabular-nums">${gAll.length}</div></div>
        <div class="border border-[#1E1E24] bg-[#0D0D10] p-2"><div class="text-[9px] uppercase text-[#5E5E68]">Robotics &amp; Tech</div><div class="text-base font-semibold text-[#9E7A38] tabular-nums">${rAll.length}</div></div>
        <div class="border border-[#1E1E24] bg-[#0D0D10] p-2"><div class="text-[9px] uppercase text-[#5E5E68]">Academic / Labs</div><div class="text-base font-semibold text-[#5D7F9E] tabular-nums">${pAll.length}</div></div>
        <div class="border border-[#1E1E24] bg-[#0D0D10] p-2"><div class="text-[9px] uppercase text-[#5E5E68]">Geo-Mapped</div><div class="text-base font-semibold text-[#E8E8EC] tabular-nums">${geoTotal}</div></div>
      </div>
      <div class="flex flex-wrap items-center gap-2 border border-[#1E1E24] bg-[#08080A] px-2.5 py-2">
        <div class="flex flex-wrap items-center gap-1">
          ${secBtn('All', 'All', '#E8E8EC')}
          ${secBtn('Grants', 'Grants', '#2F7D57')}
          ${secBtn('Robotics', 'Robotics', '#9E7A38')}
          ${secBtn('Academic', 'Academic', '#5D7F9E')}
        </div>
        <input id="nx-search" type="text" value="${esc(state.nexusSearch || '')}" placeholder="Filter grant, portal, robotics vendor, FFRDC, UARC…" class="px-2.5 py-1.5 text-xs font-mono flex-1 min-w-[200px]" />
      </div>
      ${grHtml}${rbHtml}${rpHtml}
    </div>
  `;

  el.querySelectorAll('.nx-sec-btn').forEach(btn => btn.addEventListener('click', () => {
    state.nexusSec = btn.dataset.nxSec;
    renderNexus();
  }));
  el.querySelector('#nx-search')?.addEventListener('input', e => {
    state.nexusSearch = e.target.value;
    renderNexus();
    const inp = el.querySelector('#nx-search');
    if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  });
  el.querySelectorAll('[data-nx-map]').forEach(btn => btn.addEventListener('click', () => {
    if (window.__gtraxFocusNexusOnMap) window.__gtraxFocusNexusOnMap(btn.dataset.nxMap, btn.dataset.nxId);
  }));
}


// =========================================================================
// GTRAX v2.19 — Tab 25: Executive Brief (PDB) — Living Daily OSINT Edition
// =========================================================================
function pdbDispBadge(disp) {
  const d = String(disp || '').trim();
  let cls = 'border-[#2A2A32] bg-[#0D0D10] text-[#8E8E98]';
  if (/carried over/i.test(d)) cls = 'border-[#5D7F9E] bg-[#0E161E] text-[#9EB8D4]';
  else if (/adjusted/i.test(d)) cls = 'border-[#9E7A38] bg-[#1A150B] text-[#C2994A]';
  else if (/corrected/i.test(d)) cls = 'border-[#5D7F9E] bg-[#121822] text-[#E8E8EC]';
  else if (/escalated/i.test(d)) cls = 'border-[#9E3A41] bg-[#1A0D0E] text-[#E08A90]';
  else if (/closed|superseded/i.test(d)) cls = 'border-[#2A2A32] bg-[#08080A] text-[#5E5E68]';
  return `<span class="inline-block px-1.5 py-0.5 border font-mono text-[9px] uppercase tracking-wider whitespace-nowrap ${cls}">${esc(d || 'Baseline')}</span>`;
}

function pdbPriorityBadge(pri) {
  const p = String(pri || '').trim();
  const isCrit = /critical/i.test(p);
  const cls = isCrit
    ? 'border-[#9E3A41] bg-[#1A0D0E] text-[#E08A90]'
    : 'border-[#9E7A38] bg-[#1A150B] text-[#C2994A]';
  return `<span class="inline-block px-1.5 py-0.5 border font-mono text-[10px] font-semibold uppercase whitespace-nowrap ${cls}">${esc(p)}</span>`;
}

function pdbFormatSources(raw) {
  const txt = String(raw || '').trim();
  if (!txt) return '<span class="text-[#5E5E68]">—</span>';
  const urls = txt.match(/https?:\/\/[^\s|)]+/g) || [];
  if (!urls.length) return `<span class="text-[#8E8E98]">${esc(txt)}</span>`;
  const links = urls.map((u, idx) => {
    const cleanUrl = safeUrl(u.replace(/[.,;]+$/, ''));
    if (!cleanUrl) return '';
    let label = `SRC ${idx + 1} ↗`;
    try {
      const host = new URL(cleanUrl).hostname.replace(/^www\./, '');
      label = `${host} ↗`;
    } catch {}
    return `<a href="${esc(cleanUrl)}" target="_blank" rel="noopener noreferrer" class="underline text-[#5D7F9E] hover:text-[#E8E8EC] font-mono text-[10px] whitespace-nowrap">${esc(label)}</a>`;
  }).filter(Boolean).join(' <span class="text-[#5E5E68]">·</span> ');
  return links || `<span class="text-[#8E8E98]">${esc(txt)}</span>`;
}

export function renderPdb() {
  const el = document.getElementById('tab-pdb');
  if (!el || !state.data) return;

  const pm = state.data.pdbMeta || {};
  const delta = state.data.pdbDelta || [];
  const bluf = state.data.pdbBluf || [];
  const principals = state.data.adminPrincipals || [];
  const domains = state.data.pdbDomains || [];
  const activeLens = (state.lens || 'all').toLowerCase();
  const coas = (state.data.pdbCoas || []).map(c => ({
    ...c,
    _lensMatch: activeLens === 'all' ? 1 : (String(c.stakeholder || '').toLowerCase().includes(activeLens) ? 2 : 0)
  })).sort((a, b) => b._lensMatch - a._lensMatch);
  const watch = state.data.pdbWatchlist || [];

  const edId = pm.editionId || 'LIVE';
  const dtg = pm.dtg || state.data.meta?.lastSyncedDtg || state.data.meta?.dtg || '—';
  const priLvl = pm.priorityLevel || 'ELEVATED';
  const critCount = (pm.openCriticalCatalysts !== undefined && pm.openCriticalCatalysts !== '') ? pm.openCriticalCatalysts : (state.data.catalysts || []).length;
  const openFc = (pm.openForecasts !== undefined && pm.openForecasts !== '') ? pm.openForecasts : (state.data.forecasts || []).length;

  el.innerHTML = `
    <div class="space-y-3">
      <!-- Top Unclassified OSINT Disclaimer & Living-Edition Banner -->
      <div class="border border-[#9E7A38] bg-[#141008] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div class="font-mono text-[10px] tracking-[0.06em] uppercase text-[#C2994A] font-semibold">
          UNCLASSIFIED // OSINT ONLY — NOT OFFICIAL INTELLIGENCE
        </div>
        <span class="px-2 py-0.5 border border-[#5D7F9E] bg-[#0E161E] font-mono text-[9px] uppercase tracking-[0.08em] text-[#E8E8EC]">
          WIPED &amp; RECONCILED DAILY
        </span>
      </div>

      <!-- KPI Strip -->
      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
        <div class="bg-[#0D0D10] border border-[#1E1E24] p-2.5">
          <div class="text-[9px] font-mono uppercase tracking-wider text-[#5E5E68]">Edition ID</div>
          <div class="text-xs font-mono font-semibold text-[#E8E8EC] mt-0.5 tabular-nums">${esc(edId)}</div>
        </div>
        <div class="bg-[#0D0D10] border border-[#1E1E24] p-2.5">
          <div class="text-[9px] font-mono uppercase tracking-wider text-[#5E5E68]">DTG (UTC)</div>
          <div class="text-xs font-mono font-semibold text-[#E8E8EC] mt-0.5 tabular-nums">${esc(dtg)}</div>
        </div>
        <div class="bg-[#0D0D10] border border-[#1E1E24] p-2.5">
          <div class="text-[9px] font-mono uppercase tracking-wider text-[#5E5E68]">Priority Level</div>
          <div class="text-xs font-mono font-semibold text-[#C2994A] mt-0.5">${esc(priLvl)}</div>
        </div>
        <div class="bg-[#0D0D10] border border-[#1E1E24] p-2.5">
          <div class="text-[9px] font-mono uppercase tracking-wider text-[#5E5E68]">Open Critical Catalysts</div>
          <div class="text-sm font-mono font-semibold text-[#E08A90] mt-0.5 tabular-nums">${esc(String(critCount))}</div>
        </div>
        <div class="bg-[#0D0D10] border border-[#1E1E24] p-2.5">
          <div class="text-[9px] font-mono uppercase tracking-wider text-[#5E5E68]">Open Forecasts</div>
          <div class="text-sm font-mono font-semibold text-[#5D7F9E] mt-0.5 tabular-nums">${esc(String(openFc))}</div>
        </div>
      </div>

      <!-- Prior Edition Delta -->
      <div class="bg-[#0D0D10] border border-[#1E1E24]">
        <div class="px-3 py-2 border-b border-[#1E1E24] bg-[#08080A] flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#E8E8EC]">Prior Edition Delta — Corrections, Adjustments &amp; Carryovers</h2>
          <span class="font-mono text-[9px] text-[#5E5E68]">${delta.length} ${delta.length === 1 ? 'RECORD' : 'RECORDS'}</span>
        </div>
        <div class="overflow-x-auto thin-scroll">
          <table class="w-full text-left text-[11px]">
            <thead>
              <tr class="uppercase font-mono text-[10px]">
                <th class="px-2.5 py-2 min-w-[140px]">Item / Signal</th>
                <th class="px-2.5 py-2">Disposition</th>
                <th class="px-2.5 py-2 min-w-[160px]">Prior Assessment</th>
                <th class="px-2.5 py-2 min-w-[200px]">Updated Operational Picture</th>
                <th class="px-2.5 py-2 min-w-[140px]">Reason / Ref</th>
                <th class="px-2.5 py-2 whitespace-nowrap">DTG</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#1E1E24]">
              ${delta.map(d => `
                <tr>
                  <td class="px-2.5 py-2 font-medium text-[#E8E8EC]">${esc(d.item)}<div class="text-[9px] font-mono text-[#5E5E68] mt-0.5">${esc(d.priorRef)}</div></td>
                  <td class="px-2.5 py-2">${pdbDispBadge(d.disposition)}</td>
                  <td class="px-2.5 py-2 text-[#8E8E98]">${esc(d.priorAssessment)}</td>
                  <td class="px-2.5 py-2 text-[#E8E8EC]">${esc(d.updatedPicture)}</td>
                  <td class="px-2.5 py-2 font-mono text-[10px] text-[#8E8E98]">${esc(d.reason)}</td>
                  <td class="px-2.5 py-2 font-mono text-[10px] text-[#8E8E98] whitespace-nowrap tabular-nums">${esc(d.dtgUpdated)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Section 1: BLUF (Top 4 Strategic Priorities) -->
      <div class="bg-[#0D0D10] border border-[#1E1E24]">
        <div class="px-3 py-2 border-b border-[#1E1E24] bg-[#08080A] flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#E8E8EC]">Section 1 — BLUF (Top ${bluf.length} Strategic Priorities)</h2>
          <span class="font-mono text-[9px] text-[#5E5E68]">VERIFIED AS OF ${esc(dtg)}</span>
        </div>
        <div class="divide-y divide-[#1E1E24]">
          ${bluf.map(b => `
            <div class="p-3 space-y-1.5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap items-center gap-2">
                  ${pdbPriorityBadge(b.priority)}
                  <span class="font-mono text-[10px] text-[#5D7F9E] uppercase">${esc(b.domain)}</span>
                </div>
                <span class="font-mono text-[10px] text-[#5E5E68] tabular-nums">${esc(b.dtg)}</span>
              </div>
              <div class="text-xs font-medium text-[#E8E8EC] leading-snug">${esc(b.headline)}</div>
              <div class="text-[11px] text-[#8E8E98] leading-snug">${esc(b.impact)}</div>
              <div class="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono pt-0.5">
                <span class="text-[#54A47D]">CONF: ${esc(b.confidence)}</span>
                <span class="text-[#5E5E68]">${esc(b.sourceRef)}</span>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Section 2: Administration Principals — Moves, Decisions & Policy Signals -->
      ${principals.length ? `
      <div class="bg-[#0D0D10] border border-[#1E1E24]">
        <div class="px-3 py-2 border-b border-[#1E1E24] bg-[#08080A] space-y-1">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#E8E8EC]">Section 2 — Administration Principals — Moves, Decisions &amp; Policy Signals (${principals.length})</h2>
            <span class="font-mono text-[9px] text-[#5E5E68]">NEUTRAL // NON-PARTISAN // NO RATINGS</span>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-2 text-[10px]">
            <span class="px-1.5 py-0.5 border border-[#5D7F9E]/50 bg-[#1B1D29] font-mono text-[#A9B4DF]">Last-Known Official Public Activity · Auto-refreshed via clear-net mentions</span>
            <span class="font-mono text-[#5E5E68]">Official/public events only (readouts, summits, travel, testimony, press briefings) — zero private/personal tracking</span>
          </div>
        </div>
        <div class="overflow-x-auto thin-scroll">
          <table class="w-full text-left text-[11px]">
            <thead>
              <tr class="uppercase font-mono text-[10px]">
                <th class="px-2.5 py-2 min-w-[170px]">Principal / Role</th>
                <th class="px-2.5 py-2 min-w-[140px]">Date &amp; Category</th>
                <th class="px-2.5 py-2 min-w-[280px]">Observable Action / Public Statement / Shift</th>
                <th class="px-2.5 py-2 min-w-[160px]">Primary Public Source</th>
                <th class="px-2.5 py-2 min-w-[130px]">Evidence Grade</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#1E1E24]">
              ${principals.map(p => `
                <tr class="align-top hover:bg-[#121216]">
                  <td class="px-2.5 py-2 font-medium text-[#E8E8EC]">${esc(p.principal)}</td>
                  <td class="px-2.5 py-2 font-mono text-[10px] text-[#5D7F9E]">${esc(p.dateCategory)}</td>
                  <td class="px-2.5 py-2 text-[#E8E8EC] leading-snug">${esc(p.observation)}</td>
                  <td class="px-2.5 py-2 text-[10px]">${pdbFormatSources(p.source)}</td>
                  <td class="px-2.5 py-2"><span class="sc-badge tx-eg">${esc(p.evidenceGrade || 'Documented')}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>` : ''}

      <!-- Section 3: Domain Briefs (6) -->
      <div class="bg-[#0D0D10] border border-[#1E1E24]">
        <div class="px-3 py-2 border-b border-[#1E1E24] bg-[#08080A] flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#E8E8EC]">Section 3 — Domain Briefs (${domains.length})</h2>
          <span class="font-mono text-[9px] text-[#5E5E68]">OPERATIONAL &amp; MARKET POSTURE</span>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-px bg-[#1E1E24]">
          ${domains.map(dm => `
            <div class="bg-[#0D0D10] p-3 space-y-1.5">
              <div class="text-[11px] font-semibold uppercase tracking-wide text-[#E8E8EC] border-b border-[#1E1E24] pb-1">${esc(dm.domain)}</div>
              <div class="text-[11px] text-[#E8E8EC] leading-snug">${esc(dm.posture)}</div>
              <div class="text-[10px] font-mono text-[#8E8E98] leading-snug"><span class="text-[#5D7F9E]">METRICS:</span> ${esc(dm.metrics)}</div>
              <div class="text-[10px] text-[#C2994A] leading-snug"><span class="font-mono text-[#9E7A38]">TRIGGER:</span> ${esc(dm.trigger)}</div>
              <div class="text-[9px] font-mono text-[#5E5E68] pt-0.5">${esc(dm.sourceTab)}</div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Section 3: Executive Decision Matrix & COAs (5) -->
      <div class="bg-[#0D0D10] border border-[#1E1E24]">
        <div class="px-3 py-2 border-b border-[#1E1E24] bg-[#08080A] flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#E8E8EC]">Section 4 — Decision Matrix &amp; COAs (${coas.length})</h2>
          <span class="font-mono text-[9px] text-[#5E5E68]">OPTIONS A / B / C</span>
        </div>
        <div class="overflow-x-auto thin-scroll">
          <table class="w-full text-left text-[11px]">
            <thead>
              <tr class="uppercase font-mono text-[10px]">
                <th class="px-2.5 py-2 min-w-[150px]">Issue / Priority</th>
                <th class="px-2.5 py-2 min-w-[170px]">Option A (Monitor)</th>
                <th class="px-2.5 py-2 min-w-[170px]">Option B (Mitigate)</th>
                <th class="px-2.5 py-2 min-w-[170px]">Option C (Accelerate)</th>
                <th class="px-2.5 py-2 min-w-[140px]">Window / Stakeholder</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#1E1E24]">
              ${coas.map(c => `
                <tr class="${activeLens !== 'all' ? (c._lensMatch > 0 ? 'border-l-2 border-l-[#5D7F9E] bg-[#0F131A]' : 'opacity-55') : ''}">
                  <td class="px-2.5 py-2 align-top">
                    <div class="font-medium text-[#E8E8EC]">${esc(c.issue)}</div>
                    <div class="text-[10px] text-[#8E8E98] mt-1">${esc(c.recommended)}</div>
                  </td>
                  <td class="px-2.5 py-2 align-top text-[#8E8E98]">${esc(c.optionA)}</td>
                  <td class="px-2.5 py-2 align-top text-[#E8E8EC]">${esc(c.optionB)}</td>
                  <td class="px-2.5 py-2 align-top text-[#C2994A]">${esc(c.optionC)}</td>
                  <td class="px-2.5 py-2 align-top font-mono text-[10px]">
                    <div class="text-[#E8E8EC]">${esc(c.deadline)}</div>
                    <div class="text-[#5D7F9E] mt-1">${esc(c.stakeholder)}</div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Section 4: 24–72H & Near-Term DTG Watchlist (10) -->
      <div class="bg-[#0D0D10] border border-[#1E1E24]">
        <div class="px-3 py-2 border-b border-[#1E1E24] bg-[#08080A] flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#E8E8EC]">Section 5 — 24–72H &amp; Near-Term DTG Watchlist (${watch.length})</h2>
          <span class="font-mono text-[9px] text-[#5E5E68]">SYNCED WITH CATALYST CALENDAR</span>
        </div>
        <div class="overflow-x-auto thin-scroll">
          <table class="w-full text-left text-[11px]">
            <thead>
              <tr class="uppercase font-mono text-[10px]">
                <th class="px-2.5 py-2 whitespace-nowrap">DTG (UTC)</th>
                <th class="px-2.5 py-2 min-w-[140px]">Local (PT)</th>
                <th class="px-2.5 py-2 min-w-[220px]">Event / Catalyst</th>
                <th class="px-2.5 py-2 min-w-[160px]">Layers / Tickers</th>
                <th class="px-2.5 py-2">Signal Type</th>
                <th class="px-2.5 py-2">Status</th>
                <th class="px-2.5 py-2 min-w-[140px]">Source</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#1E1E24]">
              ${watch.map(w => `
                <tr>
                  <td class="px-2.5 py-2 font-mono text-[10px] text-[#E8E8EC] whitespace-nowrap tabular-nums">${esc(w.dtg)}</td>
                  <td class="px-2.5 py-2 font-mono text-[10px] text-[#8E8E98]">${esc(w.localTime)}</td>
                  <td class="px-2.5 py-2 text-[#E8E8EC]">${esc(w.event)}</td>
                  <td class="px-2.5 py-2 font-mono text-[10px] text-[#C2994A]">${esc(w.tickers)}</td>
                  <td class="px-2.5 py-2 font-mono text-[10px] text-[#8E8E98]">${esc(w.signalType)}</td>
                  <td class="px-2.5 py-2"><span class="px-1.5 py-0.5 border font-mono text-[9px] uppercase whitespace-nowrap ${/superseded/i.test(w.status) ? 'border-[#9E7A38] bg-[#1A150B] text-[#C2994A]' : 'border-[#2F7D57] bg-[#0B1610] text-[#54A47D]'}">${esc(w.status)}</span></td>
                  <td class="px-2.5 py-2">${pdbFormatSources(w.source)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}
