import { state } from '../config.js';
import { esc } from '../utils.js';

export function renderAiIc() {
  const container = document.getElementById('tab-ai_ic');
  if (!container) return;
  const entities = state.data.aiEntities || [];
  const programs = state.data.aiPrograms || [];
  const states = state.data.aiStates || [];
  const recs = state.data.aiRecommendations || [];

  const q = (state.aiSearch || '').toLowerCase().trim();
  const cat = state.aiCat || 'All';
  const prFilter = state.aiPriority || 'All';
  const cats = ['All', ...Array.from(new Set(entities.map(e => e.category).filter(Boolean)))];
  const publicTickers = entities.filter(e => e.gfTicker && e.gfTicker !== 'N/A').length;
  const critRecs = recs.filter(r => /critical/i.test(r.priority)).length;

  const filteredEnt = entities.filter(e => {
    if (cat !== 'All' && e.category !== cat) return false;
    if (q) {
      const hay = [e.category, e.entity, e.exchange, e.metric, e.defenseRole, e.powerLink].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  const filteredRecs = recs.filter(r => prFilter === 'All' || r.priority.toLowerCase() === prFilter.toLowerCase());

  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  const fmtChg = (c) => {
    if (c == null || isNaN(c)) return '<span class="text-slate-500">—</span>';
    const pct = (c * 100).toFixed(2);
    const cls = c > 0 ? 'text-emerald-400' : (c < 0 ? 'text-rose-400' : 'text-slate-400');
    return `<span class="${cls} font-mono tabular-nums">${c > 0 ? '+' : ''}${pct}%</span>`;
  };
  const fmtLink = (url, label) => url && /^https?:\/\//i.test(url)
    ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="text-sky-400 hover:text-sky-300 underline decoration-sky-500/40">${esc(label || 'Source')}</a>`
    : `<span class="text-slate-500">—</span>`;
  const prioBadge = (p) => {
    if (/critical/i.test(p)) return 'bg-rose-500/15 text-rose-300 border border-rose-500/30';
    if (/high/i.test(p)) return 'bg-amber-500/15 text-amber-300 border border-amber-500/30';
    return 'bg-sky-500/15 text-sky-300 border border-sky-500/30';
  };

  container.innerHTML = `
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <div class="bg-slate-900/80 border border-slate-800 rounded-lg p-3.5">
        <div class="text-[10px] uppercase tracking-wider text-slate-400">Tracked AI / Tech Entities</div>
        <div class="text-2xl font-bold text-slate-100 mt-1 tabular-nums">${entities.length}</div>
        <div class="text-[11px] text-slate-500 mt-0.5">${publicTickers} publicly traded tickers</div>
      </div>
      <div class="bg-slate-900/80 border border-slate-800 rounded-lg p-3.5">
        <div class="text-[10px] uppercase tracking-wider text-slate-400">DoW / IC Programs &amp; Rules</div>
        <div class="text-2xl font-bold text-sky-400 mt-1 tabular-nums">${programs.length}</div>
        <div class="text-[11px] text-slate-500 mt-0.5">JWCC Next, C2E, S. 6088, Cyber Strat</div>
      </div>
      <div class="bg-slate-900/80 border border-slate-800 rounded-lg p-3.5">
        <div class="text-[10px] uppercase tracking-wider text-slate-400">States / Blocs Compared</div>
        <div class="text-2xl font-bold text-amber-400 mt-1 tabular-nums">${states.length}</div>
        <div class="text-[11px] text-slate-500 mt-0.5">Multipolar sovereign AI matrix</div>
      </div>
      <div class="bg-slate-900/80 border border-slate-800 rounded-lg p-3.5">
        <div class="text-[10px] uppercase tracking-wider text-slate-400">Policy Recs (PR-01–PR-12)</div>
        <div class="text-2xl font-bold text-rose-400 mt-1 tabular-nums">${recs.length}</div>
        <div class="text-[11px] text-slate-500 mt-0.5">${critRecs} Critical-priority actions</div>
      </div>
    </div>

    <div class="bg-slate-900/80 border border-slate-800 rounded-lg p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="text-sm font-semibold text-slate-100">Hyperscalers, Frontier AI Labs, Compute Chokepoints &amp; Defense-AI</h2>
          <p class="text-[11px] text-slate-400">Showing ${filteredEnt.length} of ${entities.length} entities with live cross-reference to Power / Nuclear links</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <input id="ai-search" type="text" value="${esc(state.aiSearch || '')}" placeholder="Search entity, GPU, nuclear link…" class="bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500 w-56" />
          <select id="ai-cat" class="bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-sky-500">
            ${cats.map(c => `<option value="${esc(c)}" ${c === cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs">
          <thead>
            <tr class="border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400">
              <th class="py-2 pr-3">Category</th>
              <th class="py-2 pr-3">Entity / Ticker</th>
              <th class="py-2 pr-3 text-right">Price ($)</th>
              <th class="py-2 pr-3 text-right">Chg (%)</th>
              <th class="py-2 pr-3">Valuation / Metric</th>
              <th class="py-2 pr-3">Defense / IC Role</th>
              <th class="py-2 pr-3">Power / Nuclear Link</th>
              <th class="py-2">Src</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/60">
            ${filteredEnt.map(e => `
              <tr class="hover:bg-slate-800/40 align-top">
                <td class="py-2 pr-3 whitespace-nowrap text-slate-400">${esc(e.category)}</td>
                <td class="py-2 pr-3 font-medium text-slate-100 whitespace-nowrap">${esc(e.entity)}</td>
                <td class="py-2 pr-3 text-right font-mono tabular-nums text-slate-200">${e.price != null ? '$' + Number(e.price).toFixed(2) : esc(e.priceDisplay || '—')}</td>
                <td class="py-2 pr-3 text-right">${fmtChg(e.dailyChg)}</td>
                <td class="py-2 pr-3 text-slate-300">${esc(e.metric)}</td>
                <td class="py-2 pr-3 text-slate-300">${esc(e.defenseRole)}</td>
                <td class="py-2 pr-3 text-emerald-300/90">${esc(e.powerLink)}</td>
                <td class="py-2 whitespace-nowrap">${fmtLink(e.sourceUrl, 'Link')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="bg-slate-900/80 border border-slate-800 rounded-lg p-4 space-y-3">
      <div>
        <h2 class="text-sm font-semibold text-slate-100">U.S. DoW / IC Procurement, Classified Cloud &amp; Export Rules (${programs.length})</h2>
        <p class="text-[11px] text-slate-400">JWCC Next, IC C2E, CDAO Frontier AI, 2026 DoW Cyber Strategy, DIU, In-Q-Tel, IARPA, NRO/NGA &amp; S. 6088</p>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs">
          <thead>
            <tr class="border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400">
              <th class="py-2 pr-3">Program / Directive</th>
              <th class="py-2 pr-3">Lead Agency</th>
              <th class="py-2 pr-3">Vehicle</th>
              <th class="py-2 pr-3">Status (Dec 2026)</th>
              <th class="py-2 pr-3">Scale Anchor</th>
              <th class="py-2 pr-3">Partners / Primes</th>
              <th class="py-2 pr-3">Strategic Significance</th>
              <th class="py-2">Src</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/60">
            ${programs.map(p => `
              <tr class="hover:bg-slate-800/40 align-top">
                <td class="py-2 pr-3 font-medium text-slate-100 whitespace-nowrap">${esc(p.program)}</td>
                <td class="py-2 pr-3 text-slate-400 whitespace-nowrap">${esc(p.agency)}</td>
                <td class="py-2 pr-3 text-slate-300">${esc(p.vehicle)}</td>
                <td class="py-2 pr-3 text-sky-300/90">${esc(p.status)}</td>
                <td class="py-2 pr-3 text-slate-200">${esc(p.scale)}</td>
                <td class="py-2 pr-3 text-slate-300">${esc(p.contractors)}</td>
                <td class="py-2 pr-3 text-slate-300">${esc(p.significance)}</td>
                <td class="py-2 whitespace-nowrap">${fmtLink(p.sourceUrl, 'Link')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="bg-slate-900/80 border border-slate-800 rounded-lg p-4 space-y-3">
      <div>
        <h2 class="text-sm font-semibold text-slate-100">Multipolar Nation-State Comparison Matrix (${states.length} States / Blocs)</h2>
        <p class="text-[11px] text-slate-400">Objective comparison across compute sovereignty, defense/IC integration speed, regulation &amp; energy readiness</p>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs">
          <thead>
            <tr class="border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400">
              <th class="py-2 pr-3">State / Bloc</th>
              <th class="py-2 pr-3">Model</th>
              <th class="py-2 pr-3">Compute &amp; Fab</th>
              <th class="py-2 pr-3">Defense/IC Speed</th>
              <th class="py-2 pr-3">Regulation</th>
              <th class="py-2 pr-3">Energy / Grid</th>
              <th class="py-2 pr-3">Vulnerabilities</th>
              <th class="py-2">Src</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/60">
            ${states.map(s => `
              <tr class="hover:bg-slate-800/40 align-top">
                <td class="py-2 pr-3 font-semibold text-slate-100 whitespace-nowrap">${esc(s.state)}</td>
                <td class="py-2 pr-3 text-slate-300">${esc(s.model)}</td>
                <td class="py-2 pr-3 text-slate-300">${esc(s.compute)}</td>
                <td class="py-2 pr-3 text-slate-300">${esc(s.speed)}</td>
                <td class="py-2 pr-3 text-slate-400">${esc(s.regulatory)}</td>
                <td class="py-2 pr-3 text-emerald-300/90">${esc(s.energy)}</td>
                <td class="py-2 pr-3 text-rose-300/90">${esc(s.vulnerabilities)}</td>
                <td class="py-2 whitespace-nowrap">${fmtLink(s.sourceUrl, 'Link')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="bg-slate-900/80 border border-slate-800 rounded-lg p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="text-sm font-semibold text-slate-100">Prioritized U.S. Policy Recommendations (PR-01–PR-12)</h2>
          <p class="text-[11px] text-slate-400">Actionable policymaker roadmap grounded in Dec 2026 benchmarks &amp; peer models</p>
        </div>
        <div class="flex items-center gap-1.5">
          ${['All', 'Critical', 'High', 'Medium'].map(p => `<button type="button" data-ai-prio="${p}" class="ai-prio-btn px-2.5 py-1 rounded text-[11px] font-medium border ${prFilter === p ? 'bg-sky-500/20 text-sky-300 border-sky-500/40' : 'bg-slate-950 text-slate-400 border-slate-700 hover:text-slate-200'}">${p}</button>`).join('')}
        </div>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        ${filteredRecs.map(r => `
          <div class="bg-slate-950/70 border border-slate-800 rounded-lg p-3 space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <span class="font-mono text-xs font-semibold text-sky-400">${esc(r.id)}</span>
              <div class="flex items-center gap-1.5">
                <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold ${prioBadge(r.priority)}">${esc(r.priority)}</span>
                <span class="text-[10px] text-slate-400 font-mono">${esc(r.timeframe)}</span>
              </div>
            </div>
            <div class="text-xs font-medium text-slate-100">${esc(r.recommendation)}</div>
            <div class="text-[11px] text-slate-400"><strong class="text-slate-300">Target:</strong> ${esc(r.targetBody)} • <strong class="text-slate-300">Evidence:</strong> ${esc(r.evidence)}</div>
            <div class="text-[11px] text-slate-400"><strong class="text-slate-300">Trade-off:</strong> ${esc(r.tradeoff)}</div>
            <div class="text-[11px] text-emerald-300/90"><strong class="text-emerald-200">Impact:</strong> ${esc(r.impact)}</div>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  const srch = document.getElementById('ai-search');
  if (srch) srch.addEventListener('input', e => { state.aiSearch = e.target.value; renderAiIc(); const el = document.getElementById('ai-search'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } });
  const sel = document.getElementById('ai-cat');
  if (sel) sel.addEventListener('change', e => { state.aiCat = e.target.value; renderAiIc(); });
  document.querySelectorAll('.ai-prio-btn').forEach(btn => {
    btn.addEventListener('click', () => { state.aiPriority = btn.dataset.aiPrio; renderAiIc(); });
  });
}
