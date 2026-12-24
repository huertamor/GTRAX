import { state } from '../config.js';
import { bindRowClicks, bindSortHeaders, openDrawer } from '../ui.js';
import { chgClass, esc, exportRowsToCsv, exportRowsToJson, fmtBillions, fmtPct, fmtPrice, fmtUsd, matchSearch, severityBadge, sortArrow, sortRows, uniqueVals } from '../utils.js';

// =========================================================================
export function renderMarkets() {
  const el = document.getElementById('tab-markets');
  const d = state.data;
  const sub = state.marketsSub;

  const subTabs = [
    ['primes', `Core Primes & ETFs (${d.corePrimes.length})`],
    ['global', `Global & Defense-Tech (${d.globalTech.length})`],
    ['adjacent', `Adjacent Layers & Macro (${d.adjacentLayers.length})`],
    ['contracts', `Contract & Catalyst Log (${d.contracts.length})`]
  ];

  let content = '';
  if (sub === 'primes') {
    const rows = sortRows(
      d.corePrimes.filter(r =>
        (state.filters.marketsType === 'All' || r.type === state.filters.marketsType) &&
        matchSearch(r, state.search)
      ),
      state.sort.primes
    );
    content = `
      <div class="flex flex-wrap items-center gap-2 text-xs">
        <select id="f-mkt-type" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-slate-200">
          <option value="All">All Types</option>
          <option value="Prime" ${state.filters.marketsType==='Prime'?'selected':''}>Prime</option>
          <option value="ETF" ${state.filters.marketsType==='ETF'?'selected':''}>ETF</option>
        </select>
        <span class="text-slate-400 ml-auto">${rows.length} rows • Click row for notes &amp; fiscal period</span>
      </div>
      <div class="intel-card rounded-xl overflow-hidden">
        <div class="overflow-x-auto thin-scroll">
          <table class="w-full text-left text-xs">
            <thead class="border-b border-slate-800 bg-navy-950/70 text-[10px] uppercase tracking-wider text-slate-400">
              <tr>
                <th class="px-3.5 py-2.5 sortable" data-sort="primes:ticker">Ticker${sortArrow('primes','ticker')}</th>
                <th class="px-3.5 py-2.5 sortable" data-sort="primes:name">Name${sortArrow('primes','name')}</th>
                <th class="px-3.5 py-2.5">Type</th>
                <th class="px-3.5 py-2.5 text-right sortable" data-sort="primes:price">Price${sortArrow('primes','price')}</th>
                <th class="px-3.5 py-2.5 text-right sortable" data-sort="primes:dailyChg">Day %${sortArrow('primes','dailyChg')}</th>
                <th class="px-3.5 py-2.5 text-right sortable" data-sort="primes:pe">P/E${sortArrow('primes','pe')}</th>
                <th class="px-3.5 py-2.5 text-right sortable" data-sort="primes:defRev">Def Rev${sortArrow('primes','defRev')}</th>
                <th class="px-3.5 py-2.5 text-right sortable" data-sort="primes:defPct">% Def${sortArrow('primes','defPct')}</th>
                <th class="px-3.5 py-2.5 text-right sortable" data-sort="primes:backlog">Backlog${sortArrow('primes','backlog')}</th>
                <th class="px-3.5 py-2.5 text-right sortable" data-sort="primes:opMargin">Op Margin${sortArrow('primes','opMargin')}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-800/70">
              ${rows.map((r, i) => `
                <tr class="hover:bg-slate-800/40 cursor-pointer transition" data-idx="${i}">
                  <td class="px-3.5 py-2.5 font-mono font-semibold text-sky-300">${esc(r.ticker)}</td>
                  <td class="px-3.5 py-2.5 text-slate-100 font-medium">${esc(r.name)}</td>
                  <td class="px-3.5 py-2.5"><span class="rounded border ${r.type==='Prime'?'border-sky-500/30 bg-sky-500/10 text-sky-300':'border-indigo-500/30 bg-indigo-500/10 text-indigo-300'} px-1.5 py-0.5 text-[10px]">${esc(r.type)}</span></td>
                  <td class="px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-100">${fmtUsd(r.price)}</td>
                  <td class="px-3.5 py-2.5 text-right font-mono tabular-nums ${chgClass(r.dailyChg)}">${fmtPct(r.dailyChg)}</td>
                  <td class="px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-300">${r.pe !== null ? r.pe.toFixed(2) : '—'}</td>
                  <td class="px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-100">${fmtBillions(r.defRev)}</td>
                  <td class="px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-300">${r.defPct !== null ? fmtPct(r.defPct, false) : '—'}</td>
                  <td class="px-3.5 py-2.5 text-right font-mono tabular-nums text-emerald-300">${fmtBillions(r.backlog)}</td>
                  <td class="px-3.5 py-2.5 text-right font-mono tabular-nums ${chgClass(r.opMargin)}">${r.opMargin !== null ? fmtPct(r.opMargin, true) : '—'}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
    el.innerHTML = buildMarketsShell(subTabs, content);
    bindRowClicks(el, rows, r => openDrawer({
      title: r.name,
      subtitle: `${r.ticker} • ${r.type} • ${r.sourceTab}`,
      badges: [severityBadge(r.type)],
      sections: [
        { type: 'kv', items: [
          ['Live Price', fmtUsd(r.price)],
          ['Daily Change', `<span class="${chgClass(r.dailyChg)}">${fmtPct(r.dailyChg)}</span>`],
          ['52W High / Low', `${fmtUsd(r.high52w)} / ${fmtUsd(r.low52w)}`],
          ['P/E Multiple', r.pe !== null ? r.pe.toFixed(2) + 'x' : '—'],
          ['Defense Rev ($B)', fmtBillions(r.defRev)],
          ['Total Rev ($B)', fmtBillions(r.totalRev)],
          ['Backlog ($B)', fmtBillions(r.backlog)],
          ['Backlog / Def Rev', r.backlogToDefRev !== null ? r.backlogToDefRev.toFixed(2) + 'x' : '—']
        ]},
        { label: 'Notes / Fiscal Period', value: r.notes }
      ]
    }));
  } else if (sub === 'global') {
    const regions = uniqueVals(d.globalTech, 'region');
    const rows = sortRows(
      d.globalTech.filter(r =>
        (state.filters.marketsRegion === 'All' || r.region === state.filters.marketsRegion) &&
        matchSearch(r, state.search)
      ),
      state.sort.global
    );
    content = `
      <div class="flex flex-wrap items-center gap-2 text-xs">
        <select id="f-mkt-region" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-slate-200">
          <option value="All">All Regions</option>
          ${regions.map(reg => `<option value="${esc(reg)}" ${state.filters.marketsRegion===reg?'selected':''}>${esc(reg)}</option>`).join('')}
        </select>
        <span class="text-slate-400 ml-auto">${rows.length} rows • Local exchange quotes where available</span>
      </div>
      <div class="intel-card rounded-xl overflow-hidden">
        <div class="overflow-x-auto thin-scroll">
          <table class="w-full text-left text-xs">
            <thead class="border-b border-slate-800 bg-navy-950/70 text-[10px] uppercase tracking-wider text-slate-400">
              <tr>
                <th class="px-3.5 py-2.5 sortable" data-sort="global:region">Region${sortArrow('global','region')}</th>
                <th class="px-3.5 py-2.5 sortable" data-sort="global:name">Company${sortArrow('global','name')}</th>
                <th class="px-3.5 py-2.5 sortable" data-sort="global:ticker">Ticker${sortArrow('global','ticker')}</th>
                <th class="px-3.5 py-2.5">Segment / Pole</th>
                <th class="px-3.5 py-2.5 text-right sortable" data-sort="global:price">Price${sortArrow('global','price')}</th>
                <th class="px-3.5 py-2.5 text-right sortable" data-sort="global:dailyChg">Day %${sortArrow('global','dailyChg')}</th>
                <th class="px-3.5 py-2.5 text-right sortable" data-sort="global:defRev">Def Rev${sortArrow('global','defRev')}</th>
                <th class="px-3.5 py-2.5 text-right sortable" data-sort="global:yoyGrowth">YoY Growth${sortArrow('global','yoyGrowth')}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-800/70">
              ${rows.map((r, i) => `
                <tr class="hover:bg-slate-800/40 cursor-pointer transition" data-idx="${i}">
                  <td class="px-3.5 py-2.5 text-slate-300">${esc(r.region)}</td>
                  <td class="px-3.5 py-2.5 text-slate-100 font-medium">${esc(r.name)}</td>
                  <td class="px-3.5 py-2.5 font-mono text-sky-300">${esc(r.ticker)}</td>
                  <td class="px-3.5 py-2.5 text-slate-400">${esc(r.segment)}</td>
                  <td class="px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-200">${fmtPrice(r.price)}</td>
                  <td class="px-3.5 py-2.5 text-right font-mono tabular-nums ${chgClass(r.dailyChg)}">${fmtPct(r.dailyChg)}</td>
                  <td class="px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-100">${fmtBillions(r.defRev)}</td>
                  <td class="px-3.5 py-2.5 text-right font-mono tabular-nums ${chgClass(r.yoyGrowth)}">${fmtPct(r.yoyGrowth)}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
    el.innerHTML = buildMarketsShell(subTabs, content);
    bindRowClicks(el, rows, r => openDrawer({
      title: r.name,
      subtitle: `${r.ticker} • ${r.region} • ${r.segment}`,
      sections: [
        { type: 'kv', items: [
          ['Live Price (Local)', fmtPrice(r.price)],
          ['Daily Change', `<span class="${chgClass(r.dailyChg)}">${fmtPct(r.dailyChg)}</span>`],
          ['Defense Rev ($B)', fmtBillions(r.defRev)],
          ['YoY Growth', `<span class="${chgClass(r.yoyGrowth)}">${fmtPct(r.yoyGrowth)}</span>`]
        ]},
        { label: 'Key Programs / Export Footprint', value: r.programs },
        { label: 'Key Risk / Catalyst', value: r.catalyst }
      ]
    }));
  } else if (sub === 'adjacent') {
    const rows = sortRows(d.adjacentLayers.filter(r => matchSearch(r, state.search)), state.sort.adjacent);
    content = `
      <div class="intel-card rounded-xl overflow-hidden">
        <div class="overflow-x-auto thin-scroll">
          <table class="w-full text-left text-xs">
            <thead class="border-b border-slate-800 bg-navy-950/70 text-[10px] uppercase tracking-wider text-slate-400">
              <tr>
                <th class="px-3.5 py-2.5 sortable" data-sort="adjacent:layer">Layer${sortArrow('adjacent','layer')}</th>
                <th class="px-3.5 py-2.5">Sub-sector</th>
                <th class="px-3.5 py-2.5 sortable" data-sort="adjacent:ticker">Proxy / Ticker${sortArrow('adjacent','ticker')}</th>
                <th class="px-3.5 py-2.5 text-right sortable" data-sort="adjacent:price">Price${sortArrow('adjacent','price')}</th>
                <th class="px-3.5 py-2.5 text-right sortable" data-sort="adjacent:dailyChg">Day %${sortArrow('adjacent','dailyChg')}</th>
                <th class="px-3.5 py-2.5">Lead / Lag</th>
                <th class="px-3.5 py-2.5">Transmission Mechanism</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-800/70">
              ${rows.map((r, i) => `
                <tr class="hover:bg-slate-800/40 cursor-pointer transition" data-idx="${i}">
                  <td class="px-3.5 py-2.5 text-sky-300 font-medium">${esc(r.layer)}</td>
                  <td class="px-3.5 py-2.5 text-slate-100">${esc(r.subsector)}</td>
                  <td class="px-3.5 py-2.5 font-mono text-slate-200">${esc(r.ticker)}</td>
                  <td class="px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-100">${fmtPrice(r.price)}</td>
                  <td class="px-3.5 py-2.5 text-right font-mono tabular-nums ${chgClass(r.dailyChg)}">${fmtPct(r.dailyChg)}</td>
                  <td class="px-3.5 py-2.5 text-slate-300 whitespace-nowrap">${esc(r.leadLag)}</td>
                  <td class="px-3.5 py-2.5 text-slate-400 max-w-md truncate">${esc(r.mechanism)}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
    el.innerHTML = buildMarketsShell(subTabs, content);
    bindRowClicks(el, rows, r => openDrawer({
      title: r.subsector,
      subtitle: `${r.layer} • ${r.ticker}`,
      sections: [
        { type: 'kv', items: [
          ['Live Price', fmtPrice(r.price)],
          ['Daily Change', `<span class="${chgClass(r.dailyChg)}">${fmtPct(r.dailyChg)}</span>`],
          ['52W High / Low', `${fmtPrice(r.high52w)} / ${fmtPrice(r.low52w)}`],
          ['Lead / Lag vs Primes', esc(r.leadLag)]
        ]},
        { label: 'Transmission Mechanism', value: r.mechanism }
      ]
    }));
  } else {
    const rows = sortRows(d.contracts.filter(r => matchSearch(r, state.search)), state.sort.contracts);
    content = `
      <div class="intel-card rounded-xl overflow-hidden">
        <div class="overflow-x-auto thin-scroll">
          <table class="w-full text-left text-xs">
            <thead class="border-b border-slate-800 bg-navy-950/70 text-[10px] uppercase tracking-wider text-slate-400">
              <tr>
                <th class="px-3.5 py-2.5 sortable" data-sort="contracts:date">Date${sortArrow('contracts','date')}</th>
                <th class="px-3.5 py-2.5 sortable" data-sort="contracts:entity">Entity${sortArrow('contracts','entity')}</th>
                <th class="px-3.5 py-2.5">Region</th>
                <th class="px-3.5 py-2.5">Type</th>
                <th class="px-3.5 py-2.5 text-right sortable" data-sort="contracts:valueB">Value ($B)${sortArrow('contracts','valueB')}</th>
                <th class="px-3.5 py-2.5 text-right sortable" data-sort="contracts:pctAnnualRev">% Ann. Rev${sortArrow('contracts','pctAnnualRev')}</th>
                <th class="px-3.5 py-2.5">Details</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-800/70">
              ${rows.map((r, i) => `
                <tr class="hover:bg-slate-800/40 cursor-pointer transition" data-idx="${i}">
                  <td class="px-3.5 py-2.5 font-mono text-slate-400 whitespace-nowrap">${esc(r.date)}</td>
                  <td class="px-3.5 py-2.5 text-slate-100 font-medium">${esc(r.entity)}</td>
                  <td class="px-3.5 py-2.5 text-slate-300">${esc(r.region)}</td>
                  <td class="px-3.5 py-2.5"><span class="rounded border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 text-[10px] text-sky-300">${esc(r.type)}</span></td>
                  <td class="px-3.5 py-2.5 text-right font-mono tabular-nums text-emerald-300">${fmtBillions(r.valueB)}</td>
                  <td class="px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-300">${r.pctAnnualRev !== null ? fmtPct(r.pctAnnualRev, false) : '—'}</td>
                  <td class="px-3.5 py-2.5 text-slate-300 max-w-md truncate">${esc(r.details)}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
    el.innerHTML = buildMarketsShell(subTabs, content);
    bindRowClicks(el, rows, openContractDrawer);
  }

  // Bind sub-tabs, filters, sort headers
  el.querySelectorAll('[data-sub]').forEach(btn => btn.addEventListener('click', () => {
    state.marketsSub = btn.dataset.sub;
    renderMarkets();
  }));
  const ft = document.getElementById('f-mkt-type');
  if (ft) ft.addEventListener('change', e => { state.filters.marketsType = e.target.value; renderMarkets(); });
  const fr = document.getElementById('f-mkt-region');
  if (fr) fr.addEventListener('change', e => { state.filters.marketsRegion = e.target.value; renderMarkets(); });
  bindSortHeaders(el, renderMarkets);
  const expMap = {
    primes: d.corePrimes,
    global: d.globalTech,
    adjacent: d.adjacentLayers,
    contracts: d.contracts
  };
  el.querySelector('#export-markets-csv')?.addEventListener('click', () => exportRowsToCsv(`gtrax-${state.marketsSub}.csv`, expMap[state.marketsSub] || []));
  el.querySelector('#export-markets-json')?.addEventListener('click', () => exportRowsToJson(`gtrax-${state.marketsSub}.json`, expMap[state.marketsSub] || []));
}

