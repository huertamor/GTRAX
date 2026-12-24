import { state } from '../config.js';
import { CHART_GRID, CHART_TICK, destroyChart } from '../ui.js';
import { esc, fmtBillions, formatCountdown, parseDtgUtc, uniqueVals } from '../utils.js';
import { openContractDrawer } from './markets.js';

function navigateTo(tabId) {
  document.dispatchEvent(new CustomEvent('gtrax:navigate', { detail: tabId }));
}

// =========================================================================
export function renderOverview() {
  const el = document.getElementById('tab-overview');
  const d = state.data;
  const primes = d.corePrimes.filter(x => x.type === 'Prime');
  const totalDefRev = d.powerPlayers.reduce((sum, p) => sum + (p.defRev || 0), 0);
  const critCount = d.threats.filter(t => /critical/i.test(t.severity)).length;
  const highCount = d.threats.filter(t => /high/i.test(t.severity)).length;
  const immCount = d.threats.filter(t => /immediate/i.test(t.horizon)).length;
  const tgVerified = d.telegram.filter(c => /verified/i.test(c.verified) && !/unverified/i.test(c.verified)).length;
  const directAlerts = d.powerPlayers.filter(p => /^https?:\/\//i.test(p.irUrl) && /alert|email|subscrib/i.test(p.alertNotes + ' ' + p.irUrl)).length;
  const ds = d.meta.dedupStats || {};

  // Upcoming next 4 catalysts
  const nextCats = d.catalysts.slice(0, 4);
  const recentContracts = [...d.contracts].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 4);

  el.innerHTML = `
    <!-- KPI Strip -->
    <div class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
      ${kpiCard('Tracked Entities', d.powerPlayers.length, `${ds.corePrimesMerged || 8} primes + ${ds.globalTechMerged || 14} global merged`, 'sky')}
      ${kpiCard('Disclosed Def Rev', fmtBillions(totalDefRev), `Top prime: LMT ($75.05B)`, 'emerald')}
      ${kpiCard('Threat Vectors', d.threats.length, `${critCount} Critical • ${highCount} High • ${immCount} <30d`, 'rose')}
      ${kpiCard('APT / Cyber Actors', d.apts.length, `${d.cisaAdvisories.length} Dec 2026 CISA KEV/ICS`, 'amber')}
      ${kpiCard('Catalyst DTGs', d.catalysts.length, `${d.catalysts.filter(c=>c.status==='Confirmed').length} Confirmed • ${d.catalysts.filter(c=>c.status!=='Confirmed').length} Est/Rec`, 'indigo')}
      ${kpiCard('Intel Blueprint & OSINT', (d.intelBlueprint||[]).length + d.telegram.length + d.sources.length, `${(d.intelBlueprint||[]).length} blueprint • ${tgVerified}/${d.telegram.length} TG • ${d.sources.length} regs`, 'cyan')}
    </div>

    <!-- Deduplication & Source Banner -->
    <div class="intel-card rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
      <div class="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-slate-300">
        <span class="font-semibold text-sky-300 uppercase tracking-wider text-[10px]">Consolidated Dataset</span>
        <span><strong class="text-slate-100">${ds.powerPlayersUnique || d.powerPlayers.length}</strong> unique entities (${ds.corePrimesMerged || 0} Core Primes &amp; ${ds.globalTechMerged || 0} Global/Defense-Tech cross-enriched)</span>
        <span><strong class="text-slate-100">${d.sources.length}</strong> primary registries &amp; IC feeds</span>
        <span><strong class="text-slate-100">${d.telegram.length}</strong> unique Telegram OSINT channels</span>
        <span><strong class="text-slate-100">${d.adjacentLayers.length}</strong> macro transmission proxies</span>
      </div>
      <span class="text-[11px] font-mono text-slate-400">SIPRI Top 100 benchmark: $766B (+7.7% real YoY)</span>
    </div>

    <!-- Interactive Charts Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div class="intel-card rounded-xl p-4">
        <div class="flex items-center justify-between mb-3">
          <div>
            <h2 class="text-sm font-semibold text-slate-100">Core Primes: Defense Revenue vs. Backlog ($B)</h2>
            <p class="text-[11px] text-slate-400">FY2025/26 verified filings • Total prime backlog: $${primes.reduce((s,p)=>s+(p.backlog||0),0).toFixed(1)}B</p>
          </div>
          <button type="button" data-jump="markets" class="text-[11px] text-sky-400 hover:text-sky-300">Open Market Tab →</button>
        </div>
        <div class="relative h-72"><canvas id="chart-primes"></canvas></div>
      </div>

      <div class="intel-card rounded-xl p-4">
        <div class="flex items-center justify-between mb-3">
          <div>
            <h2 class="text-sm font-semibold text-slate-100">Multipolar Entity Footprint by Region &amp; Alignment</h2>
            <p class="text-[11px] text-slate-400">${d.powerPlayers.length} tracked entities across U.S., Allied, Non-Aligned &amp; Near-Peer poles</p>
          </div>
          <button type="button" data-jump="players" class="text-[11px] text-sky-400 hover:text-sky-300">Explore Roster →</button>
        </div>
        <div class="relative h-72"><canvas id="chart-regions"></canvas></div>
      </div>

      <div class="intel-card rounded-xl p-4">
        <div class="flex items-center justify-between mb-3">
          <div>
            <h2 class="text-sm font-semibold text-slate-100">Threat Vector Distribution by Sector &amp; Severity</h2>
            <p class="text-[11px] text-slate-400">${d.threats.length} cross-market threat vectors • 2026 DoW Cyber Strategy &amp; rare-earth risk</p>
          </div>
          <button type="button" data-jump="threats" class="text-[11px] text-sky-400 hover:text-sky-300">View Threats →</button>
        </div>
        <div class="relative h-72"><canvas id="chart-threats"></canvas></div>
      </div>

      <div class="intel-card rounded-xl p-4">
        <div class="flex items-center justify-between mb-3">
          <div>
            <h2 class="text-sm font-semibold text-slate-100">OSINT &amp; Telegram Verification Tier Split</h2>
            <p class="text-[11px] text-slate-400">${d.telegram.length} channels (${tgVerified} Verified vs ${d.telegram.length - tgVerified} Unverified) across 4 categories</p>
          </div>
          <button type="button" data-jump="sources" class="text-[11px] text-sky-400 hover:text-sky-300">Open Directory →</button>
        </div>
        <div class="relative h-72"><canvas id="chart-osint"></canvas></div>
      </div>
    </div>

    <!-- Bottom Actionable Panels: Nearest DTGs + Recent Contracts -->
    <div class="grid grid-cols-1 xl:grid-cols-2 gap-4">
      <div class="intel-card rounded-xl p-4 space-y-3">
        <div class="flex items-center justify-between">
          <h2 class="text-sm font-semibold text-slate-100">Immediate Catalyst DTG Windows</h2>
          <button type="button" data-jump="catalysts" class="text-[11px] text-sky-400 hover:text-sky-300">Full Calendar (${d.catalysts.length}) →</button>
        </div>
        <div class="divide-y divide-slate-800/80">
          ${nextCats.map(c => {
            const cd = formatCountdown(parseDtgUtc(c.dtg));
            return `<div class="py-2.5 flex items-start justify-between gap-3">
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-mono text-[11px] font-semibold text-sky-300">${esc(c.dtg)}</span>
                  <span class="text-[10px] text-slate-400">${esc(c.localPT)}</span>
                  <span class="rounded border border-slate-700 bg-navy-800 px-1.5 py-0.5 text-[10px] text-slate-300">${esc(c.status)}</span>
                </div>
                <p class="mt-1 text-xs text-slate-200 line-clamp-2">${esc(c.event)}</p>
              </div>
              <span class="shrink-0 font-mono text-[11px] tabular-nums dtg-countdown ${cd.tone}" data-dtg="${esc(c.dtg)}">${cd.label}</span>
            </div>`;
          }).join('')}
        </div>
      </div>

      <div class="intel-card rounded-xl p-4 space-y-3">
        <div class="flex items-center justify-between">
          <h2 class="text-sm font-semibold text-slate-100">Recent Contract &amp; Policy Milestones</h2>
          <button type="button" data-jump="markets" data-sub="contracts" class="text-[11px] text-sky-400 hover:text-sky-300">View All (${d.contracts.length}) →</button>
        </div>
        <div class="divide-y divide-slate-800/80">
          ${recentContracts.map((ct, idx) => `
            <div class="py-2.5 flex items-start justify-between gap-3 cursor-pointer hover:bg-slate-800/25 rounded px-1 -mx-1" data-open-contract="${idx}">
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-mono text-[10px] text-slate-400">${esc(ct.date)}</span>
                  <span class="text-xs font-medium text-slate-100">${esc(ct.entity)}</span>
                  <span class="rounded border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 text-[10px] text-sky-300">${esc(ct.type)}</span>
                </div>
                <p class="mt-0.5 text-xs text-slate-300 line-clamp-1">${esc(ct.details)}</p>
              </div>
              <span class="shrink-0 font-mono text-xs font-semibold text-emerald-300 tabular-nums">${ct.valueB !== null ? '$' + ct.valueB.toFixed(2) + 'B' : 'Policy'}</span>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;

  // Bind jump links
  el.querySelectorAll('[data-jump]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.sub && btn.dataset.jump === 'markets') state.marketsSub = btn.dataset.sub;
      navigateTo(btn.dataset.jump);
    });
  });
  el.querySelectorAll('[data-open-contract]').forEach(row => {
    row.addEventListener('click', () => {
      const ct = recentContracts[Number(row.dataset.openContract)];
      if (ct) openContractDrawer(ct);
    });
  });

  // Render 4 Chart.js visuals
  if (typeof Chart !== 'undefined') {
    renderOverviewCharts();
  }
}

