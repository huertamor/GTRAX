import { state } from '../config.js';
import { bindRowClicks, bindSortHeaders, openDrawer } from '../ui.js';
import { esc, exportRowsToCsv, exportRowsToJson, matchSearch, safeUrl, severityBadge, sortArrow, sortRows, uniqueVals } from '../utils.js';

// =========================================================================
export function renderThreats() {
  const el = document.getElementById('tab-threats');
  const d = state.data;
  const sub = state.threatsSub;

  const subTabs = [
    ['vectors', `Threat Vectors (${d.threats.length})`],
    ['apts', `International APT & Spyware Actors (${d.apts.length})`],
    ['precedents', `Historical Precedents (${d.precedents.length})`],
    ['cisa', `CISA Feeds & Advisories (${d.cisaAdvisories.length})`]
  ];

  let body = '';
  if (sub === 'vectors') {
    const sectors = uniqueVals(d.threats, 'sector');
    const horizons = uniqueVals(d.threats, 'horizon');
    const statuses = uniqueVals(d.threats, 'status');
    const rows = sortRows(
      d.threats.filter(t => {
        if (state.filters.threatSector !== 'All' && t.sector !== state.filters.threatSector) return false;
        if (state.filters.threatSeverity !== 'All' && t.severity !== state.filters.threatSeverity) return false;
        if (state.filters.threatHorizon !== 'All' && t.horizon !== state.filters.threatHorizon) return false;
        if (state.filters.threatStatus !== 'All' && t.status !== state.filters.threatStatus) return false;
        return matchSearch(t, state.search);
      }),
      state.sort.threats
    );

    body = `
      <div class="flex flex-wrap items-center gap-2 text-xs">
        <select id="f-th-sec" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-slate-200">
          <option value="All">All Sectors</option>
          ${sectors.map(s => `<option value="${esc(s)}" ${state.filters.threatSector===s?'selected':''}>${esc(s)}</option>`).join('')}
        </select>
        <select id="f-th-sev" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-slate-200">
          <option value="All">All Severities</option>
          <option value="Critical" ${state.filters.threatSeverity==='Critical'?'selected':''}>Critical</option>
          <option value="High" ${state.filters.threatSeverity==='High'?'selected':''}>High</option>
          <option value="Moderate" ${state.filters.threatSeverity==='Moderate'?'selected':''}>Moderate</option>
        </select>
        <select id="f-th-hor" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-slate-200">
          <option value="All">All Horizons</option>
          ${horizons.map(h => `<option value="${esc(h)}" ${state.filters.threatHorizon===h?'selected':''}>${esc(h)}</option>`).join('')}
        </select>
        <select id="f-th-st" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-slate-200">
          <option value="All">All Statuses</option>
          ${statuses.map(s => `<option value="${esc(s)}" ${state.filters.threatStatus===s?'selected':''}>${esc(s)}</option>`).join('')}
        </select>
        <span class="text-slate-400 ml-auto">${rows.length} vectors • Click any row for mitigations &amp; upside</span>
      </div>
      <div class="intel-card rounded-xl overflow-hidden">
        <div class="overflow-x-auto thin-scroll">
          <table class="w-full text-left text-xs">
            <thead class="border-b border-slate-800 bg-navy-950/70 text-[10px] uppercase tracking-wider text-slate-400">
              <tr>
                <th class="px-3.5 py-2.5 sortable" data-sort="threats:id">Code${sortArrow('threats','id')}</th>
                <th class="px-3.5 py-2.5 sortable" data-sort="threats:sector">Sector / Layer${sortArrow('threats','sector')}</th>
                <th class="px-3.5 py-2.5">Threat Vector</th>
                <th class="px-3.5 py-2.5 sortable" data-sort="threats:severity">Severity${sortArrow('threats','severity')}</th>
                <th class="px-3.5 py-2.5">Probability</th>
                <th class="px-3.5 py-2.5 sortable" data-sort="threats:horizon">Horizon${sortArrow('threats','horizon')}</th>
                <th class="px-3.5 py-2.5 sortable" data-sort="threats:status">Status${sortArrow('threats','status')}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-800/70">
              ${rows.map((t, i) => `
                <tr class="hover:bg-slate-800/40 cursor-pointer transition" data-idx="${i}">
                  <td class="px-3.5 py-2.5 font-mono font-semibold text-sky-300 whitespace-nowrap">${esc(t.id)}</td>
                  <td class="px-3.5 py-2.5 text-slate-300 whitespace-nowrap">${esc(t.sector)}</td>
                  <td class="px-3.5 py-2.5 text-slate-100 max-w-md">${esc(t.vector)}</td>
                  <td class="px-3.5 py-2.5 whitespace-nowrap">${severityBadge(t.severity)}</td>
                  <td class="px-3.5 py-2.5 font-mono text-slate-300 whitespace-nowrap">${esc(t.probability)}</td>
                  <td class="px-3.5 py-2.5 text-slate-300 whitespace-nowrap">${esc(t.horizon)}</td>
                  <td class="px-3.5 py-2.5 whitespace-nowrap"><span class="rounded border border-slate-700 bg-navy-800 px-1.5 py-0.5 text-[10px] text-slate-300">${esc(t.status)}</span></td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;

    el.innerHTML = buildThreatsShell(subTabs, body);
    document.getElementById('f-th-sec').addEventListener('change', e => { state.filters.threatSector = e.target.value; renderThreats(); });
    document.getElementById('f-th-sev').addEventListener('change', e => { state.filters.threatSeverity = e.target.value; renderThreats(); });
    document.getElementById('f-th-hor').addEventListener('change', e => { state.filters.threatHorizon = e.target.value; renderThreats(); });
    document.getElementById('f-th-st').addEventListener('change', e => { state.filters.threatStatus = e.target.value; renderThreats(); });
    bindRowClicks(el, rows, t => openDrawer({
      title: `${t.id}: ${t.vector}`,
      subtitle: `${t.sector} • ${t.horizon}`,
      badges: [severityBadge(t.severity), `<span class="rounded border border-slate-700 bg-navy-800 px-2 py-0.5 text-[10px] text-slate-200">${esc(t.status)}</span>`],
      sections: [
        { type: 'kv', items: [['Probability', esc(t.probability)], ['Horizon', esc(t.horizon)]] },
        { label: 'Affected Entities / Tickers', value: t.affected },
        { label: 'Early-Warning Indicator', value: t.indicator },
        { label: 'Mitigation / Course-Correction Lever', value: t.mitigation },
        { label: 'Growth / Upside Enabler', value: t.upside },
        { label: 'Primary Source / Reference', value: t.reference },
        { type: 'link', label: 'Open Primary Reference', url: t.refUrl }
      ]
    }));
  } else if (sub === 'apts') {
    const origins = uniqueVals(d.apts, 'origin');
    const rows = sortRows(
      d.apts.filter(a => (state.filters.aptOrigin === 'All' || a.origin === state.filters.aptOrigin) && matchSearch(a, state.search)),
      state.sort.apts
    );
    body = `
      <div class="flex flex-wrap items-center gap-2 text-xs">
        <select id="f-apt-orig" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-slate-200">
          <option value="All">All Origins / Ecosystems</option>
          ${origins.map(o => `<option value="${esc(o)}" ${state.filters.aptOrigin===o?'selected':''}>${esc(o)}</option>`).join('')}
        </select>
        <span class="text-slate-400 ml-auto">${rows.length} actors • Public unclassified attributions • Click row for backers &amp; TTPs</span>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        ${rows.map((a, i) => `
          <article class="intel-card intel-card-hover rounded-xl p-4 cursor-pointer flex flex-col justify-between gap-2.5 transition" data-idx="${i}">
            <div class="space-y-1.5">
              <div class="flex items-start justify-between gap-2">
                <h3 class="text-sm font-semibold text-slate-100">${esc(a.actor)}</h3>
                <span class="shrink-0 rounded border border-rose-500/30 bg-rose-500/10 px-1.5 py-0.5 text-[10px] text-rose-300">${esc(a.origin)}</span>
              </div>
              <p class="text-[11px] text-slate-400"><strong class="text-slate-300">Attributed Backer:</strong> ${esc(a.backer)}</p>
              <p class="text-xs text-slate-200 line-clamp-2"><strong class="text-slate-400">Targets:</strong> ${esc(a.targets)}</p>
            </div>
            <div class="border-t border-slate-800/80 pt-2 text-[11px] text-emerald-300 line-clamp-2">
              <strong class="text-slate-400">Beneficiaries:</strong> ${esc(a.beneficiaries)}
            </div>
          </article>`).join('')}
      </div>`;
    el.innerHTML = buildThreatsShell(subTabs, body);
    document.getElementById('f-apt-orig').addEventListener('change', e => { state.filters.aptOrigin = e.target.value; renderThreats(); });
    bindRowClicks(el, rows, a => openDrawer({
      title: a.actor,
      subtitle: a.origin,
      badges: [`<span class="rounded border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[10px] text-rose-300">${esc(a.origin)}</span>`],
      sections: [
        { label: 'Publicly Attributed Backer / Sponsor', value: a.backer },
        { label: 'Support / Infrastructure Pattern', value: a.infrastructure },
        { label: 'Primary Targets / Sectors', value: a.targets },
        { label: 'Primary Beneficiaries (Strategic / Financial)', value: a.beneficiaries },
        { label: 'Notable TTPs / Flagship Operations', value: a.ttps },
        { label: 'Mitigation / Market Beneficiary (Defense/Cyber Spend)', value: a.marketBeneficiary },
        { label: 'Key Public Attribution Source', value: a.source },
        { type: 'link', label: 'Open Attribution Reference', url: a.sourceUrl }
      ]
    }));
  } else if (sub === 'precedents') {
    const rows = d.precedents.filter(p => matchSearch(p, state.search));
    body = `
      <div class="space-y-3">
        ${rows.map((p, i) => `
          <div class="intel-card intel-card-hover rounded-xl p-4 cursor-pointer flex flex-col sm:flex-row sm:items-start gap-4 transition" data-idx="${i}">
            <div class="shrink-0 w-24 font-mono text-sm font-bold text-sky-300">${esc(p.date)}</div>
            <div class="flex-1 space-y-1.5 min-w-0">
              <div class="text-sm font-semibold text-slate-100">${esc(p.event)}</div>
              <div class="text-xs text-amber-300/90"><strong>Sector Impact:</strong> ${esc(p.sectorImpact)}</div>
              <p class="text-xs text-slate-300 leading-relaxed">${esc(p.lesson)}</p>
            </div>
          </div>`).join('')}
      </div>`;
    el.innerHTML = buildThreatsShell(subTabs, body);
    bindRowClicks(el, rows, p => openDrawer({
      title: p.event,
      subtitle: `Historical Precedent • ${p.date}`,
      sections: [
        { label: 'Sector Impact', value: p.sectorImpact },
        { label: 'Lesson for 2027+', value: p.lesson },
        { label: 'Public Source', value: p.source },
        { type: 'link', label: 'Open Reference', url: p.sourceUrl }
      ]
    }));
  } else {
    const advisories = d.cisaAdvisories.filter(a => matchSearch(a, state.search));
    body = `
      <div class="intel-card rounded-xl p-4 border-l-2 border-l-sky-400">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="text-sm font-semibold text-slate-100">2026 DoW Cyber Strategy (Unclassified Summary — Dec 24, 2026)</h3>
            <p class="text-xs text-slate-300 mt-0.5">Explicit warning on adversary frontier SI/AI cyber capabilities, CYBERCOM 2.0 standup, Salt Typhoon carrier defense, and PQC timelines.</p>
          </div>
          <a href="https://media.defense.gov/2026/Dec/24/2004050210/-1/-1/1/2026-CYBER-STRATEGY-UNCLASSIFIED-SUMMARY.PDF" target="_blank" rel="noopener noreferrer" class="rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-medium text-sky-200 hover:bg-sky-500/25">Open PDF ↗</a>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        ${d.cisaFeeds.map(f => `
          <a href="${esc(safeUrl(f.url))}" target="_blank" rel="noopener noreferrer" class="intel-card intel-card-hover rounded-xl p-3.5 block transition">
            <div class="text-[10px] font-mono uppercase tracking-wider text-emerald-400">${esc(f.format)}</div>
            <div class="mt-1 text-xs font-semibold text-slate-100">${esc(f.name)}</div>
            <p class="mt-1 text-[11px] text-slate-400 leading-snug">${esc(f.tracks)}</p>
          </a>`).join('')}
      </div>

      <div class="intel-card rounded-xl overflow-hidden">
        <div class="border-b border-slate-800 px-4 py-2.5 text-xs font-semibold text-slate-200">Recent CISA Advisories, KEVs &amp; Sharing Guidance (Dec 2026)</div>
        <div class="overflow-x-auto thin-scroll">
          <table class="w-full text-left text-xs">
            <thead class="border-b border-slate-800 bg-navy-950/70 text-[10px] uppercase tracking-wider text-slate-400">
              <tr>
                <th class="px-3.5 py-2.5">Date</th>
                <th class="px-3.5 py-2.5">Advisory / CVE ID</th>
                <th class="px-3.5 py-2.5">Title / Target System</th>
                <th class="px-3.5 py-2.5">Attribution</th>
                <th class="px-3.5 py-2.5">Link</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-800/70">
              ${advisories.map((a, i) => `
                <tr class="hover:bg-slate-800/40 cursor-pointer transition" data-idx="${i}">
                  <td class="px-3.5 py-2.5 font-mono text-slate-400 whitespace-nowrap">${esc(a.date)}</td>
                  <td class="px-3.5 py-2.5 font-mono text-amber-300 max-w-xs">${esc(a.advisoryId)}</td>
                  <td class="px-3.5 py-2.5 text-slate-100 max-w-md">${esc(a.title)}</td>
                  <td class="px-3.5 py-2.5 text-slate-300 max-w-xs">${esc(a.attribution)}</td>
                  <td class="px-3.5 py-2.5 whitespace-nowrap" data-stop-prop="1">
                    ${safeUrl(a.url) ? `<a href="${esc(safeUrl(a.url))}" target="_blank" rel="noopener noreferrer" class="text-sky-400 hover:text-sky-300">Open ↗</a>` : '—'}
                  </td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
    el.innerHTML = buildThreatsShell(subTabs, body);
    el.querySelectorAll('[data-stop-prop] a').forEach(a => a.addEventListener('click', e => e.stopPropagation()));
    bindRowClicks(el, advisories, a => openDrawer({
      title: a.advisoryId,
      subtitle: `CISA Communication • ${a.date}`,
      sections: [
        { label: 'Title / Target System', value: a.title },
        { label: 'Related APT / Attribution', value: a.attribution },
        { label: 'Market / Sector Relevance', value: a.relevance },
        { type: 'link', label: 'Open Official CISA URL', url: a.url }
      ]
    }));
  }

  el.querySelectorAll('[data-tsub]').forEach(btn => btn.addEventListener('click', () => {
    state.threatsSub = btn.dataset.tsub;
    renderThreats();
  }));
  bindSortHeaders(el, renderThreats);
  const expMap = {
    vectors: d.threats,
    apts: d.apts,
    precedents: d.precedents,
    cisa: d.cisaAdvisories
  };
  el.querySelector('#export-threats-csv')?.addEventListener('click', () => exportRowsToCsv(`gtrax-threats-${state.threatsSub}.csv`, expMap[state.threatsSub] || []));
  el.querySelector('#export-threats-json')?.addEventListener('click', () => exportRowsToJson(`gtrax-threats-${state.threatsSub}.json`, expMap[state.threatsSub] || []));
}

function buildThreatsShell(subTabs, body) {
  return `
    <div class="flex flex-wrap items-center gap-2">
      ${subTabs.map(([k, lbl]) => `
        <button type="button" data-tsub="${k}" class="rounded-lg border px-3 py-1.5 text-xs font-medium transition ${state.threatsSub===k ? 'border-rose-500/50 bg-rose-500/15 text-rose-200' : 'border-slate-800 bg-navy-850 text-slate-400 hover:text-slate-200'}">${esc(lbl)}</button>
      `).join('')}
      <div class="ml-auto flex items-center gap-1.5">
        <button id="export-threats-csv" type="button" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-[11px] text-slate-300 hover:border-rose-500/40 hover:text-rose-200 transition">CSV</button>
        <button id="export-threats-json" type="button" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-[11px] text-slate-300 hover:border-rose-500/40 hover:text-rose-200 transition">JSON</button>
      </div>
    </div>
    ${body}
  `;
}
