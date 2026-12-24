import { state } from '../config.js';
import { CHART_GRID, CHART_TICK, bindRowClicks, bindSortHeaders, destroyChart, openDrawer } from '../ui.js';
import { biasBadge, copyText, esc, exportRowsToCsv, exportRowsToJson, matchSearch, safeUrl, sortArrow, sortRows, uniqueVals } from '../utils.js';

// =========================================================================
function discBadge(d) {
  const s = String(d || '').toUpperCase();
  if (s === 'SIGINT') return '<span class="rounded border border-cyan-500/40 bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-300">SIGINT</span>';
  if (s === 'HUMINT') return '<span class="rounded border border-violet-500/40 bg-violet-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-violet-300">HUMINT</span>';
  return '<span class="rounded border border-sky-500/40 bg-sky-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-sky-300">OSINT</span>';
}
function chTypeBadge(t) {
  const s = String(t || '');
  if (s === 'Open-Spectrum Portal') return '<span class="rounded border border-emerald-500/35 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] text-emerald-300">Open-Spectrum</span>';
  if (s === 'Registry / Filing') return '<span class="rounded border border-indigo-500/35 bg-indigo-500/10 px-1.5 py-0.5 text-[10px] text-indigo-300">Registry / Filing</span>';
  if (s === 'Social Media') return '<span class="rounded border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 text-[10px] text-amber-300">Social Media</span>';
  return '<span class="rounded border border-slate-600/60 bg-slate-800/70 px-1.5 py-0.5 text-[10px] text-slate-200">Website</span>';
}

