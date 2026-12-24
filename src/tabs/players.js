import { state } from '../config.js';
import { bindRowClicks, bindSortHeaders, openDrawer } from '../ui.js';
import { alignBadge, chgClass, esc, exportRowsToCsv, fmtBillions, fmtPct, fmtPrice, matchSearch, safeUrl, sortArrow, sortRows, uniqueVals } from '../utils.js';

// =========================================================================
export function renderPlayers() {
  const el = document.getElementById('tab-players');
  const d = state.data;
  const aligns = uniqueVals(d.powerPlayers, 'alignment');
  const regions = uniqueVals(d.powerPlayers, 'region');
  const tiers = uniqueVals(d.powerPlayers, 'tier');

  const rows = sortRows(
    d.powerPlayers.filter(p => {
      if (state.filters.playerAlign !== 'All' && p.alignment !== state.filters.playerAlign) return false;
      if (state.filters.playerRegion !== 'All' && p.region !== state.filters.playerRegion) return false;
      if (state.filters.playerTier !== 'All' && p.tier !== state.filters.playerTier) return false;
      const hasIr = /^https?:\/\//i.test(p.irUrl);
      if (state.filters.playerAlert === 'IR' && !hasIr) return false;
      if (state.filters.playerAlert === 'Enriched' && !p.mergedFrom) return false;
      return matchSearch(p, state.search);
    }),
    state.sort.players
  );

  el.innerHTML = `
    <div class="flex flex-wrap items-center gap-2 text-xs">
      <select id="f-pp-align" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-slate-200">
        <option value="All">All Alignments</option>
        ${aligns.map(a => `<option value="${esc(a)}" ${state.filters.playerAlign===a?'selected':''}>${esc(a)}</option>`).join('')}
      </select>
      <select id="f-pp-region" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-slate-200">
        <option value="All">All Regions</option>
        ${regions.map(r => `<option value="${esc(r)}" ${state.filters.playerRegion===r?'selected':''}>${esc(r)}</option>`).join('')}
      </select>
      <select id="f-pp-tier" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-slate-200">
        <option value="All">All Tiers</option>
        ${tiers.map(t => `<option value="${esc(t)}" ${state.filters.playerTier===t?'selected':''}>${esc(t)}</option>`).join('')}
      </select>
      <select id="f-pp-alert" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-slate-200">
        <option value="All">All Entities</option>
        <option value="IR" ${state.filters.playerAlert==='IR'?'selected':''}>Has Verified IR URL</option>
        <option value="Enriched" ${state.filters.playerAlert==='Enriched'?'selected':''}>Cross-Enriched (Live Quotes)</option>
      </select>
      <span class="text-slate-400 ml-auto font-mono">${rows.length} / ${d.powerPlayers.length} entities</span>
      <button id="export-players-csv" type="button" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-[11px] text-slate-300 hover:border-sky-500/40 hover:text-sky-200 transition">Export CSV</button>
    </div>

    <div class="intel-card rounded-xl overflow-hidden">
      <div class="overflow-x-auto thin-scroll max-h-[68vh]">
        <table class="w-full text-left text-xs">
          <thead class="sticky top-0 z-10 border-b border-slate-800 bg-navy-950 text-[10px] uppercase tracking-wider text-slate-400">
            <tr>
              <th class="px-3.5 py-2.5 sortable" data-sort="players:company">Company${sortArrow('players','company')}</th>
              <th class="px-3.5 py-2.5 sortable" data-sort="players:ticker">Ticker / Exchange${sortArrow('players','ticker')}</th>
              <th class="px-3.5 py-2.5 sortable" data-sort="players:region">Region${sortArrow('players','region')}</th>
              <th class="px-3.5 py-2.5 sortable" data-sort="players:alignment">Alignment${sortArrow('players','alignment')}</th>
              <th class="px-3.5 py-2.5 sortable" data-sort="players:tier">Tier / Category${sortArrow('players','tier')}</th>
              <th class="px-3.5 py-2.5 text-right sortable" data-sort="players:defRev">Def Rev${sortArrow('players','defRev')}</th>
              <th class="px-3.5 py-2.5 text-right sortable" data-sort="players:livePrice">Live Price${sortArrow('players','livePrice')}</th>
              <th class="px-3.5 py-2.5 text-center">Links</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/60">
            ${rows.map((p, i) => `
              <tr class="hover:bg-slate-800/40 cursor-pointer transition" data-idx="${i}">
                <td class="px-3.5 py-2 text-slate-100 font-medium">
                  ${esc(p.company)}
                  ${p.mergedFrom ? `<span class="ml-1.5 rounded bg-sky-500/15 px-1 py-0.5 font-mono text-[9px] text-sky-300" title="Merged from ${esc(p.mergedFrom)}">MERGED</span>` : ''}
                </td>
                <td class="px-3.5 py-2 font-mono text-slate-300">${esc(p.ticker)}</td>
                <td class="px-3.5 py-2 text-slate-300">${esc(p.region)}</td>
                <td class="px-3.5 py-2">${alignBadge(p.alignment)}</td>
                <td class="px-3.5 py-2 text-slate-300">${esc(p.tier)}</td>
                <td class="px-3.5 py-2 text-right font-mono tabular-nums text-emerald-300">${fmtBillions(p.defRev)}</td>
                <td class="px-3.5 py-2 text-right font-mono tabular-nums text-slate-200">${p.livePrice !== undefined && p.livePrice !== null ? fmtPrice(p.livePrice) : '—'}</td>
                <td class="px-3.5 py-2 text-center whitespace-nowrap" data-stop-prop="1">
                  ${safeUrl(p.irUrl) ? `<a href="${esc(safeUrl(p.irUrl))}" target="_blank" rel="noopener noreferrer" class="text-sky-400 hover:text-sky-300 mr-2" title="IR / Email Alerts">IR↗</a>` : ''}
                  ${safeUrl(p.newsUrl) ? `<a href="${esc(safeUrl(p.newsUrl))}" target="_blank" rel="noopener noreferrer" class="text-emerald-400 hover:text-emerald-300" title="Newsroom / PR">PR↗</a>` : ''}
                </td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById('f-pp-align').addEventListener('change', e => { state.filters.playerAlign = e.target.value; renderPlayers(); });
  document.getElementById('f-pp-region').addEventListener('change', e => { state.filters.playerRegion = e.target.value; renderPlayers(); });
  document.getElementById('f-pp-tier').addEventListener('change', e => { state.filters.playerTier = e.target.value; renderPlayers(); });
  document.getElementById('f-pp-alert').addEventListener('change', e => { state.filters.playerAlert = e.target.value; renderPlayers(); });
  document.getElementById('export-players-csv').addEventListener('click', () => {
    exportRowsToCsv('gtrax-power-players.csv', rows, [
      { key: 'company', label: 'Company' },
      { key: 'ticker', label: 'Ticker' },
      { key: 'region', label: 'Region' },
      { key: 'alignment', label: 'Alignment' },
      { key: 'tier', label: 'Tier' },
      { key: 'defRev', label: 'DefenseRevB' },
      { key: 'livePrice', label: 'LivePrice' },
      { key: 'irUrl', label: 'IR_URL' },
      { key: 'newsUrl', label: 'NewsURL' },
      { key: 'alertNotes', label: 'AlertNotes' }
    ]);
  });

  el.querySelectorAll('[data-stop-prop] a').forEach(a => a.addEventListener('click', e => e.stopPropagation()));
  bindRowClicks(el, rows, p => openDrawer({
    title: p.company,
    subtitle: `${p.ticker} • ${p.region} • ${p.tier}`,
    badges: [alignBadge(p.alignment), p.mergedFrom ? `<span class="rounded border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[10px] text-sky-300">Merged: ${esc(p.mergedFrom)}</span>` : ''],
    sections: [
      { type: 'kv', items: [
        ['Defense Rev ($B)', fmtBillions(p.defRev)],
        ['Live Price', p.livePrice !== undefined && p.livePrice !== null ? fmtPrice(p.livePrice) : '—'],
        ['Daily Change', p.dailyChg !== undefined && p.dailyChg !== null ? `<span class="${chgClass(p.dailyChg)}">${fmtPct(p.dailyChg)}</span>` : '—'],
        ['YoY / Backlog', p.yoyGrowth !== undefined && p.yoyGrowth !== null ? fmtPct(p.yoyGrowth) : (p.backlog !== undefined && p.backlog !== null ? fmtBillions(p.backlog) : '—')]
      ]},
      ...(p.programs ? [{ label: 'Key Programs / Export Footprint', value: p.programs }] : []),
      ...(p.catalyst ? [{ label: 'Key Risk / Catalyst', value: p.catalyst }] : []),
      { label: 'Alert Type / Notes', value: p.alertNotes },
      { type: 'link', label: 'Official IR / Email Alerts Signup', url: p.irUrl },
      { type: 'link', label: 'Official Newsroom / Press Releases', url: p.newsUrl }
    ]
  }));
  bindSortHeaders(el, renderPlayers);
}
