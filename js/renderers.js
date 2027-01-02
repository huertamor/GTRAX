import { renderCongressPanel } from './congress.js?v=3.0b11';
import { renderGeoMapCommand } from './geomap.js?v=3.0b11';
import { renderPulseStripHtml } from './pulse_strip.js?v=3.0b11';
import { renderMarketsDirectoryPanel } from './markets_directory.js?v=3.0b11';
import { buildExecSummaryHtml, buildThreatV2Html, bindThreatV2Events, buildContractQualityHtml, buildUnifiedHubBannerHtml } from './v2views.js?v=3.0b11';
// GTRAX — Institutional Renderers (Charts, Tables, Cards, Drawers, Blueprint, Nuclear & AI/IC)
import {
  STORAGE_KEYS, lsSet, lsGet,
  state, esc, safeUrl, normalizeKey, extractFirstUrl, cleanNum,
  fmtUsd, fmtPrice, fmtPct, fmtBillions, chgClass, uniqueVals, matchSearch,
  sortRows, sortArrow, showToast, parseDtgUtc, formatCountdown,
  severityBadge, alignBadge, biasBadge
} from './utils.js?v=3.0b11';
import { renderCyber } from './v2views.js?v=3.0b11';
import { buildConsolidatedCalendarEvents } from './calendar.js?v=3.0b11';
import { openEquityDeepDive, resetEquityDrawerWidth, buildEquityQuickSelectHtml, bindEquityQuickSelect } from './equity.js?v=3.0b11';

    // 6. DRAWER & MODAL CONTROLLERS
    // =========================================================================
    function openDrawer({ title, subtitle = '', badges = [], sections = [] }) {
      resetEquityDrawerWidth();
      document.getElementById('drawer-title').textContent = title;
      document.getElementById('drawer-subtitle').textContent = subtitle;
      const badgeRow = document.getElementById('drawer-badges') || document.getElementById('drawer-badge-row');
      if (badgeRow) badgeRow.innerHTML = badges.join('');
      const body = document.getElementById('drawer-body');
      const lensMeta = {
        policymaker: { label: 'Policy Angle', cls: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-200', note: 'Evaluate statutory deadlines (S. 6088, H.R. 1042), treaty gaps, CISA BOD compliance, and PR-01–PR-12 levers.' },
        capital: { label: 'Capital Angle', cls: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200', note: 'Weigh backlog/revenue durability, contract-to-revenue scale, fuel-cycle/SMR scarcity, and earnings/FOMC timing.' },
        military: { label: 'Geostrategic Angle', cls: 'border-amber-500/40 bg-amber-500/10 text-amber-200', note: 'Triangulate theater posture, operational domain exposure, chokepoint/APT risk, and UTC DTG verification windows.' }
      };
      const lm = lensMeta[state.lens];
      const lensBanner = lm ? `<div class="rounded-lg border ${lm.cls} px-3 py-2 text-[11px] leading-relaxed"><span class="font-semibold uppercase tracking-wider text-[10px] mr-1.5">${lm.label}:</span>${esc(lm.note)}</div>` : '';
      body.innerHTML = lensBanner + sections.map(sec => {
        if (sec.type === 'kv') {
          return `<div class="grid grid-cols-2 gap-2.5">${sec.items.map(([k, v]) => `
            <div class="rounded-lg border border-slate-800 bg-navy-950/70 p-2.5">
              <div class="text-[10px] uppercase tracking-wider text-slate-500">${esc(k)}</div>
              <div class="mt-0.5 text-xs font-medium text-slate-100 tabular-nums">${v}</div>
            </div>`).join('')}</div>`;
        }
        if (sec.type === 'link') {
          const u = safeUrl(sec.url);
          if (!u) return '';
          return `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" class="flex items-center justify-between rounded-lg border border-sky-500/30 bg-sky-500/10 px-3.5 py-2.5 text-xs font-medium text-sky-200 hover:bg-sky-500/20 transition">
            <span>${esc(sec.label)}</span>
            <svg class="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
          </a>`;
        }
        return `<div class="rounded-lg border border-slate-800/90 bg-navy-950/50 p-3">
          <div class="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">${esc(sec.label)}</div>
          <div class="text-xs text-slate-200 leading-relaxed">${esc(sec.value || '—')}</div>
        </div>`;
      }).join('');
      document.getElementById('drawer-backdrop')?.classList.remove('hidden');
      document.getElementById('detail-drawer')?.classList.remove('hidden');
    }
    function closeDrawer() {
      resetEquityDrawerWidth();
      document.getElementById('drawer-backdrop')?.classList.add('hidden');
      document.getElementById('detail-drawer')?.classList.add('hidden');
    }

    // =========================================================================
    // 7. CHART HELPERS (CHART.JS)
    // =========================================================================
    function destroyChart(id) {
      if (state.charts[id]) {
        state.charts[id].destroy();
        delete state.charts[id];
      }
    }
    const CHART_GRID = '#1E1E24';
    const CHART_TICK = '#5E5E68';

    // =========================================================================
    // 8. TAB 1: OVERVIEW
    // =========================================================================
    function renderOverview() {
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


      const LENS_CFG = {
        all: {
          title: 'Unified 3-Pillar View',
          desc: 'Balanced synthesis across policymakers, finance/capital power players, and military professionals.',
          accent: 'border-cyan-500/35 bg-cyan-500/10 text-cyan-200',
          jumps: [['markets', 'Market & Equities'], ['threats_cyber', 'Threats & Cyber'], ['sources', 'Intel Blueprint']]
        },
        policymaker: {
          title: 'Policymaker Lens',
          desc: `Priority: PR-01–PR-12 (${(d.aiRecommendations||[]).filter(r=>/critical/i.test(r.priority)).length} Critical), S. 6088 export rules, ${(d.nuclearPolicies||[]).length} nuclear/treaty catalysts & CISA BOD mandates.`,
          accent: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-200',
          jumps: [['ai_ic', 'AI, Tech & IC (PR-01–12)'], ['nuclear', 'Treaties & Policies'], ['threats_cyber', 'CISA & DoW Rules']]
        },
        capital: {
          title: 'Capital & Markets Lens',
          desc: `Priority: contract-to-revenue scale, primes & challengers, ${(d.nuclearEntities||[]).length} nuclear/SMR/AI-power entities, rare-earth choke points & earnings/FOMC DTGs.`,
          accent: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200',
          jumps: [['markets', 'Primes & Contracts'], ['nuclear', 'Nuclear & AI Power'], ['catalysts', 'Earnings & FOMC DTGs']]
        },
        military: {
          title: 'Military & Geostrategic Lens',
          desc: `Priority: Space/Naval/Territorial/Cyber posture, ${d.threats.length} threat vectors (TH-01–TH-23), ${(d.cyberBlack||[]).length} Black Hat actors, ${(d.intelBlueprint||[]).length} OSINT/SIGINT/HUMINT nodes & UTC DTGs.`,
          accent: 'border-amber-500/40 bg-amber-500/10 text-amber-200',
          jumps: [['threats_cyber', 'Threats & Cyber'], ['sources', 'Intel Blueprint'], ['catalysts', 'UTC DTG Calendar']]
        }
      };
      const curLens = LENS_CFG[state.lens] || LENS_CFG.all;
      const lensStripHtml = `
        <div class="rounded-xl border ${curLens.accent} px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div class="flex flex-wrap items-center gap-2 min-w-0">
            <span class="px-2 py-0.5 rounded bg-slate-950/60 border border-white/10 font-mono text-[10px] uppercase tracking-wider shrink-0">${esc(curLens.title)}</span>
            <span class="text-slate-200 leading-snug">${esc(curLens.desc)}</span>
          </div>
          <div class="flex flex-wrap items-center gap-1.5 shrink-0">
            ${curLens.jumps.map(([tab, lbl]) => `<button type="button" data-jump="${tab}" class="rounded-md border border-white/15 bg-slate-950/50 hover:bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-100 transition">${esc(lbl)} →</button>`).join('')}
          </div>
        </div>
      `;

      el.innerHTML = `
        ${lensStripHtml}
        ${renderPulseStripHtml(d, state.lens)}
        <!-- KPI Strip -->
        <div class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          ${kpiCard('Tracked Entities', d.powerPlayers.length, `${ds.corePrimesMerged || 8} primes + ${ds.globalTechMerged || 14} global merged`, 'sky')}
          ${kpiCard('Disclosed Def Rev', fmtBillions(totalDefRev), `Top prime: LMT ($75.05B)`, 'emerald')}
          ${kpiCard('Threat Vectors', d.threats.length, `${critCount} Critical • ${highCount} High • ${immCount} <30d`, 'rose')}
          ${kpiCard('APT / Cyber Actors', (d.cyberBlack||[]).length, `${d.cisaAdvisories.length} Dec 2026 CISA KEV/ICS`, 'amber')}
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
          window.__gtraxSwitchTab(btn.dataset.jump);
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
    
      const _ovRoot = document.getElementById('tab-overview');
      if (_ovRoot && state.data) {
        _ovRoot.insertAdjacentHTML('afterbegin', `<div id="geomap-command-root" class="mb-3"></div>` + buildExecSummaryHtml(state.data));
        renderGeoMapCommand();
        _ovRoot.querySelectorAll('.v2-jump-card').forEach(c => {
          c.addEventListener('click', () => {
            if (window.__gtraxSwitchTab && c.dataset.jump) window.__gtraxSwitchTab(c.dataset.jump);
          });
        });
      }
    }

    function kpiCard(label, value, sub, tone) {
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

    function renderOverviewCharts() {
      const d = state.data;

      // Chart 1: Core Primes Defense Rev vs Backlog
      destroyChart('primes');
      const primes = [...d.corePrimes].filter(x => x.type === 'Prime').sort((a, b) => (b.defRev || 0) - (a.defRev || 0));
      state.charts.primes = new Chart(document.getElementById('chart-primes'), {
        type: 'bar',
        data: {
          labels: primes.map(p => p.ticker),
          datasets: [
            { label: 'Defense Rev ($B)', data: primes.map(p => p.defRev || 0), backgroundColor: 'rgba(56, 189, 248, 0.85)', borderRadius: 0 },
            { label: 'Backlog ($B)', data: primes.map(p => p.backlog || 0), backgroundColor: 'rgba(16, 185, 129, 0.65)', borderRadius: 0 }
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
              borderRadius: 0
            },
            {
              label: 'Unverified / Triangulate',
              data: cats.map(c => d.telegram.filter(t => t.category === c && (!/verified/i.test(t.verified) || /unverified/i.test(t.verified))).length),
              backgroundColor: 'rgba(245, 158, 11, 0.65)',
              borderRadius: 0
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

    // =========================================================================
    // 9. TAB 2: MARKET & EQUITIES
    // =========================================================================
    function renderMarkets() {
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
        bindEquityQuickSelect(el);
        bindRowClicks(el, rows, r => openEquityDeepDive(r));
        if (false) bindRowClicks(el, rows, r => openDrawer({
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
        bindEquityQuickSelect(el);
        bindRowClicks(el, rows, r => openEquityDeepDive(r));
        if (false) bindRowClicks(el, rows, r => openDrawer({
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
        bindEquityQuickSelect(el);
        bindRowClicks(el, rows, r => openEquityDeepDive(r));
        if (false) bindRowClicks(el, rows, r => openDrawer({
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
        bindEquityQuickSelect(el);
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
    
      const _mkRoot = document.getElementById('tab-markets');
      if (_mkRoot && state.data) {
        _mkRoot.insertAdjacentHTML('afterbegin', '<div id="markets-directory-panel" class="mb-4"></div>');
        renderMarketsDirectoryPanel('markets-directory-panel');
        _mkRoot.insertAdjacentHTML('beforeend', buildContractQualityHtml(state.data));
      }
    }

    function openContractDrawer(r) {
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
        ${buildEquityQuickSelectHtml()}
        <div class="flex flex-wrap items-center gap-2">
          ${subTabs.map(([k, lbl]) => `
            <button type="button" data-sub="${k}" class="rounded-lg border px-3 py-1.5 text-xs font-medium transition ${state.marketsSub===k ? 'border-sky-500/50 bg-sky-500/15 text-sky-200' : 'border-slate-800 bg-navy-850 text-slate-400 hover:text-slate-200'}">${esc(lbl)}</button>
          `).join('')}
        </div>
        ${content}
      `;
    }


    // 11. TAB 4: WEEKDAY MONITOR FEED
    // =========================================================================
    function renderMonitorFeed() {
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

    // =========================================================================
    // 12. TAB 5: POWER PLAYERS (DEDUPLICATED & CROSS-ENRICHED ENTITIES)
    // =========================================================================
    function renderPlayers() {
      const el = document.getElementById('tab-players');
      const d = state.data;
      const aligns = uniqueVals(d.powerPlayers, 'alignment');
      const regions = uniqueVals(d.powerPlayers, 'region');
      const tiers = uniqueVals(d.powerPlayers, 'tier');

      const rows = sortRows(
        d.powerPlayers.filter(p => {
          const spPill = state.filters.playerSuperPill || 'All';
          if (spPill !== 'All' && p.alignment !== spPill) return false;
          if (state.filters.playerAlign !== 'All' && p.alignment !== state.filters.playerAlign) return false;
          if (state.filters.playerRegion !== 'All' && p.region !== state.filters.playerRegion) return false;
          if (state.filters.playerTier !== 'All' && p.tier !== state.filters.playerTier) return false;
          const hasIr = /^https?:\/\//i.test(p.irUrl);
          if (state.filters.playerAlert === 'IR' && !hasIr) return false;
          if (state.filters.playerAlert === 'Enriched' && !p.mergedFrom) return false;
          const pq = (state.playerSearch || '').trim() || state.search;
          return matchSearch(p, pq);
        }),
        state.sort.players
      );

      const spPill = state.filters.playerSuperPill || 'All';
      const alCount = key => key === 'All' ? d.powerPlayers.length : d.powerPlayers.filter(x => x.alignment === key).length;
      const SP_PILLS = [
        'All',
        'U.S.',
        'U.S. Ally',
        'Non-Aligned/Partner',
        'China (PRC State-Owned)',
        'Russia (State-Owned)',
        'Belarus (State-Owned)',
        'Iran (State / IRGC)',
        'DPRK (State-Owned)'
      ];
      const _cgCount = d.congressRegistryMeta?.totalSitting || 537;
      el.innerHTML = `
        <div class="flex flex-wrap items-center gap-1.5 pb-2 mb-2 border-b border-slate-800/80" role="tablist" aria-label="Power Players jump navigation">
          <button type="button" id="pp-jump-actors" class="px-2.5 py-1 rounded-md border border-sky-500/60 bg-sky-950/50 text-sky-200 font-mono text-[11px] font-semibold cursor-pointer">All Actors (${d.powerPlayers.length})</button>
          <button type="button" id="pp-jump-congress" class="px-2.5 py-1 rounded-md border border-slate-700 bg-slate-900 hover:border-sky-500 text-slate-200 font-mono text-[11px] font-semibold cursor-pointer">Congress Registry (${_cgCount}) ↓</button>
        </div>
        <div class="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1.5 mb-1.5" id="f-pp-super-pills">
          ${SP_PILLS.map(lbl => `<button type="button" class="sc-hz-pill whitespace-nowrap ${spPill === lbl ? 'active' : ''}" data-pp-pill="${esc(lbl)}">${esc(lbl)} <span class="text-[9px] opacity-70">(${alCount(lbl)})</span></button>`).join('')}
        </div>
        <div class="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs">
          <input id="f-pp-search" type="text" value="${esc(state.playerSearch || '')}" placeholder="Search company, ticker, tier…" class="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500 w-full sm:w-56" />
          <div class="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
            <select id="f-pp-align" class="w-full sm:w-auto rounded-lg border border-slate-700 bg-navy-850 px-2 py-1 text-slate-200">
              <option value="All">All Alignments</option>
              ${aligns.map(a => `<option value="${esc(a)}" ${state.filters.playerAlign===a?'selected':''}>${esc(a)}</option>`).join('')}
            </select>
            <select id="f-pp-region" class="w-full sm:w-auto rounded-lg border border-slate-700 bg-navy-850 px-2 py-1 text-slate-200">
              <option value="All">All Regions</option>
              ${regions.map(r => `<option value="${esc(r)}" ${state.filters.playerRegion===r?'selected':''}>${esc(r)}</option>`).join('')}
            </select>
            <select id="f-pp-tier" class="w-full sm:w-auto rounded-lg border border-slate-700 bg-navy-850 px-2 py-1 text-slate-200">
              <option value="All">All Tiers</option>
              ${tiers.map(t => `<option value="${esc(t)}" ${state.filters.playerTier===t?'selected':''}>${esc(t)}</option>`).join('')}
            </select>
            <select id="f-pp-alert" class="w-full sm:w-auto rounded-lg border border-slate-700 bg-navy-850 px-2 py-1 text-slate-200">
              <option value="All">All Entities</option>
              <option value="IR" ${state.filters.playerAlert==='IR'?'selected':''}>Has Verified IR URL</option>
              <option value="Enriched" ${state.filters.playerAlert==='Enriched'?'selected':''}>Cross-Enriched (Live Quotes)</option>
            </select>
          </div>
          <span class="text-slate-400 ml-auto font-mono text-[11px]">${rows.length} / ${d.powerPlayers.length} entities</span>
        </div>

        <div class="intel-card rounded-xl overflow-hidden">
          <div class="gt-table-scroll overflow-x-auto thin-scroll max-h-[68vh]">
            <table class="w-full text-left text-xs">
              <thead class="sticky top-0 z-10 border-b border-slate-800 bg-navy-950 text-[10px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th class="px-3.5 py-2.5 min-w-[145px] sortable" data-sort="players:company">Company${sortArrow('players','company')}</th>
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
      const pps = document.getElementById('f-pp-search');
      if (pps) pps.addEventListener('input', e => { state.playerSearch = e.target.value; renderPlayers(); const nf = document.getElementById('f-pp-search'); if (nf) { nf.focus(); nf.setSelectionRange(nf.value.length, nf.value.length); } });
      el.querySelectorAll('[data-pp-pill]').forEach(btn => btn.addEventListener('click', () => {
        state.filters.playerSuperPill = btn.dataset.ppPill || 'All';
        renderPlayers();
      }));
      bindSortHeaders(el, renderPlayers);
      let cgHost = document.getElementById('congress-registry-panel');
      if (!cgHost) {
        cgHost = document.createElement('div');
        cgHost.id = 'congress-registry-panel';
        cgHost.className = 'mt-3';
        el.appendChild(cgHost);
      }
      renderCongressPanel('congress-registry-panel');
      document.getElementById('pp-jump-actors')?.addEventListener('click', () => {
        document.getElementById('f-pp-super-pills')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      document.getElementById('pp-jump-congress')?.addEventListener('click', () => {
        document.getElementById('congress-registry-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    // =========================================================================
    // 13. TAB 6: THREAT SUMMARIES & CISA / DoW 2026
    // =========================================================================
    function renderThreats() {
      const el = document.getElementById('tab-threats_cyber');
      if (!el || !state.data) return;
      const d = state.data;
      const validSubs = ['vectors', 'ecosystem', 'incidents', 'cisa', 'precedents'];
      let sub = state.threatsSub || 'vectors';
      if (sub === 'apts') sub = 'ecosystem';
      if (!validSubs.includes(sub)) sub = 'vectors';
      state.threatsSub = sub;

      const cyberTotal = (d.cyberBlue||[]).length + (d.cyberRed||[]).length + (d.cyberWhite||[]).length + (d.cyberBlack||[]).length;
      const incCount = (d.cyberIncidents||[]).length;
      const cisaCount = (d.cyberFeeds||[]).length + (d.cyberAdvisories||[]).length;

      const subTabs = [
        ['vectors', `Threat Vectors (${(d.threats||[]).length})`],
        ['ecosystem', `Cyber Ecosystem (${cyberTotal})`],
        ['incidents', `2026 Incidents (${incCount})`],
        ['cisa', `CISA & Advisories (${cisaCount})`],
        ['precedents', `Precedents (${(d.precedents||[]).length})`]
      ];

      let body = '';
      if (sub === 'vectors') {
        const sectors = uniqueVals(d.threats, 'sector');
        const horizons = uniqueVals(d.threats, 'horizon');
        const statuses = uniqueVals(d.threats, 'status');
        const _seenTh = new Set();
        const uniqueThreats = (d.threats || []).filter(t => {
          const k = String(t.id || '').toUpperCase();
          if (!k || _seenTh.has(k) || /canonical vector in section/i.test(String(t.vector || ''))) return false;
          _seenTh.add(k);
          return true;
        });
        const rows = sortRows(
          uniqueThreats.filter(t => {
            if (state.filters.threatSector !== 'All' && t.sector !== state.filters.threatSector) return false;
            if (state.filters.threatSeverity !== 'All' && t.severity !== state.filters.threatSeverity) return false;
            if (state.filters.threatHorizon !== 'All' && t.horizon !== state.filters.threatHorizon) return false;
            if (state.filters.threatStatus !== 'All' && t.status !== state.filters.threatStatus) return false;
            if ((state.filters.threatCTier || 'All') !== 'All' && t.conflictTier !== state.filters.threatCTier) return false;
            if ((state.filters.threatEGrade || 'All') !== 'All' && t.evidenceGrade !== state.filters.threatEGrade) return false;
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
            <select id="f-th-ctier" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-slate-200">
              <option value="All">All Conflict Tiers</option>
              ${uniqueVals(d.threats, 'conflictTier').map(c => `<option value="${esc(c)}" ${(state.filters.threatCTier||'All')===c?'selected':''}>${esc(c)}</option>`).join('')}
            </select>
            <select id="f-th-egrade" class="rounded-lg border border-slate-700 bg-navy-850 px-2.5 py-1.5 text-slate-200">
              <option value="All">All Evidence Grades</option>
              ${uniqueVals(d.threats, 'evidenceGrade').map(g => `<option value="${esc(g)}" ${(state.filters.threatEGrade||'All')===g?'selected':''}>${esc(g)}</option>`).join('')}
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
                    <th class="px-3.5 py-2.5">Conflict Tier</th>
                    <th class="px-3.5 py-2.5">Evidence Grade</th>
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
                      <td class="px-3.5 py-2.5 whitespace-nowrap"><span class="sc-badge tx-ct">${esc(t.conflictTier || '—')}</span></td>
                      <td class="px-3.5 py-2.5 whitespace-nowrap"><span class="sc-badge tx-eg">${esc(t.evidenceGrade || '—')}</span></td>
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
        document.getElementById('f-th-ctier')?.addEventListener('change', e => { state.filters.threatCTier = e.target.value; renderThreats(); });
        document.getElementById('f-th-egrade')?.addEventListener('change', e => { state.filters.threatEGrade = e.target.value; renderThreats(); });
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
      } else if (sub === 'ecosystem' || sub === 'incidents' || sub === 'cisa') {
        el.innerHTML = buildThreatsShell(subTabs, '<div id="tc-cyber-mount" class="space-y-3"></div>');
        renderCyber('tc-cyber-mount', sub);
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
      }
      document.getElementById('th-vec-jump-cyber')?.addEventListener('click', () => {
        state.threatsSub = 'ecosystem';
        renderThreats();
      });
      el.querySelectorAll('[data-tsub]').forEach(btn => btn.addEventListener('click', () => {
        const subKey = btn.dataset.tsub;
        state.threatsSub = subKey;
        renderThreats();
      }));
    }

    function buildThreatsShell(subTabs, body) {
      return `
        <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="Threats and Cyber sections">
          ${subTabs.map(([k, lbl]) => `
            <button type="button" role="tab" aria-selected="${state.threatsSub===k}" data-tsub="${k}" class="whitespace-nowrap shrink-0 rounded-none border px-3 py-1.5 font-mono text-[11px] transition ${state.threatsSub===k ? 'border-[#5D7F9E] bg-[#121A22] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#0D0D10] text-[#8E8E98] hover:text-[#E8E8EC]'}">${esc(lbl)}</button>
          `).join('')}
        </div>
        ${body}
      `;
    }

    // =========================================================================
    // 14. TAB 7: MULTI-PLATFORM OSINT / SIGINT / HUMINT COLLECTION BLUEPRINT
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

    function renderSources() {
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
                  <div class="text-[11px] flex flex-wrap items-center gap-1">${biasBadge(b.biasTier)}${(() => {
                    const sr = String(b.sourceRights || '').trim();
                    const adm = String(b.admiralty || ((b.reliability && b.credibility) ? `${b.reliability}-${b.credibility}` : '')).trim();
                    const ret = String(b.retrievalDate || '').trim();
                    const srTone = /redistributable/i.test(sr) ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' : /license/i.test(sr) ? 'border-amber-500/40 bg-amber-500/10 text-amber-300' : 'border-slate-600/60 bg-slate-800/60 text-slate-300';
                    return [
                      sr ? `<span class="rounded border px-1.5 py-0.5 font-mono text-[9px] ${srTone}" title="Source Rights">${esc(sr)}</span>` : '',
                      adm ? `<span class="rounded border border-sky-500/40 bg-sky-500/10 px-1.5 py-0.5 font-mono text-[9px] text-sky-300" title="Admiralty Grade (A-F / 1-6)">${esc(adm)}</span>` : '',
                      ret ? `<span class="font-mono text-[9px] text-slate-500" title="Retrieval Date">${esc(ret)}</span>` : '',
                    ].filter(Boolean).join('');
                  })()}</div>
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
            const orig = btn.textContent;
            btn.textContent = 'Copied!';
            btn.classList.add('border-emerald-500/60', 'text-emerald-300');
            setTimeout(() => {
              btn.textContent = orig;
              btn.classList.remove('border-emerald-500/60', 'text-emerald-300');
            }, 1400);
          });
        });
        el.querySelectorAll('[data-stop-prop]').forEach(box => box.addEventListener('click', e => e.stopPropagation()));
        bindRowClicks(el, rows, b => openDrawer({
          title: b.name,
          subtitle: `${b.id} • ${b.platform} • ${b.sphere}`,
          badges: [domainBadge(b.domain), discBadge(b.discipline), chTypeBadge(b.channelType), biasBadge(b.biasTier)],
          sections: [
            { type: 'kv', items: [
              ['Covered Domains', esc(b.coveredDomains || b.domain)],
              ['Access Tier', esc(b.accessTier)],
              ['Sphere of Influence', esc(b.sphere)],
              ['Region / Pole', esc(b.region)],
              ...(b.sourceRights ? [['Source Rights', esc(b.sourceRights)]] : []),
              ...((b.admiralty || (b.reliability && b.credibility)) ? [['Admiralty (A–F / 1–6)', esc(b.admiralty || `${b.reliability}-${b.credibility}`)]] : []),
              ...(b.retrievalDate ? [['Retrieval Date', esc(b.retrievalDate)]] : []),
              ...((b.correctionLog || b.noteLog) ? [['Correction / Note Log', esc(b.correctionLog || b.noteLog)]] : []),
            ] },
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
                backgroundColor: ['#5D7F9E', '#2F7D57', '#9E7A38', '#9E3A41', '#5E5E68'],
                borderRadius: 0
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
                backgroundColor: '#5D7F9E',
                borderRadius: 0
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
            <div class="gt-table-scroll overflow-x-auto thin-scroll max-h-[68vh]">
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
    
      const _srRoot = document.getElementById('tab-sources');
      if (_srRoot && state.data) {
        _srRoot.insertAdjacentHTML('afterbegin', buildUnifiedHubBannerHtml(state.data));
      }
    }

    function buildSourcesShell(d, body) {
      const bpLen = (d.intelBlueprint || []).length;
      return `
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" data-ssub="blueprint" class="rounded-lg border px-3 py-1.5 text-xs font-medium transition ${state.sourcesSub==='blueprint' ? 'border-sky-500/50 bg-sky-500/15 text-sky-200' : 'border-slate-800 bg-navy-850 text-slate-400 hover:text-slate-200'}">Multi-Platform Collection Blueprint (${bpLen})</button>
          <button type="button" data-ssub="telegram" class="rounded-lg border px-3 py-1.5 text-xs font-medium transition ${state.sourcesSub==='telegram' ? 'border-sky-500/50 bg-sky-500/15 text-sky-200' : 'border-slate-800 bg-navy-850 text-slate-400 hover:text-slate-200'}">Telegram Catalog (${d.telegram.length})</button>
          <button type="button" data-ssub="directory" class="rounded-lg border px-3 py-1.5 text-xs font-medium transition ${state.sourcesSub==='directory' ? 'border-sky-500/50 bg-sky-500/15 text-sky-200' : 'border-slate-800 bg-navy-850 text-slate-400 hover:text-slate-200'}">Global Source Directory (${d.sources.length})</button>
        </div>
        ${body}
      `;
    }

    // =========================================================================

    // 14. TAB 8: NUCLEAR & STRATEGIC CAPITAL
    function renderNuclear() {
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
      container.querySelectorAll('tbody tr').forEach((tr, idx) => {
        const row = filtered[idx];
        if (!row) return;
        tr.classList.add('cursor-pointer');
        tr.title = 'Click for Equity Deep-Dive & Scenario Profile';
        tr.addEventListener('click', (ev) => {
          if (ev.target.closest('a')) return;
          openEquityDeepDive(row);
        });
      });

      // GTRAX v2.19 — Append Major Nuclear Sites (32) & Agencies/Regulators (22)
      const sitesAll = state.data.nuclearSites || [];
      const agenciesAll = state.data.nuclearAgencies || [];
      const siteCats = ['All', ...Array.from(new Set(sitesAll.map(s => s.category).filter(Boolean))).sort()];
      const siteStats = ['All', ...Array.from(new Set(sitesAll.map(s => s.status).filter(Boolean))).sort()];
      const agTypes = ['All', ...Array.from(new Set(agenciesAll.map(a => a.type).filter(Boolean))).sort()];
      const sq = (state.nucSiteSearch || '').toLowerCase().trim();
      const sCat = state.nucSiteCat || 'All';
      const sStat = state.nucSiteStatus || 'All';
      const aq = (state.nucAgSearch || '').toLowerCase().trim();
      const aType = state.nucAgType || 'All';

      const sitesFiltered = sitesAll.filter(s => {
        if (sCat !== 'All' && s.category !== sCat) return false;
        if (sStat !== 'All' && s.status !== sStat) return false;
        if (!sq) return true;
        return [s.name, s.region, s.category, s.operator, s.status, s.significance].join(' ').toLowerCase().includes(sq);
      });
      const agFiltered = agenciesAll.filter(a => {
        if (aType !== 'All' && a.type !== aType) return false;
        if (!aq) return true;
        return [a.name, a.acronym, a.type, a.hq, a.mandate, a.leadership].join(' ').toLowerCase().includes(aq);
      });

      const cActive = sitesAll.filter(s => /^Active$/i.test(s.status)).length;
      const cWatch = sitesAll.filter(s => /Conflict/i.test(s.status)).length;
      const cDecomm = sitesAll.filter(s => /Decomm/i.test(s.status)).length;
      const cConst = sitesAll.filter(s => /Construction/i.test(s.status)).length;
      const cHist = sitesAll.filter(s => /Historic/i.test(s.status)).length;

      const geoSectionsHtml = `
        <div class="mt-4 space-y-3">
          <div class="border border-[#1E1E24] bg-[#08080A] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="text-xs font-semibold uppercase tracking-wider text-[#E8E8EC]">Major Nuclear Sites &amp; Facilities (${sitesAll.length})</h3>
              <p class="text-[10px] font-mono text-[#8E8E98]">Geolocated Strategic Hubs, Power Plants, Fuel Cycle, Conflict-Zone Watch &amp; Historic Sites</p>
            </div>
            <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] font-mono text-[10px] text-[#5D7F9E]">${sitesFiltered.length} / ${sitesAll.length} SHOWN</span>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-5 gap-2 font-mono">
            <div class="border border-[#1E1E24] bg-[#0D0D10] p-2"><div class="text-[9px] uppercase text-[#5E5E68]">Active</div><div class="text-base font-semibold text-[#2F7D57] tabular-nums">${cActive}</div></div>
            <div class="border border-[#1E1E24] bg-[#0D0D10] p-2"><div class="text-[9px] uppercase text-[#5E5E68]">Conflict Watch</div><div class="text-base font-semibold text-[#9E7A38] tabular-nums">${cWatch}</div></div>
            <div class="border border-[#1E1E24] bg-[#0D0D10] p-2"><div class="text-[9px] uppercase text-[#5E5E68]">Decommissioning</div><div class="text-base font-semibold text-[#8E8E98] tabular-nums">${cDecomm}</div></div>
            <div class="border border-[#1E1E24] bg-[#0D0D10] p-2"><div class="text-[9px] uppercase text-[#5E5E68]">Under Const.</div><div class="text-base font-semibold text-[#5D7F9E] tabular-nums">${cConst}</div></div>
            <div class="border border-[#1E1E24] bg-[#0D0D10] p-2"><div class="text-[9px] uppercase text-[#5E5E68]">Historic</div><div class="text-base font-semibold text-[#9E3A41] tabular-nums">${cHist}</div></div>
          </div>
          <div class="flex flex-wrap items-center gap-2 border border-[#1E1E24] bg-[#08080A] px-2.5 py-2">
            <input id="nuc-site-search" type="text" value="${esc(state.nucSiteSearch || '')}" placeholder="Filter site, country, operator, significance…" class="px-2.5 py-1.5 text-xs font-mono flex-1 min-w-[200px]" />
            <select id="nuc-site-cat" class="px-2.5 py-1.5 text-xs font-mono">${siteCats.map(c => `<option value="${esc(c)}" ${sCat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
            <select id="nuc-site-status" class="px-2.5 py-1.5 text-xs font-mono">${siteStats.map(st => `<option value="${esc(st)}" ${sStat === st ? 'selected' : ''}>${esc(st)}</option>`).join('')}</select>
          </div>
          <div class="border border-[#1E1E24] bg-[#0D0D10] overflow-x-auto thin-scroll">
            <table class="w-full text-left text-xs">
              <thead>
                <tr class="font-mono uppercase text-[10px] text-[#8E8E98]">
                  <th class="px-2.5 py-2 whitespace-nowrap">Site / Facility</th>
                  <th class="px-2.5 py-2 whitespace-nowrap">Region</th>
                  <th class="px-2.5 py-2 whitespace-nowrap">Category</th>
                  <th class="px-2.5 py-2 whitespace-nowrap">Status</th>
                  <th class="px-2.5 py-2 whitespace-nowrap">Lat / Lon</th>
                  <th class="px-2.5 py-2 min-w-[140px]">Operator</th>
                  <th class="px-2.5 py-2 min-w-[200px]">Significance</th>
                  <th class="px-2.5 py-2 whitespace-nowrap">Rel.</th>
                  <th class="px-2.5 py-2 whitespace-nowrap">Map / Src</th>
                </tr>
              </thead>
              <tbody>
                ${sitesFiltered.map(s => {
                  const stCol = /Conflict/i.test(s.status) ? 'text-[#9E7A38]' : /Historic/i.test(s.status) ? 'text-[#9E3A41]' : /^Active$/i.test(s.status) ? 'text-[#2F7D57]' : 'text-[#5D7F9E]';
                  const u = safeUrl(s.url);
                  return `<tr class="nuc-site-row border-t border-[#1E1E24] hover:bg-[#121216] align-top">
                    <td class="px-2.5 py-2 font-medium text-[#E8E8EC] min-w-[180px]">${esc(s.name)}</td>
                    <td class="px-2.5 py-2 text-[#8E8E98] whitespace-nowrap">${esc(s.region)}</td>
                    <td class="px-2.5 py-2 font-mono text-[10px] text-[#5D7F9E] whitespace-nowrap">${esc(s.category)}</td>
                    <td class="px-2.5 py-2 font-mono text-[10px] ${stCol} whitespace-nowrap">${esc(s.status)}</td>
                    <td class="px-2.5 py-2 font-mono text-[10px] text-[#8E8E98] whitespace-nowrap tabular-nums">${s.lat !== null && s.lon !== null ? `${s.lat.toFixed(3)}, ${s.lon.toFixed(3)}` : '—'}</td>
                    <td class="px-2.5 py-2 text-[#8E8E98] text-[11px]">${esc(s.operator)}</td>
                    <td class="px-2.5 py-2 text-[#E8E8EC] text-[11px]">${esc(s.significance)}</td>
                    <td class="px-2.5 py-2 font-mono text-[10px] text-[#2F7D57] whitespace-nowrap">${esc(s.reliability || '—')}</td>
                    <td class="px-2.5 py-2 whitespace-nowrap space-x-1.5">
                      <button type="button" data-nuc-map="site" data-nuc-id="${esc(s.id)}" class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] font-mono text-[9px] text-[#E8E8EC] hover:border-[#5D7F9E]">MAP →</button>
                      ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" class="font-mono text-[10px] underline text-[#5D7F9E]">SRC ↗</a>` : ''}
                    </td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>

          <div class="border border-[#1E1E24] bg-[#08080A] px-3 py-2 flex flex-wrap items-center justify-between gap-2 mt-4">
            <div>
              <h3 class="text-xs font-semibold uppercase tracking-wider text-[#E8E8EC]">Nuclear Agencies, Regulators &amp; Associations (${agenciesAll.length})</h3>
              <p class="text-[10px] font-mono text-[#8E8E98]">Multilateral Treaty Bodies, National Regulators, Nuclear Vendors &amp; Trade Associations</p>
            </div>
            <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] font-mono text-[10px] text-[#2F7D57]">${agFiltered.length} / ${agenciesAll.length} SHOWN</span>
          </div>
          <div class="flex flex-wrap items-center gap-2 border border-[#1E1E24] bg-[#08080A] px-2.5 py-2">
            <input id="nuc-ag-search" type="text" value="${esc(state.nucAgSearch || '')}" placeholder="Filter agency, acronym, HQ, mandate, leader…" class="px-2.5 py-1.5 text-xs font-mono flex-1 min-w-[200px]" />
            <select id="nuc-ag-type" class="px-2.5 py-1.5 text-xs font-mono">${agTypes.map(t => `<option value="${esc(t)}" ${aType === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
          </div>
          <div class="border border-[#1E1E24] bg-[#0D0D10] overflow-x-auto thin-scroll">
            <table class="w-full text-left text-xs">
              <thead>
                <tr class="font-mono uppercase text-[10px] text-[#8E8E98]">
                  <th class="px-2.5 py-2 whitespace-nowrap">Agency / Body</th>
                  <th class="px-2.5 py-2 whitespace-nowrap">Acronym</th>
                  <th class="px-2.5 py-2 whitespace-nowrap">Type</th>
                  <th class="px-2.5 py-2 whitespace-nowrap">HQ &amp; Coords</th>
                  <th class="px-2.5 py-2 min-w-[180px]">Mandate / Scope</th>
                  <th class="px-2.5 py-2 min-w-[160px]">Key Leadership</th>
                  <th class="px-2.5 py-2 whitespace-nowrap">Rel.</th>
                  <th class="px-2.5 py-2 whitespace-nowrap">Map / Src</th>
                </tr>
              </thead>
              <tbody>
                ${agFiltered.map(a => {
                  const isUnv = /unverified/i.test(a.leadership || '');
                  const u = safeUrl(a.url);
                  return `<tr class="nuc-ag-row border-t border-[#1E1E24] hover:bg-[#121216] align-top">
                    <td class="px-2.5 py-2 font-medium text-[#E8E8EC] min-w-[180px]">${esc(a.name)}</td>
                    <td class="px-2.5 py-2 font-mono text-[10px] text-[#5D7F9E] whitespace-nowrap">${esc(a.acronym)}</td>
                    <td class="px-2.5 py-2 font-mono text-[10px] text-[#2F7D57] whitespace-nowrap">${esc(a.type)}</td>
                    <td class="px-2.5 py-2 text-[#8E8E98] text-[11px] whitespace-nowrap">${esc(a.hq)}<div class="font-mono text-[9px] text-[#5E5E68] tabular-nums">${a.lat !== null && a.lon !== null ? `${a.lat.toFixed(3)}, ${a.lon.toFixed(3)}` : '—'}</div></td>
                    <td class="px-2.5 py-2 text-[#E8E8EC] text-[11px]">${esc(a.mandate)}</td>
                    <td class="px-2.5 py-2 text-[11px] ${isUnv ? 'text-[#9E7A38] font-mono text-[10px]' : 'text-[#E8E8EC]'}">${esc(a.leadership || 'Unverified')}</td>
                    <td class="px-2.5 py-2 font-mono text-[10px] text-[#2F7D57] whitespace-nowrap">${esc(a.reliability || '—')}</td>
                    <td class="px-2.5 py-2 whitespace-nowrap space-x-1.5">
                      <button type="button" data-nuc-map="agency" data-nuc-id="${esc(a.id)}" class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] font-mono text-[9px] text-[#E8E8EC] hover:border-[#2F7D57]">MAP →</button>
                      ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" class="font-mono text-[10px] underline text-[#5D7F9E]">SRC ↗</a>` : ''}
                    </td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
      const nucExtraHost = document.createElement('div');
      nucExtraHost.innerHTML = geoSectionsHtml;
      container.appendChild(nucExtraHost);
      container.querySelector('#nuc-site-search')?.addEventListener('input', e => { state.nucSiteSearch = e.target.value; renderNuclear(); const el = document.getElementById('nuc-site-search'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } });
      container.querySelector('#nuc-site-cat')?.addEventListener('change', e => { state.nucSiteCat = e.target.value; renderNuclear(); });
      container.querySelector('#nuc-site-status')?.addEventListener('change', e => { state.nucSiteStatus = e.target.value; renderNuclear(); });
      container.querySelector('#nuc-ag-search')?.addEventListener('input', e => { state.nucAgSearch = e.target.value; renderNuclear(); const el = document.getElementById('nuc-ag-search'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } });
      container.querySelector('#nuc-ag-type')?.addEventListener('change', e => { state.nucAgType = e.target.value; renderNuclear(); });
      container.querySelectorAll('[data-nuc-map]').forEach(btn => btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (window.__gtraxFocusNuclearOnMap) window.__gtraxFocusNuclearOnMap(btn.dataset.nucMap, btn.dataset.nucId);
      }));

    }

    // 15. TAB 9: AI, TECH & IC NEXUS
    function renderAiIc() {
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

      container.insertAdjacentHTML('beforeend', `
        <div class="intel-card p-3 space-y-2">
          <div class="flex items-center justify-between">
            <div>
              <h2 class="text-xs font-semibold uppercase tracking-wider text-[#E8E8EC]">Federal, Military &amp; IC AI Programs &amp; Bots (${(state.data.aiBots||[]).length})</h2>
              <p class="text-[10px] font-mono text-[#5E5E68]">Unclassified public portals &amp; operational LLM stacks (incl. America.gov, GenAI.mil)</p>
            </div>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead>
                <tr>
                  <th class="py-1.5 pr-3">Program / Bot</th>
                  <th class="py-1.5 pr-3">Agency / Sponsor</th>
                  <th class="py-1.5 pr-3">Access</th>
                  <th class="py-1.5 pr-3">Models / Vendor</th>
                  <th class="py-1.5 pr-3">Status</th>
                  <th class="py-1.5 pr-3">Scale / Notes</th>
                  <th class="py-1.5">Src</th>
                </tr>
              </thead>
              <tbody>
                ${(state.data.aiBots||[]).map(b => `
                  <tr>
                    <td class="py-1.5 pr-3 font-medium text-[#E8E8EC] whitespace-nowrap">${esc(b.program || '')}</td>
                    <td class="py-1.5 pr-3 text-[#8E8E98]">${esc(b.agency || '')}</td>
                    <td class="py-1.5 pr-3 font-mono text-[10px] text-[#8E8E98]">${esc(b.classification || '')}</td>
                    <td class="py-1.5 pr-3 text-[#E8E8EC]">${esc(b.models || '')}</td>
                    <td class="py-1.5 pr-3 font-mono text-[10px] text-[#5D7F9E]">${esc(b.status || '')}</td>
                    <td class="py-1.5 pr-3 text-[#8E8E98]">${esc(b.scale || '')}</td>
                    <td class="py-1.5 whitespace-nowrap">${b.sourceUrl && /^https?:\/\//i.test(b.sourceUrl) ? `<a href="${esc(b.sourceUrl)}" target="_blank" rel="noopener noreferrer" class="underline text-[#5D7F9E]">Link</a>` : '<span class="text-[#5E5E68]">—</span>'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `);
      const srch = document.getElementById('ai-search');
      if (srch) srch.addEventListener('input', e => { state.aiSearch = e.target.value; renderAiIc(); const el = document.getElementById('ai-search'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } });
      const sel = document.getElementById('ai-cat');
      if (sel) sel.addEventListener('change', e => { state.aiCat = e.target.value; renderAiIc(); });
      document.querySelectorAll('.ai-prio-btn').forEach(btn => {
        btn.addEventListener('click', () => { state.aiPriority = btn.dataset.aiPrio; renderAiIc(); });
      });
    }



    // SHARED BINDERS (Restored from monolith split)
    function bindRowClicks(container, rows, onOpen) {
      container.querySelectorAll('[data-idx]').forEach(el => {
        el.addEventListener('click', () => {
          const item = rows[Number(el.dataset.idx)];
          if (item) onOpen(item);
        });
      });
    }
    function bindSortHeaders(container, rerender) {
      container.querySelectorAll('[data-sort]').forEach(th => {
        th.addEventListener('click', () => {
          const [tbl, key] = th.dataset.sort.split(':');
          const cur = state.sort[tbl];
          if (cur && cur.key === key) {
            cur.dir = cur.dir === 'asc' ? 'desc' : 'asc';
          } else {
            state.sort[tbl] = { key, dir: 'asc' };
          }
          rerender();
        });
      });
    }

export {
  openDrawer, closeDrawer, destroyChart,
  renderOverview, renderMarkets, renderMonitorFeed,
  renderPlayers, renderThreats, renderSources,
  renderNuclear, renderAiIc
};
