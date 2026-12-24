import { STORAGE_KEYS, lsSet, state } from '../config.js';
import { bindRowClicks, bindSortHeaders, openDrawer } from '../ui.js';
import { esc, matchSearch, sortArrow, sortRows, uniqueVals } from '../utils.js';

// =========================================================================
export function renderMonitorFeed() {
  const el = document.getElementById('tab-monitor');
  const d = state.data;
  const sections = uniqueVals(d.monitorFeed, 'section');
  const rows = sortRows(
    d.monitorFeed.filter(f => {
      const rev = Boolean(state.reviewedFeed[f.dtg + f.headline] ?? f.reviewed);
      if (state.filters.feedSection !== 'All' && f.section !== state.filters.feedSection) return false;
      if (state.filters.feedReviewed === 'Reviewed' && !rev) return false;
      if (state.filters.feedReviewed === 'Unreviewed' && rev) return false;
      return matchSearch(f, state.search);
    }),
    state.sort.feed
  );

  el.innerHTML = `
    <div class="intel-card rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-sm font-semibold text-slate-100">Weekday Monitor Feed — Automated Signal Log</h2>
        <p class="text-[11px] text-slate-400">Dynamic log (Mon–Fri, PT) • Pulls new alerts automatically via Live Sheet Sync</p>
      </div>
      <div class="flex flex-wrap items-center gap-2 text-xs">
        <select id="f-feed-sec" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-slate-200">
          <option value="All">All Sections</option>
          ${sections.map(s => `<option value="${esc(s)}" ${state.filters.feedSection===s?'selected':''}>${esc(s)}</option>`).join('')}
        </select>
        <select id="f-feed-rev" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-slate-200">
          <option value="All">All Review States</option>
          <option value="Unreviewed" ${state.filters.feedReviewed==='Unreviewed'?'selected':''}>Unreviewed</option>
          <option value="Reviewed" ${state.filters.feedReviewed==='Reviewed'?'selected':''}>Reviewed</option>
        </select>
      </div>
    </div>

    <div class="intel-card rounded-xl overflow-hidden">
      <div class="overflow-x-auto thin-scroll">
        <table class="w-full text-left text-xs">
          <thead class="border-b border-slate-800 bg-navy-950/70 text-[10px] uppercase tracking-wider text-slate-400">
            <tr>
              <th class="px-3.5 py-2.5">Reviewed</th>
              <th class="px-3.5 py-2.5 sortable" data-sort="feed:date">Date${sortArrow('feed','date')}</th>
              <th class="px-3.5 py-2.5">DTG (UTC)</th>
              <th class="px-3.5 py-2.5">Section / Layer</th>
              <th class="px-3.5 py-2.5">Entity / Ticker</th>
              <th class="px-3.5 py-2.5">Signal Type</th>
              <th class="px-3.5 py-2.5">Headline / Summary</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/70">
            ${rows.length ? rows.map((r, i) => {
              const key = r.dtg + r.headline;
              const isRev = Boolean(state.reviewedFeed[key] ?? r.reviewed);
              return `<tr class="hover:bg-slate-800/40 cursor-pointer transition" data-idx="${i}">
                <td class="px-3.5 py-2.5" data-stop-prop="1">
                  <input type="checkbox" class="rounded border-slate-600 bg-navy-950 text-sky-500" data-feed-chk="${esc(key)}" ${isRev?'checked':''} />
                </td>
                <td class="px-3.5 py-2.5 font-mono text-slate-400 whitespace-nowrap">${esc(r.date)}</td>
                <td class="px-3.5 py-2.5 font-mono text-sky-300 whitespace-nowrap">${esc(r.dtg)}</td>
                <td class="px-3.5 py-2.5 text-slate-300">${esc(r.section)}</td>
                <td class="px-3.5 py-2.5 text-slate-100 font-medium">${esc(r.entity)}</td>
                <td class="px-3.5 py-2.5"><span class="rounded border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 text-[10px] text-sky-300">${esc(r.signalType)}</span></td>
                <td class="px-3.5 py-2.5 text-slate-200 max-w-md truncate">${esc(r.headline)}</td>
              </tr>`;
            }).join('') : `<tr><td colspan="7" class="px-4 py-8 text-center text-slate-500">No alerts match the current filter.</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById('f-feed-sec').addEventListener('change', e => { state.filters.feedSection = e.target.value; renderMonitorFeed(); });
  document.getElementById('f-feed-rev').addEventListener('change', e => { state.filters.feedReviewed = e.target.value; renderMonitorFeed(); });
  el.querySelectorAll('[data-feed-chk]').forEach(chk => {
    chk.addEventListener('click', e => e.stopPropagation());
    chk.addEventListener('change', () => {
      state.reviewedFeed[chk.dataset.feedChk] = chk.checked;
      lsSet(STORAGE_KEYS.reviewedFeed, state.reviewedFeed);
    });
  });
  bindRowClicks(el, rows, r => openDrawer({
    title: r.entity,
    subtitle: `${r.date} • ${r.dtg} • ${r.region}`,
    badges: [`<span class="rounded border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[10px] text-sky-300">${esc(r.signalType)}</span>`],
    sections: [
      { label: 'Section / Layer', value: r.section },
      { label: 'Headline / Summary', value: r.headline },
      { label: 'Key Figures', value: r.keyFigures },
      { label: 'Primary Source / Registry', value: r.source },
      { label: 'Analytical Takeaway', value: r.takeaway }
    ]
  }));
  bindSortHeaders(el, renderMonitorFeed);
}