export function openContractDrawer(r) {
  openDrawer({
    title: r.entity,
    subtitle: `${r.date} • ${r.region} • ${r.registry}`,
    badges: [`<span class="rounded border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[10px] text-sky-300">${esc(r.type)}</span>`],
    sections: [
      { type: 'kv', items: [
        ['Award / Value ($B)', fmtBillions(r.valueB)],
        ['% of Annual Def Rev', r.pctAnnualRev !== null ? fmtPct(r.pctAnnualRev, false) : '—']
      ]},
      { label: 'Details', value: r.details },
      { label: 'Analyst Takeaway', value: r.takeaway },
      { type: 'link', label: 'Open Primary Source URL', url: r.url }
    ]
  });
}

function buildMarketsShell(subTabs, content) {
  return `
    <div class="flex flex-wrap items-center gap-2">
      ${subTabs.map(([k, lbl]) => `
        <button type="button" data-sub="${k}" class="rounded-lg border px-3 py-1.5 text-xs font-medium transition ${state.marketsSub===k ? 'border-sky-500/50 bg-sky-500/15 text-sky-200' : 'border-slate-800 bg-navy-850 text-slate-400 hover:text-slate-200'}">${esc(lbl)}</button>
      `).join('')}
      <div class="ml-auto flex items-center gap-1.5">
        <button id="export-markets-csv" type="button" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-[11px] text-slate-300 hover:border-sky-500/40 hover:text-sky-200 transition">CSV</button>
        <button id="export-markets-json" type="button" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-[11px] text-slate-300 hover:border-sky-500/40 hover:text-sky-200 transition">JSON</button>
      </div>
    </div>
    ${content}
  `;
}