export function renderSources() {
  const el = document.getElementById('tab-sources');
  const d = state.data;
  const bp = d.intelBlueprint || [];
  const sub = state.sourcesSub;

  let body = '';
  if (sub === 'blueprint') {
    const platforms = uniqueVals(bp, 'platform');
    const spheres = uniqueVals(bp, 'sphere');
    const biases = uniqueVals(bp, 'biasTier');
    const chTypes = ['All', 'Social Media', 'Website', 'Open-Spectrum Portal', 'Registry / Filing'];
    const domains = ['All', 'Space', 'Naval', 'Territorial', 'Cyber', 'Cross-Domain'];

    const domainBadge = dom => {
      const s = String(dom || '');
      if (s === 'Space') return '<span class="rounded border border-purple-500/40 bg-purple-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-purple-300">Space</span>';
      if (s === 'Naval') return '<span class="rounded border border-blue-500/40 bg-blue-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-blue-300">Naval</span>';
      if (s === 'Territorial') return '<span class="rounded border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">Territorial</span>';
      if (s === 'Cyber') return '<span class="rounded border border-rose-500/40 bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-rose-300">Cyber</span>';
      return '<span class="rounded border border-slate-600/60 bg-slate-700/40 px-1.5 py-0.5 text-[10px] font-medium text-slate-200">Cross-Domain</span>';
    };

    const rows = sortRows(
      bp.filter(b => {
        if (state.filters.bpDomain !== 'All') {
          const cov = String(b.coveredDomains || b.domain || '');
          if (b.domain !== state.filters.bpDomain && !cov.includes(state.filters.bpDomain)) return false;
        }
        if (state.filters.bpSphere !== 'All' && b.sphere !== state.filters.bpSphere) return false;
        if (state.filters.bpChannelType !== 'All' && b.channelType !== state.filters.bpChannelType) return false;
        if (state.filters.bpPlatform !== 'All' && b.platform !== state.filters.bpPlatform) return false;
        if (state.filters.bpDiscipline !== 'All' && b.discipline !== state.filters.bpDiscipline) return false;
        if (state.filters.bpAccess !== 'All' && b.accessTier !== state.filters.bpAccess) return false;
        if (state.filters.bpBias !== 'All' && b.biasTier !== state.filters.bpBias) return false;
        return matchSearch(b, state.search);
      }),
      state.sort.blueprint
    );

    const osintN = bp.filter(x => x.discipline === 'OSINT').length;
    const sigintN = bp.filter(x => x.discipline === 'SIGINT').length;
    const humintN = bp.filter(x => x.discipline === 'HUMINT').length;

    body = `
      <!-- Tradecraft & Anti-Deception Workflow Strip -->
      <div class="intel-card rounded-xl p-3.5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 text-[11px]">
        <div class="rounded-lg border border-sky-500/20 bg-sky-500/5 p-2.5">
          <div class="font-semibold text-sky-300 mb-0.5">1. Multipolar Triangulation</div>
          <p class="text-slate-300 leading-snug">Require 2+ independent sources across distinct Spheres of Influence before promoting any claim to verified fact.</p>
        </div>
        <div class="rounded-lg border border-cyan-500/20 bg-cyan-500/5 p-2.5">
          <div class="font-semibold text-cyan-300 mb-0.5">2. Geo &amp; Chronolocation</div>
          <p class="text-slate-300 leading-snug">Verify imagery/clips via shadow angles, landmarks, Space-Track/Copernicus passes, NASA FIRMS, and UKMTO coordinates.</p>
        </div>
        <div class="rounded-lg border border-amber-500/20 bg-amber-500/5 p-2.5">
          <div class="font-semibold text-amber-300 mb-0.5">3. Uniform Skepticism &amp; Bias Tags</div>
          <p class="text-slate-300 leading-snug">Apply identical scrutiny to Western ministries, prime PR, allied think tanks, non-aligned portals, and near-peer state media.</p>
        </div>
        <div class="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-2.5">
          <div class="font-semibold text-emerald-300 mb-0.5">4. Lawful Open-Spectrum Only</div>
          <p class="text-slate-300 leading-snug">Strictly public OSINT, passive unencrypted RF/ADS-B/AIS, and open-source HUMINT. Zero dark web, zero private scraping.</p>
        </div>
      </div>

      <!-- Visual Breakdown Charts: Domains & Spheres of Influence -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        <div class="intel-card rounded-xl p-3.5">
          <div class="flex items-center justify-between mb-2">
            <h3 class="text-xs font-semibold text-slate-100">Collection Nodes by Operational Domain</h3>
            <span class="font-mono text-[10px] text-slate-400">OSINT ${osintN} • SIGINT ${sigintN} • HUMINT ${humintN}</span>
          </div>
          <div class="relative h-44"><canvas id="chart-bp-domains"></canvas></div>
        </div>
        <div class="intel-card rounded-xl p-3.5">
          <div class="flex items-center justify-between mb-2">
            <h3 class="text-xs font-semibold text-slate-100">Collection Nodes by Sphere of Influence</h3>
            <span class="font-mono text-[10px] text-slate-400">${bp.length} total multipolar nodes</span>
          </div>
          <div class="relative h-44"><canvas id="chart-bp-spheres"></canvas></div>
        </div>
      </div>

      <!-- Operational Domain Pill Toggle -->
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-[10px] font-mono uppercase tracking-wider text-slate-400 mr-1">Domain:</span>
          ${domains.map(dm => {
            const cnt = dm === 'All' ? bp.length : bp.filter(x => x.domain === dm || String(x.coveredDomains || '').includes(dm)).length;
            const active = state.filters.bpDomain === dm;
            return `<button type="button" data-bpdomain="${esc(dm)}" class="rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${active ? 'border-purple-400/60 bg-purple-500/20 text-purple-100' : 'border-slate-700/80 bg-navy-850 text-slate-400 hover:text-slate-200'}">${esc(dm)} <span class="opacity-70 font-mono">(${cnt})</span></button>`;
          }).join('')}
        </div>
      </div>

      <!-- Channel Type Pill Toggle -->
      <div class="flex flex-wrap items-center gap-1.5">
        <span class="text-[10px] font-mono uppercase tracking-wider text-slate-400 mr-1">Channel:</span>
        ${chTypes.map(ct => {
          const cnt = ct === 'All' ? bp.length : bp.filter(x => x.channelType === ct).length;
          const active = state.filters.bpChannelType === ct;
          return `<button type="button" data-chtype="${esc(ct)}" class="rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${active ? 'border-sky-400/60 bg-sky-500/20 text-sky-100' : 'border-slate-700/80 bg-navy-850 text-slate-400 hover:text-slate-200'}">${esc(ct)} <span class="opacity-70 font-mono">(${cnt})</span></button>`;
        }).join('')}
      </div>

      <!-- Multi-Facet Filter Bar -->
      <div class="flex flex-wrap items-center gap-2 text-xs">
        <select id="f-bp-sph" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-slate-200">
          <option value="All">All Spheres of Influence</option>
          ${spheres.map(sp => `<option value="${esc(sp)}" ${state.filters.bpSphere===sp?'selected':''}>${esc(sp)}</option>`).join('')}
        </select>
        <select id="f-bp-disc" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-slate-200">
          <option value="All">All Disciplines</option>
          <option value="OSINT" ${state.filters.bpDiscipline==='OSINT'?'selected':''}>OSINT (Open-Source)</option>
          <option value="SIGINT" ${state.filters.bpDiscipline==='SIGINT'?'selected':''}>SIGINT (Open-Spectrum)</option>
          <option value="HUMINT" ${state.filters.bpDiscipline==='HUMINT'?'selected':''}>HUMINT (Public/Ethical)</option>
        </select>
        <select id="f-bp-plat" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-slate-200">
          <option value="All">All Platforms / Categories</option>
          ${platforms.map(p => `<option value="${esc(p)}" ${state.filters.bpPlatform===p?'selected':''}>${esc(p)}</option>`).join('')}
        </select>
        <select id="f-bp-acc" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-slate-200">
          <option value="All">All Access Tiers</option>
          <option value="Free" ${state.filters.bpAccess==='Free'?'selected':''}>Free</option>
          <option value="Freemium" ${state.filters.bpAccess==='Freemium'?'selected':''}>Freemium</option>
          <option value="Paid" ${state.filters.bpAccess==='Paid'?'selected':''}>Paid</option>
        </select>
        <select id="f-bp-bias" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-slate-200 max-w-xs">
          <option value="All">All Bias / Reliability Tiers</option>
          ${biases.map(b => `<option value="${esc(b)}" ${state.filters.bpBias===b?'selected':''}>${esc(b)}</option>`).join('')}
        </select>
        <button id="f-bp-reset" type="button" class="rounded-lg border border-slate-700 bg-navy-900 px-2.5 py-1.5 text-[11px] text-slate-300 hover:border-sky-500/40 hover:text-sky-200">Reset</button>
        <span class="text-slate-400 ml-auto font-mono">${rows.length} / ${bp.length}</span>
      </div>

      <!-- Blueprint Cards Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        ${rows.map((b, i) => `
          <article class="intel-card intel-card-hover rounded-xl p-4 flex flex-col justify-between gap-3 cursor-pointer transition" data-idx="${i}">
            <div class="space-y-2">
              <div class="flex flex-wrap items-center justify-between gap-1.5">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="font-mono text-[10px] text-slate-400">${esc(b.id)}</span>
                  ${domainBadge(b.domain)}
                  ${discBadge(b.discipline)}
                  ${chTypeBadge(b.channelType)}
                </div>
                <span class="rounded border border-slate-700 bg-navy-900 px-1.5 py-0.5 text-[10px] text-slate-300">${esc(b.accessTier)}</span>
              </div>
              <div>
                <h3 class="text-sm font-semibold text-slate-100 leading-snug">${esc(b.name)}</h3>
                <div class="mt-0.5 text-[11px] text-sky-300/90">${esc(b.sphere)} <span class="text-slate-500">•</span> <span class="text-slate-400">${esc(b.platform)}</span></div>
              </div>
              <div class="text-[11px]">${biasBadge(b.biasTier)}</div>
              <p class="text-xs text-slate-300 line-clamp-2 leading-relaxed">${esc(b.signals)}</p>

              <!-- Ready-to-Copy Query / Operator Template -->
              <div class="rounded-lg border border-slate-800 bg-navy-950/90 p-2" data-stop-prop="1">
                <div class="flex items-center justify-between gap-2 mb-1">
                  <span class="text-[9px] font-mono uppercase tracking-wider text-slate-500">Query / Operator Template</span>
                  <button type="button" data-copy-q="${esc(b.queryTemplate)}" class="rounded border border-slate-700 bg-navy-850 px-1.5 py-0.5 text-[10px] text-sky-300 hover:border-sky-500/50 hover:text-sky-100 transition">Copy</button>
                </div>
                <code class="block font-mono text-[10px] text-sky-200/90 break-words line-clamp-2">${esc(b.queryTemplate)}</code>
              </div>
            </div>

            <div class="flex items-center justify-between gap-2 border-t border-slate-800/80 pt-2 text-[11px]" data-stop-prop="1">
              <span class="text-slate-400 truncate max-w-[70%]" title="Covered Domains: ${esc(b.coveredDomains || b.domain)}">Domains: ${esc(b.coveredDomains || b.domain)}</span>
              ${safeUrl(b.url)
                ? `<a href="${esc(safeUrl(b.url))}" target="_blank" rel="noopener noreferrer" class="shrink-0 text-sky-400 hover:text-sky-300 font-medium">Open ↗</a>`
                : `<span class="text-slate-500">—</span>`}
            </div>
          </article>
        `).join('')}
      </div>
      ${rows.length === 0 ? `<div class="intel-card rounded-xl p-8 text-center text-xs text-slate-400">No blueprint entries match these filters. Try resetting filters or clearing search.</div>` : ''}
    `;

    el.innerHTML = buildSourcesShell(d, body);
    el.querySelectorAll('[data-bpdomain]').forEach(btn => btn.addEventListener('click', () => {
      state.filters.bpDomain = btn.dataset.bpdomain; renderSources();
    }));
    el.querySelectorAll('[data-chtype]').forEach(btn => btn.addEventListener('click', () => {
      state.filters.bpChannelType = btn.dataset.chtype; renderSources();
    }));
    document.getElementById('f-bp-sph').addEventListener('change', e => { state.filters.bpSphere = e.target.value; renderSources(); });
    document.getElementById('f-bp-disc').addEventListener('change', e => { state.filters.bpDiscipline = e.target.value; renderSources(); });
    document.getElementById('f-bp-plat').addEventListener('change', e => { state.filters.bpPlatform = e.target.value; renderSources(); });
    document.getElementById('f-bp-acc').addEventListener('change', e => { state.filters.bpAccess = e.target.value; renderSources(); });
    document.getElementById('f-bp-bias').addEventListener('change', e => { state.filters.bpBias = e.target.value; renderSources(); });
    document.getElementById('f-bp-reset').addEventListener('click', () => {
      state.filters.bpDomain = 'All';
      state.filters.bpSphere = 'All';
      state.filters.bpChannelType = 'All';
      state.filters.bpPlatform = 'All';
      state.filters.bpDiscipline = 'All';
      state.filters.bpAccess = 'All';
      state.filters.bpBias = 'All';
      renderSources();
    });
    el.querySelectorAll('[data-copy-q]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        copyText(btn.dataset.copyQ);
      });
    });
    el.querySelectorAll('[data-stop-prop]').forEach(box => box.addEventListener('click', e => e.stopPropagation()));
    bindRowClicks(el, rows, b => openDrawer({
      title: b.name,
      subtitle: `${b.id} • ${b.platform} • ${b.sphere}`,
      badges: [domainBadge(b.domain), discBadge(b.discipline), chTypeBadge(b.channelType), biasBadge(b.biasTier)],
      sections: [
        { type: 'kv', items: [['Covered Domains', esc(b.coveredDomains || b.domain)], ['Access Tier', esc(b.accessTier)], ['Sphere of Influence', esc(b.sphere)], ['Region / Pole', esc(b.region)]] },
        { label: 'Ready-to-Copy Query / Operator Template', value: b.queryTemplate },
        { label: 'What It Signals', value: b.signals },
        { label: 'Verification & Anti-Deception Protocol', value: b.tradecraft },
        { type: 'link', label: 'Open Official Entry Point', url: b.url }
      ]
    }));

    // Render Blueprint Charts
    if (typeof Chart !== 'undefined') {
      destroyChart('bpDomains');
      const dLabels = ['Space', 'Naval', 'Territorial', 'Cyber', 'Cross-Domain'];
      state.charts.bpDomains = new Chart(document.getElementById('chart-bp-domains'), {
        type: 'bar',
        data: {
          labels: dLabels,
          datasets: [{
            label: 'Primary Domain Nodes',
            data: dLabels.map(l => bp.filter(x => x.domain === l).length),
            backgroundColor: ['#a855f7', '#3b82f6', '#10b981', '#f43f5e', '#64748b'],
            borderRadius: 4
          }]
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { ticks: { color: '#cbd5e1', font: { size: 10 } }, grid: { display: false } },
            y: { ticks: { color: CHART_TICK, stepSize: 5 }, grid: { color: CHART_GRID } }
          }
        }
      });

      destroyChart('bpSpheres');
      const sLabels = uniqueVals(bp, 'sphere');
      state.charts.bpSpheres = new Chart(document.getElementById('chart-bp-spheres'), {
        type: 'bar',
        data: {
          labels: sLabels.map(s => s.length > 26 ? s.slice(0, 24) + '…' : s),
          datasets: [{
            label: 'Nodes',
            data: sLabels.map(s => bp.filter(x => x.sphere === s).length),
            backgroundColor: 'rgba(56, 189, 248, 0.8)',
            borderRadius: 3
          }]
        },
        options: {
          indexAxis: 'y', responsive: true, maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { ticks: { color: CHART_TICK }, grid: { color: CHART_GRID } },
            y: { ticks: { color: '#cbd5e1', font: { size: 9 } }, grid: { display: false } }
          }
        }
      });
    }
  } else if (sub === 'directory') {
    const regions = uniqueVals(d.sources, 'region');
    const types = uniqueVals(d.sources, 'type');
    const rows = sortRows(
      d.sources.filter(s => {
        if (state.filters.srcRegion !== 'All' && s.region !== state.filters.srcRegion) return false;
        if (state.filters.srcType !== 'All' && s.type !== state.filters.srcType) return false;
        return matchSearch(s, state.search);
      }),
      state.sort.directory
    );
    body = `
      <div class="flex flex-wrap items-center gap-2 text-xs">
        <select id="f-src-reg" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-slate-200">
          <option value="All">All Regions / Poles</option>
          ${regions.map(r => `<option value="${esc(r)}" ${state.filters.srcRegion===r?'selected':''}>${esc(r)}</option>`).join('')}
        </select>
        <select id="f-src-type" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-slate-200">
          <option value="All">All Source Types</option>
          ${types.map(t => `<option value="${esc(t)}" ${state.filters.srcType===t?'selected':''}>${esc(t)}</option>`).join('')}
        </select>
        <span class="text-slate-400 ml-auto">${rows.length} / ${d.sources.length} registries</span>
      </div>
      <div class="intel-card rounded-xl overflow-hidden">
        <div class="overflow-x-auto thin-scroll max-h-[68vh]">
          <table class="w-full text-left text-xs">
            <thead class="sticky top-0 z-10 border-b border-slate-800 bg-navy-950 text-[10px] uppercase tracking-wider text-slate-400">
              <tr>
                <th class="px-3.5 py-2.5 sortable" data-sort="directory:region">Region / Pole${sortArrow('directory','region')}</th>
                <th class="px-3.5 py-2.5 sortable" data-sort="directory:name">Source Name${sortArrow('directory','name')}</th>
                <th class="px-3.5 py-2.5 sortable" data-sort="directory:type">Type${sortArrow('directory','type')}</th>
                <th class="px-3.5 py-2.5">Update Freq</th>
                <th class="px-3.5 py-2.5">Lag / Opacity Risk</th>
                <th class="px-3.5 py-2.5">Link</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-800/60">
              ${rows.map((s, i) => `
                <tr class="hover:bg-slate-800/40 cursor-pointer transition" data-idx="${i}">
                  <td class="px-3.5 py-2 text-slate-300 whitespace-nowrap">${esc(s.region)}</td>
                  <td class="px-3.5 py-2 text-slate-100 font-medium">${esc(s.name)}</td>
                  <td class="px-3.5 py-2 text-sky-300">${esc(s.type)}</td>
                  <td class="px-3.5 py-2 text-slate-400">${esc(s.frequency)}</td>
                  <td class="px-3.5 py-2 text-slate-300 max-w-xs truncate">${esc(s.lagRisk)}</td>
                  <td class="px-3.5 py-2 whitespace-nowrap" data-stop-prop="1">
                    ${safeUrl(s.url) ? `<a href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener noreferrer" class="text-sky-400 hover:text-sky-300">Open ↗</a>` : '—'}
                  </td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
    el.innerHTML = buildSourcesShell(d, body);
    document.getElementById('f-src-reg').addEventListener('change', e => { state.filters.srcRegion = e.target.value; renderSources(); });
    document.getElementById('f-src-type').addEventListener('change', e => { state.filters.srcType = e.target.value; renderSources(); });
    el.querySelectorAll('[data-stop-prop] a').forEach(a => a.addEventListener('click', e => e.stopPropagation()));
    bindRowClicks(el, rows, s => openDrawer({
      title: s.name,
      subtitle: `${s.region} • ${s.type}`,
      sections: [
        { type: 'kv', items: [['Update Frequency', esc(s.frequency)], ['Lag / Opacity Risk', esc(s.lagRisk)]] },
        { label: 'What It Signals', value: s.signals },
        { type: 'link', label: 'Open Official Source URL', url: s.url }
      ]
    }));
  } else {
    const regions = uniqueVals(d.telegram, 'region');
    const cats = uniqueVals(d.telegram, 'category');
    const biases = uniqueVals(d.telegram, 'biasTag');
    const rows = sortRows(
      d.telegram.filter(t => {
        if (state.filters.tgRegion !== 'All' && t.region !== state.filters.tgRegion) return false;
        if (state.filters.tgCategory !== 'All' && t.category !== state.filters.tgCategory) return false;
        if (state.filters.tgBias !== 'All' && t.biasTag !== state.filters.tgBias) return false;
        const isVer = /verified/i.test(t.verified) && !/unverified/i.test(t.verified);
        if (state.filters.tgVerified === 'Verified' && !isVer) return false;
        if (state.filters.tgVerified === 'Unverified' && isVer) return false;
        return matchSearch(t, state.search);
      }),
      state.sort.telegram
    );

    body = `
      <div class="rounded-lg border border-amber-500/25 bg-amber-500/5 px-3.5 py-2 text-[11px] text-amber-200/90">
        All ${d.telegram.length} deduplicated Telegram channels preserved intact. Treat Telegram &amp; partisan feeds strictly as early-warning sensors — corroborate independently before reporting.
      </div>
      <div class="flex flex-wrap items-center gap-2 text-xs">
        <select id="f-tg-reg" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-slate-200">
          <option value="All">All Regions</option>
          ${regions.map(r => `<option value="${esc(r)}" ${state.filters.tgRegion===r?'selected':''}>${esc(r)}</option>`).join('')}
        </select>
        <select id="f-tg-cat" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-slate-200">
          <option value="All">All Categories</option>
          ${cats.map(c => `<option value="${esc(c)}" ${state.filters.tgCategory===c?'selected':''}>${esc(c)}</option>`).join('')}
        </select>
        <select id="f-tg-ver" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-slate-200">
          <option value="All">All Verification</option>
          <option value="Verified" ${state.filters.tgVerified==='Verified'?'selected':''}>Verified (Blue Check)</option>
          <option value="Unverified" ${state.filters.tgVerified==='Unverified'?'selected':''}>Unverified</option>
        </select>
        <select id="f-tg-bias" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-slate-200 max-w-xs">
          <option value="All">All Bias / Reliability Tags</option>
          ${biases.map(b => `<option value="${esc(b)}" ${state.filters.tgBias===b?'selected':''}>${esc(b)}</option>`).join('')}
        </select>
        <span class="text-slate-400 ml-auto font-mono">${rows.length} / ${d.telegram.length} channels</span>
      </div>
      <div class="intel-card rounded-xl overflow-hidden">
        <div class="overflow-x-auto thin-scroll max-h-[65vh]">
          <table class="w-full text-left text-xs">
            <thead class="sticky top-0 z-10 border-b border-slate-800 bg-navy-950 text-[10px] uppercase tracking-wider text-slate-400">
              <tr>
                <th class="px-3.5 py-2.5 sortable" data-sort="telegram:name">Channel Name${sortArrow('telegram','name')}</th>
                <th class="px-3.5 py-2.5 sortable" data-sort="telegram:region">Region / Pole${sortArrow('telegram','region')}</th>
                <th class="px-3.5 py-2.5 sortable" data-sort="telegram:category">Category${sortArrow('telegram','category')}</th>
                <th class="px-3.5 py-2.5 sortable" data-sort="telegram:verified">Badge${sortArrow('telegram','verified')}</th>
                <th class="px-3.5 py-2.5">Bias / Reliability Tag</th>
                <th class="px-3.5 py-2.5">Preview</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-800/60">
              ${rows.map((t, i) => {
                const isVer = /verified/i.test(t.verified) && !/unverified/i.test(t.verified);
                return `<tr class="hover:bg-slate-800/40 cursor-pointer transition" data-idx="${i}">
                  <td class="px-3.5 py-2 text-slate-100 font-medium">${esc(t.name)}</td>
                  <td class="px-3.5 py-2 text-slate-300">${esc(t.region)}</td>
                  <td class="px-3.5 py-2 text-slate-400">${esc(t.category)}</td>
                  <td class="px-3.5 py-2 whitespace-nowrap">
                    <span class="rounded border px-1.5 py-0.5 text-[10px] ${isVer ? 'border-sky-500/40 bg-sky-500/15 text-sky-300' : 'border-slate-700 bg-navy-800 text-slate-400'}">${isVer ? '✓ Verified' : 'Unverified'}</span>
                  </td>
                  <td class="px-3.5 py-2">${biasBadge(t.biasTag)}</td>
                  <td class="px-3.5 py-2 whitespace-nowrap" data-stop-prop="1">
                    ${safeUrl(t.url) ? `<a href="${esc(safeUrl(t.url))}" target="_blank" rel="noopener noreferrer" class="text-sky-400 hover:text-sky-300">t.me ↗</a>` : `<span class="text-slate-500 text-[10px]">In-app</span>`}
                  </td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
    el.innerHTML = buildSourcesShell(d, body);
    document.getElementById('f-tg-reg').addEventListener('change', e => { state.filters.tgRegion = e.target.value; renderSources(); });
    document.getElementById('f-tg-cat').addEventListener('change', e => { state.filters.tgCategory = e.target.value; renderSources(); });
    document.getElementById('f-tg-ver').addEventListener('change', e => { state.filters.tgVerified = e.target.value; renderSources(); });
    document.getElementById('f-tg-bias').addEventListener('change', e => { state.filters.tgBias = e.target.value; renderSources(); });
    el.querySelectorAll('[data-stop-prop] a').forEach(a => a.addEventListener('click', e => e.stopPropagation()));
    bindRowClicks(el, rows, t => openDrawer({
      title: t.name,
      subtitle: `${t.region} • ${t.category}`,
      badges: [biasBadge(t.biasTag)],
      sections: [
        { type: 'kv', items: [['Verification Badge', esc(t.verified)], ['Handle / Status', esc(t.handle)]] },
        { label: 'Notes / Screening Context', value: t.notes },
        { type: 'link', label: 'Open Public Telegram Preview', url: t.url }
      ]
    }));
  }

  el.querySelectorAll('[data-ssub]').forEach(btn => btn.addEventListener('click', () => {
    state.sourcesSub = btn.dataset.ssub;
    renderSources();
  }));
  bindSortHeaders(el, renderSources);
  const expMap = {
    blueprint: d.intelBlueprint || [],
    telegram: d.telegram || [],
    directory: d.sources || []
  };
  el.querySelector('#export-sources-csv')?.addEventListener('click', () => exportRowsToCsv(`gtrax-${state.sourcesSub}.csv`, expMap[state.sourcesSub] || []));
  el.querySelector('#export-sources-json')?.addEventListener('click', () => exportRowsToJson(`gtrax-${state.sourcesSub}.json`, expMap[state.sourcesSub] || []));
}