export function kpiCard(label, value, sub, tone) {
  const accents = {
    sky: 'border-t-sky-500/70',
    emerald: 'border-t-emerald-500/70',
    rose: 'border-t-rose-500/70',
    amber: 'border-t-amber-500/70',
    indigo: 'border-t-indigo-500/70',
    cyan: 'border-t-cyan-500/70'
  };
  return `<div class="intel-card rounded-xl border-t-2 ${accents[tone] || accents.sky} p-3.5">
    <div class="text-[10px] font-medium uppercase tracking-wider text-slate-400">${esc(label)}</div>
    <div class="mt-1 text-xl sm:text-2xl font-bold tracking-tight text-slate-100 tabular-nums">${esc(value)}</div>
    <div class="mt-1 truncate text-[11px] text-slate-400">${esc(sub)}</div>
  </div>`;
}

export function renderOverviewCharts() {
  const d = state.data;

  // Chart 1: Core Primes Defense Rev vs Backlog
  destroyChart('primes');
  const primes = [...d.corePrimes].filter(x => x.type === 'Prime').sort((a, b) => (b.defRev || 0) - (a.defRev || 0));
  state.charts.primes = new Chart(document.getElementById('chart-primes'), {
    type: 'bar',
    data: {
      labels: primes.map(p => p.ticker),
      datasets: [
        { label: 'Defense Rev ($B)', data: primes.map(p => p.defRev || 0), backgroundColor: 'rgba(56, 189, 248, 0.85)', borderRadius: 4 },
        { label: 'Backlog ($B)', data: primes.map(p => p.backlog || 0), backgroundColor: 'rgba(16, 185, 129, 0.65)', borderRadius: 4 }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { labels: { color: '#cbd5e1', font: { size: 11 } } } },
      scales: {
        x: { ticks: { color: CHART_TICK }, grid: { display: false } },
        y: { ticks: { color: CHART_TICK, callback: v => '$' + v + 'B' }, grid: { color: CHART_GRID } }
      }
    }
  });

  // Chart 2: Power Players by Region & Alignment (stacked horizontal bar)
  destroyChart('regions');
  const regions = uniqueVals(d.powerPlayers, 'region');
  const alignments = ['U.S.', 'U.S. Ally', 'Non-Aligned/Partner', 'Near-Peer / State-Owned'];
  const alignColors = ['#38bdf8', '#10b981', '#f59e0b', '#f43f5e'];
  state.charts.regions = new Chart(document.getElementById('chart-regions'), {
    type: 'bar',
    data: {
      labels: regions,
      datasets: alignments.map((al, i) => ({
        label: al,
        data: regions.map(reg => d.powerPlayers.filter(p => p.region === reg && p.alignment === al).length),
        backgroundColor: alignColors[i],
        borderRadius: 2
      }))
    },
    options: {
      indexAxis: 'y', responsive: true, maintainAspectRatio: false,
      plugins: { legend: { labels: { color: '#cbd5e1', font: { size: 10 }, boxWidth: 10 } } },
      scales: {
        x: { stacked: true, ticks: { color: CHART_TICK }, grid: { color: CHART_GRID } },
        y: { stacked: true, ticks: { color: '#cbd5e1', font: { size: 10 } }, grid: { display: false } }
      }
    }
  });

  // Chart 3: Threats by Sector & Severity
  destroyChart('threats');
  const sectors = uniqueVals(d.threats, 'sector');
  const sevs = ['Critical', 'High', 'Moderate'];
  const sevColors = ['#f43f5e', '#f59e0b', '#38bdf8'];
  state.charts.threats = new Chart(document.getElementById('chart-threats'), {
    type: 'bar',
    data: {
      labels: sectors.map(s => s.length > 24 ? s.slice(0, 22) + '…' : s),
      datasets: sevs.map((sv, i) => ({
        label: sv,
        data: sectors.map(sec => d.threats.filter(t => t.sector === sec && t.severity === sv).length),
        backgroundColor: sevColors[i],
        borderRadius: 2
      }))
    },
    options: {
      indexAxis: 'y', responsive: true, maintainAspectRatio: false,
      plugins: { legend: { labels: { color: '#cbd5e1', font: { size: 11 } } } },
      scales: {
        x: { stacked: true, ticks: { color: CHART_TICK, stepSize: 1 }, grid: { color: CHART_GRID } },
        y: { stacked: true, ticks: { color: '#cbd5e1', font: { size: 10 } }, grid: { display: false } }
      }
    }
  });

  // Chart 4: Telegram OSINT Categories & Verification
  destroyChart('osint');
  const cats = uniqueVals(d.telegram, 'category');
  state.charts.osint = new Chart(document.getElementById('chart-osint'), {
    type: 'bar',
    data: {
      labels: cats,
      datasets: [
        {
          label: 'Verified (Blue Check)',
          data: cats.map(c => d.telegram.filter(t => t.category === c && /verified/i.test(t.verified) && !/unverified/i.test(t.verified)).length),
          backgroundColor: 'rgba(16, 185, 129, 0.85)',
          borderRadius: 4
        },
        {
          label: 'Unverified / Triangulate',
          data: cats.map(c => d.telegram.filter(t => t.category === c && (!/verified/i.test(t.verified) || /unverified/i.test(t.verified))).length),
          backgroundColor: 'rgba(245, 158, 11, 0.65)',
          borderRadius: 4
        }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { labels: { color: '#cbd5e1', font: { size: 11 } } } },
      scales: {
        x: { ticks: { color: CHART_TICK, font: { size: 10 } }, grid: { display: false } },
        y: { ticks: { color: CHART_TICK }, grid: { color: CHART_GRID } }
      }
    }
  });
}
