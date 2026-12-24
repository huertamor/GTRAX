import { state } from '../config.js';
import { esc } from '../utils.js';

export function renderNuclear() {
  const container = document.getElementById('tab-nuclear');
  if (!container) return;
  const entities = state.data.nuclearEntities || [];
  const states = state.data.nuclearStates || [];
  const policies = state.data.nuclearPolicies || [];
  const q = (state.nuclearSearch || '').toLowerCase().trim();
  const cat = state.nuclearCat || 'All';
  const cats = ['All', ...Array.from(new Set(entities.map(e => e.category).filter(Boolean)))];
  const publicTickers = entities.filter(e => e.gfTicker && e.gfTicker !== 'N/A').length;

  const filtered = entities.filter(e => {
    if (cat !== 'All' && e.category !== cat) return false;
    if (q) {
      const hay = [e.category, e.entity, e.exchange, e.gfTicker, e.role, e.catalyst].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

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

  container.innerHTML = `
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <div class="bg-slate-900/80 border border-slate-800 rounded-lg p-3.5">
        <div class="text-[10px] uppercase tracking-wider text-slate-400">Tracked Entities</div>
        <div class="text-2xl font-bold text-slate-100 mt-1 tabular-nums">${entities.length}</div>
        <div class="text-[11px] text-slate-500 mt-0.5">Triad, Fuel Cycle, SMR &amp; AI Power</div>
      </div>
      <div class="bg-slate-900/80 border border-slate-800 rounded-lg p-3.5">
        <div class="text-[10px] uppercase tracking-wider text-slate-400">Publicly Traded Tickers</div>
        <div class="text-2xl font-bold text-sky-400 mt-1 tabular-nums">${publicTickers}</div>
        <div class="text-[11px] text-slate-500 mt-0.5">Incl. ETFs (URA, URNM, NLR)</div>
      </div>
      <div class="bg-slate-900/80 border border-slate-800 rounded-lg p-3.5">
        <div class="text-[10px] uppercase tracking-wider text-slate-400">States / Blocs Profiled</div>
        <div class="text-2xl font-bold text-amber-400 mt-1 tabular-nums">${states.length}</div>
        <div class="text-[11px] text-slate-500 mt-0.5">~12,187 est. global warheads (SIPRI)</div>
      </div>
      <div class="bg-slate-900/80 border border-slate-800 rounded-lg p-3.5">
        <div class="text-[10px] uppercase tracking-wider text-slate-400">Policy / Treaty Catalysts</div>
        <div class="text-2xl font-bold text-emerald-400 mt-1 tabular-nums">${policies.length}</div>
        <div class="text-[11px] text-slate-500 mt-0.5">2026–2030 Watchlist</div>
      </div>
    </div>

    <div class="bg-slate-900/80 border border-slate-800 rounded-lg p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="text-sm font-semibold text-slate-100">Global Nuclear Equities, Fuel-Cycle &amp; Dual-Use Entities</h2>
          <p class="text-[11px] text-slate-400">Showing ${filtered.length} of ${entities.length} tracked triad primes, uranium/HALEU suppliers, SMRs &amp; baseload nuclear IPPs</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <input id="nuclear-search" type="text" value="${esc(state.nuclearSearch || '')}" placeholder="Filter entity, ticker, catalyst…" class="bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500 w-56" />
          <select id="nuclear-cat" class="bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-sky-500">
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
              <th class="py-2 pr-3">Access</th>
              <th class="py-2 pr-3 text-right">Price ($)</th>
              <th class="py-2 pr-3 text-right">Chg (%)</th>
              <th class="py-2 pr-3">Role / Strategic Moat</th>
              <th class="py-2 pr-3">Dec 2026 Catalyst</th>
              <th class="py-2">Src</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/60">
            ${filtered.map(e => `
              <tr class="hover:bg-slate-800/40">
                <td class="py-2 pr-3 whitespace-nowrap text-slate-400">${esc(e.category)}</td>
                <td class="py-2 pr-3 font-medium text-slate-100 whitespace-nowrap">${esc(e.entity)}</td>
                <td class="py-2 pr-3 text-[11px] text-slate-400 whitespace-nowrap">${esc(e.exchange)}</td>
                <td class="py-2 pr-3 text-right font-mono tabular-nums text-slate-200">${e.price != null ? '$' + Number(e.price).toFixed(2) : esc(e.priceDisplay || '—')}</td>
                <td class="py-2 pr-3 text-right">${fmtChg(e.dailyChg)}</td>
                <td class="py-2 pr-3 text-slate-300 max-w-xs">${esc(e.role)}</td>
                <td class="py-2 pr-3 text-slate-300 max-w-sm">${esc(e.catalyst)}</td>
                <td class="py-2 whitespace-nowrap">${fmtLink(e.sourceUrl, 'Link')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="bg-slate-900/80 border border-slate-800 rounded-lg p-4 space-y-3">
      <div>
        <h2 class="text-sm font-semibold text-slate-100">Global Nuclear Deterrence Modernization &amp; Capital Programs (10 States)</h2>
        <p class="text-[11px] text-slate-400">${esc(state.data.meta.nuclearFootnote || 'Unclassified SIPRI / FAS / official budget anchors.')}</p>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs">
          <thead>
            <tr class="border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400">
              <th class="py-2 pr-3">State / Bloc</th>
              <th class="py-2 pr-3 text-right">Est. Warheads</th>
              <th class="py-2 pr-3">Stockpile / Status</th>
              <th class="py-2 pr-3">Modernization Programs</th>
              <th class="py-2 pr-3">Budget Anchor</th>
              <th class="py-2 pr-3">Civil / Dual-Use</th>
              <th class="py-2 pr-3">Opacity</th>
              <th class="py-2">Src</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/60">
            ${states.map(s => `
              <tr class="hover:bg-slate-800/40 align-top">
                <td class="py-2 pr-3 font-semibold text-slate-100 whitespace-nowrap">${esc(s.state)}</td>
                <td class="py-2 pr-3 text-right font-mono tabular-nums text-amber-300">${s.warheads ? Number(s.warheads).toLocaleString() : '0'}</td>
                <td class="py-2 pr-3 text-slate-300">${esc(s.stockpile)}</td>
                <td class="py-2 pr-3 text-slate-300">${esc(s.programs)}</td>
                <td class="py-2 pr-3 text-slate-300">${esc(s.budget)}</td>
                <td class="py-2 pr-3 text-slate-400">${esc(s.civilFleet)}</td>
                <td class="py-2 pr-3 text-[11px] text-slate-400">${esc(s.opacity)}</td>
                <td class="py-2 whitespace-nowrap">${fmtLink(s.sourceUrl, 'Link')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="bg-slate-900/80 border border-slate-800 rounded-lg p-4 space-y-3">
      <div>
        <h2 class="text-sm font-semibold text-slate-100">Active &amp; Emerging Nuclear Policy Decisions (2026–2030 Watchlist)</h2>
        <p class="text-[11px] text-slate-400">Arms control, fuel-cycle cutoffs, licensing reform &amp; AI-power grid catalysts</p>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs">
          <thead>
            <tr class="border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400">
              <th class="py-2 pr-3">Category</th>
              <th class="py-2 pr-3">Policy / Treaty Item</th>
              <th class="py-2 pr-3">DTG / Window</th>
              <th class="py-2 pr-3">Body</th>
              <th class="py-2 pr-3">Status (Dec 2026)</th>
              <th class="py-2 pr-3">Affected Tickers</th>
              <th class="py-2 pr-3">Bull / Bear Impact</th>
              <th class="py-2">Src</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/60">
            ${policies.map(p => `
              <tr class="hover:bg-slate-800/40 align-top">
                <td class="py-2 pr-3 whitespace-nowrap text-slate-400">${esc(p.category)}</td>
                <td class="py-2 pr-3 font-medium text-slate-100">${esc(p.item)}</td>
                <td class="py-2 pr-3 font-mono text-[11px] text-sky-300 whitespace-nowrap">${esc(p.dtg)}</td>
                <td class="py-2 pr-3 text-slate-400 whitespace-nowrap">${esc(p.body)}</td>
                <td class="py-2 pr-3 text-slate-300">${esc(p.status)}</td>
                <td class="py-2 pr-3 font-mono text-[11px] text-slate-200">${esc(p.affected)}</td>
                <td class="py-2 pr-3 text-slate-300">${esc(p.impact)}</td>
                <td class="py-2 whitespace-nowrap">${fmtLink(p.sourceUrl, 'Link')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  const srch = document.getElementById('nuclear-search');
  if (srch) srch.addEventListener('input', e => { state.nuclearSearch = e.target.value; renderNuclear(); const el = document.getElementById('nuclear-search'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } });
  const sel = document.getElementById('nuclear-cat');
  if (sel) sel.addEventListener('change', e => { state.nuclearCat = e.target.value; renderNuclear(); });
}

// 15. TAB 9: AI, TECH & IC NEXUS