function buildSourcesShell(d, body) {
  const bpLen = (d.intelBlueprint || []).length;
  return `
    <div class="flex flex-wrap items-center gap-2">
      <button type="button" data-ssub="blueprint" class="rounded-lg border px-3 py-1.5 text-xs font-medium transition ${state.sourcesSub==='blueprint' ? 'border-sky-500/50 bg-sky-500/15 text-sky-200' : 'border-slate-800 bg-navy-850 text-slate-400 hover:text-slate-200'}">Multi-Platform Collection Blueprint (${bpLen})</button>
      <button type="button" data-ssub="telegram" class="rounded-lg border px-3 py-1.5 text-xs font-medium transition ${state.sourcesSub==='telegram' ? 'border-sky-500/50 bg-sky-500/15 text-sky-200' : 'border-slate-800 bg-navy-850 text-slate-400 hover:text-slate-200'}">Telegram Catalog (${d.telegram.length})</button>
      <button type="button" data-ssub="directory" class="rounded-lg border px-3 py-1.5 text-xs font-medium transition ${state.sourcesSub==='directory' ? 'border-sky-500/50 bg-sky-500/15 text-sky-200' : 'border-slate-800 bg-navy-850 text-slate-400 hover:text-slate-200'}">Global Source Directory (${d.sources.length})</button>
      <div class="ml-auto flex items-center gap-1.5">
        <button id="export-sources-csv" type="button" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-[11px] text-slate-300 hover:border-sky-500/40 hover:text-sky-200 transition">CSV</button>
        <button id="export-sources-json" type="button" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-[11px] text-slate-300 hover:border-sky-500/40 hover:text-sky-200 transition">JSON</button>
      </div>
    </div>
    ${body}
  `;
}
