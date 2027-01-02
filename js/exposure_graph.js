// GTRAX — Critical-Mineral & Defense Export-Control Exposure Graph (Beachhead Feature)
// Links SC-M01..SC-M44 bottlenecks -> export controls/deadlines -> defense platforms -> correlated tickers/FX
// Includes verified EMSO / Counter-UAS partner link: MSI (Silvus/RFeye) <-> Rheinmetall Air Defence (Skynex / Skymaster)
// Strict Guardrail: CORRELATION ≠ CAUSATION · Vendor specs labeled explicitly · Zero fabricated live quotes.
import { state, esc, safeUrl } from './utils.js?v=3.0b11';
import { freshnessBadgeHtml } from './freshness.js?v=3.0b11';

const egState = {
  filter: 'restricted', // 'all' | 'critical' | 'restricted' | 'deadlines' | 'emso'
  search: '',
  selectedId: null,
};

function parseRuleTag(r) {
  const txt = `${r.restrictions || ''} ${r.component || ''} ${r.category || ''} ${r.concentration || ''}`.toLowerCase();
  if (/skynex|skymaster|rfeye|silvus|remp|streamcaster|fasst\s*6000|emso/.test(txt)) {
    return { label: 'NATO/EU Air-Defense & Counter-UAS (Oct 30, 2026)', tier: 'Documented', color: '#00d4ff', deadline: 'Active' };
  }
  if (/ndfeb|smco|rare-earth|magnet/.test(txt)) {
    return { label: 'DoW Magnet Ban (Jan 1, 2027)', tier: 'Documented', color: '#E37A80', deadline: '2027-01-01' };
  }
  if (/mofcom|no\.?\s*63|robot|actuator|servo|drone|uav/.test(txt)) {
    return { label: 'MOFCOM No. 63 / Dual-Use Export Control', tier: 'Official Claim', color: '#E6C987', deadline: 'Active' };
  }
  if (/gallium|germanium|antimony|ga\/ge|sb|graphite|tungsten/.test(txt)) {
    return { label: 'PRC Critical-Mineral Export Licensing', tier: 'Documented', color: '#E6C987', deadline: 'Active' };
  }
  if (/hbm|cowos|euv|litho|semicon|foundry|fpga|chip|node|asic/.test(txt)) {
    return { label: 'BIS Semiconductor & Tooling Controls', tier: 'Documented', color: '#00d4ff', deadline: 'Active' };
  }
  if (/1260h|itar|ear|sanction|embargo|entity list|ban/.test(txt)) {
    return { label: 'BIS / Sec. 1260H / ITAR Restriction', tier: 'Documented', color: '#C2994A', deadline: 'Active' };
  }
  if (String(r.restrictions || '').trim()) {
    return { label: String(r.restrictions).slice(0, 42) + (String(r.restrictions).length > 42 ? '…' : ''), tier: 'Official Claim', color: '#5D7F9E', deadline: 'Tracked' };
  }
  return { label: 'No Active Ban (Single-Source Watch)', tier: 'Est. / Watch', color: '#5E5E68', deadline: 'Watch' };
}

function isEmsoCuas(r) {
  const txt = `${r.id || ''} ${r.component || ''} ${r.category || ''} ${r.programs || ''} ${r.suppliers || ''}`.toLowerCase();
  return /sc-m44|emso|silvus|rfeye|skynex|skymaster|manet|counter-uas|c-uas|passive rf|ew\s*\/|remp/.test(txt);
}

function splitChips(raw, max = 3) {
  if (!raw) return ['—'];
  return String(raw)
    .split(/[,;/]+/)
    .map(x => x.trim())
    .filter(Boolean)
    .slice(0, max);
}

function evidenceBadge(tier) {
  if (tier === 'Documented') {
    return `<span class="px-1 py-0.5 border border-[#2F7D57]/60 bg-[#0D1E16] text-[#54A47D] font-mono text-[8px] uppercase">Documented</span>`;
  }
  if (tier === 'Official Claim') {
    return `<span class="px-1 py-0.5 border border-[#5D7F9E]/60 bg-[#0B1116] text-[#8BB4D9] font-mono text-[8px] uppercase">Official Claim</span>`;
  }
  return `<span class="px-1 py-0.5 border border-[#9E7A38]/60 bg-[#1B1508] text-[#E6C987] font-mono text-[8px] uppercase">${esc(tier)}</span>`;
}

export function renderExposureGraphPanel(hostId = 'exposure-graph-panel') {
  const host = document.getElementById(hostId);
  if (!host || !state.data) return;

  const rows = state.data.supplyChain || [];
  if (!rows.length) {
    host.innerHTML = '';
    return;
  }

  const enriched = rows.map(r => ({ ...r, _rule: parseRuleTag(r) }));
  const q = egState.search.trim().toLowerCase();

  const filtered = enriched.filter(r => {
    if (egState.filter === 'critical' && Number(r.vulnerability) < 4) return false;
    if (egState.filter === 'restricted' && !String(r.restrictions || '').trim()) return false;
    if (egState.filter === 'emso' && !isEmsoCuas(r)) return false;
    if (egState.filter === 'deadlines' && r._rule.deadline === 'Watch' && r._rule.deadline !== '2027-01-01') {
      return /2027|jan|ban|mofcom|no\.?\s*63|1260h|bis|oct 30, 2026/i.test(`${r.restrictions || ''} ${r._rule.label}`);
    }
    if (!q) return true;
    return [r.id, r.component, r.category, r.countries, r.suppliers, r.programs, r.tickers, r.restrictions, r._rule.label]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  const visible = filtered.slice(0, 10);
  if (!egState.selectedId || !visible.some(r => r.id === egState.selectedId)) {
    egState.selectedId = visible[0]?.id || enriched[0]?.id || null;
  }
  const active = enriched.find(r => r.id === egState.selectedId) || visible[0] || enriched[0];

  const icod = state.data?.meta?.snapshotTimestamp || '';
  const restrictedCount = enriched.filter(r => String(r.restrictions || '').trim()).length;
  const criticalCount = enriched.filter(r => Number(r.vulnerability) >= 4).length;
  const emsoCount = enriched.filter(isEmsoCuas).length;

  const rulesList = [...new Map(visible.map(r => [r._rule.label, r._rule])).values()];
  const platformsList = [...new Set(visible.flatMap(r => splitChips(r.programs, 2)))].slice(0, 10);
  const tickersList = [...new Set(visible.flatMap(r => splitChips(r.tickers, 2)))].slice(0, 10);

  const activePlatforms = new Set(splitChips(active?.programs, 4));
  const activeTickers = new Set(splitChips(active?.tickers, 4));
  const activeSources = Array.isArray(active?.sources) ? active.sources.map(safeUrl).filter(Boolean) : [];

  host.innerHTML = `
    <section class="bg-[#0D0D10] border border-[#2A2A32] p-3 space-y-2.5">
      <div class="flex flex-wrap items-start justify-between gap-2 border-b border-[#1E1E24] pb-2">
        <div class="space-y-0.5">
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="text-xs font-semibold uppercase tracking-wider text-[#E8E8EC]">Critical-Mineral &amp; Export-Control Exposure Graph</h2>
            <span class="px-1.5 py-0.5 border border-[#00d4ff]/50 bg-[#071A21] text-[#00d4ff] font-mono text-[8.5px] uppercase">SC-M01–SC-M${String(rows.length).padStart(2, '0')} · Beachhead Matrix</span>
            <span class="px-1.5 py-0.5 border border-[#9E7A38]/60 bg-[#1B1508] text-[#E6C987] font-mono text-[8.5px] uppercase">CORRELATION ≠ CAUSATION</span>
          </div>
          <p class="font-mono text-[9.5px] text-[#8E8E98]">Click any bottleneck node to trace: <span class="text-[#C7C7CF]">Material/Component → Export Control / Deadline → Defense Platform → Correlated Public Ticker / Commodity / FX</span></p>
        </div>
        <div class="flex items-center gap-2">
          ${freshnessBadgeHtml(icod)}
        </div>
      </div>

      <div class="bg-[#07141A] border border-[#00d4ff]/40 px-2.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[10px]">
        <div class="space-y-0.5 min-w-[260px] flex-1">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="font-mono text-[8.5px] px-1 py-0.5 border border-[#00d4ff]/60 bg-[#071A21] text-[#00d4ff] uppercase">INN-54 · SC-M44</span>
            ${evidenceBadge('Documented')}
            <span class="font-semibold text-[#E8E8EC]">MSI (Motorola Solutions) – Silvus / RFeye</span>
            <span class="font-mono text-[#00d4ff]">↔</span>
            <span class="font-semibold text-[#E8E8EC]">Rheinmetall Air Defence (Skynex / Skymaster REMP)</span>
          </div>
          <div class="font-mono text-[9px] text-[#A9B4DF]">
            Silvus acq. Aug 6, 2025 · CRFS/RFeye acq. Sept 2025 (rebranded Silvus Nov 3, 2026) · Oct 30, 2026 Rheinmetall passive RF REMP agreement · <span class="text-[#E6C987]">Vendor specs:</span> StreamCaster MINI 5200 (550+ nodes / up to 100 Mbps, AES-256 / FIPS 140-3, Spectrum Dominance 2.0) &amp; FASST 6000 / RFeye (3+ node triangulation)
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-1.5 font-mono text-[8.5px]">
          <button type="button" data-eg-jump="SC-M44" class="px-2 py-0.5 border border-[#00d4ff] bg-[#071A21] text-[#00d4ff] uppercase cursor-pointer hover:bg-[#0B2A36]">Trace SC-M44 ⌖</button>
          <a href="https://www.rheinmetall.com/en/media/news-watch/news/2026/10/2026-10-30-rheinmetall-and-silvus-technologies-are-strengthening-airspace-security" target="_blank" rel="noopener noreferrer" class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[#C7C7CF] hover:text-[#00d4ff]">Rheinmetall</a>
          <a href="https://silvustechnologies.com/products/streamcaster-mini-5200" target="_blank" rel="noopener noreferrer" class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[#C7C7CF] hover:text-[#00d4ff]">MINI 5200</a>
          <a href="https://silvustechnologies.com/resources/news/" target="_blank" rel="noopener noreferrer" class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[#C7C7CF] hover:text-[#00d4ff]">Silvus News</a>
          <a href="https://www.govconexec.com/2026/11/rheinmetall-silvus-passive-rf-sensors-air-defense/" target="_blank" rel="noopener noreferrer" class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[#C7C7CF] hover:text-[#00d4ff]">GovConExec</a>
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2 font-mono text-[9.5px]">
        <div class="flex flex-wrap items-center gap-1">
          ${[
            ['restricted', `Export-Restricted (${restrictedCount})`],
            ['critical', `Critical Vuln 4–5 (${criticalCount})`],
            ['emso', `EMSO / C-UAS (${emsoCount})`],
            ['deadlines', '2027 Deadlines & Rules'],
            ['all', `All Nodes (${rows.length})`],
          ].map(([k, lbl]) => `
            <button type="button" data-eg-filter="${k}" class="px-2 py-0.5 border uppercase cursor-pointer ${egState.filter === k ? 'border-[#00d4ff] bg-[#071A21] text-[#00d4ff]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}">${lbl}</button>
          `).join('')}
        </div>
        <input id="eg-search" type="search" value="${esc(egState.search)}" placeholder="Trace ticker, mineral, rule..." class="px-2 py-1 text-[10px] font-mono bg-[#08080A] border border-[#2A2A32] text-[#E8E8EC] w-full sm:w-52 focus:outline-none focus:border-[#00d4ff]" />
      </div>

      <div class="relative overflow-x-auto thin-scroll">
        <div id="eg-matrix" class="grid grid-cols-1 md:grid-cols-4 md:min-w-[820px] gap-3 relative py-1">
          <!-- Column 1: Bottlenecks -->
          <div class="space-y-1.5 relative z-10">
            <div class="font-mono text-[9px] uppercase tracking-wider text-[#5D7F9E] border-b border-[#1E1E24] pb-1">1. Bottleneck Node (${visible.length}/${filtered.length})</div>
            ${visible.map(r => {
              const isSel = active?.id === r.id;
              return `
                <button type="button" data-eg-node="${esc(r.id)}" class="w-full text-left px-2 py-1.5 border cursor-pointer transition-colors ${isSel ? 'border-[#00d4ff] bg-[#071A21] text-[#E8E8EC]' : 'border-[#1E1E24] bg-[#08080A] text-[#C7C7CF] hover:border-[#3B4A5A]'}">
                  <div class="flex items-center justify-between gap-1">
                    <span class="font-mono text-[9px] font-semibold ${isSel ? 'text-[#00d4ff]' : 'text-[#5D7F9E]'}">${esc(r.id)}</span>
                    <span class="font-mono text-[8px] ${Number(r.vulnerability) >= 5 ? 'text-[#E37A80]' : 'text-[#E6C987]'}">V${esc(r.vulnerability || '—')}</span>
                  </div>
                  <div class="text-[10.5px] leading-tight truncate" title="${esc(r.component)}">${esc(r.component)}</div>
                </button>
              `;
            }).join('')}
          </div>

          <!-- Column 2: Export Controls / Deadlines -->
          <div class="space-y-1.5 relative z-10">
            <div class="font-mono text-[9px] uppercase tracking-wider text-[#E6C987] border-b border-[#1E1E24] pb-1">2. Control / Deadline</div>
            ${rulesList.map(rule => {
              const isSel = active?._rule?.label === rule.label;
              return `
                <div data-eg-rule="${esc(rule.label)}" class="px-2 py-1.5 border ${isSel ? 'border-[#E6C987] bg-[#1B1508] text-[#E8E8EC]' : 'border-[#1E1E24] bg-[#08080A] text-[#8E8E98]'}">
                  <div class="flex items-center justify-between gap-1 mb-0.5">
                    ${evidenceBadge(rule.tier)}
                    <span class="font-mono text-[8px] text-[#C7C7CF]">${esc(rule.deadline)}</span>
                  </div>
                  <div class="text-[10px] leading-tight">${esc(rule.label)}</div>
                </div>
              `;
            }).join('')}
          </div>

          <!-- Column 3: Defense Platforms -->
          <div class="space-y-1.5 relative z-10">
            <div class="font-mono text-[9px] uppercase tracking-wider text-[#8BB4D9] border-b border-[#1E1E24] pb-1">3. Exposed Platforms</div>
            ${platformsList.map(p => {
              const isSel = activePlatforms.has(p);
              return `
                <div class="px-2 py-1.5 border text-[10px] leading-tight ${isSel ? 'border-[#5D7F9E] bg-[#121A24] text-[#E8E8EC] font-medium' : 'border-[#1E1E24] bg-[#08080A] text-[#6E6E7A]'}">
                  ${esc(p)}
                </div>
              `;
            }).join('')}
          </div>

          <!-- Column 4: Correlated Public Tickers / Commodities / FX -->
          <div class="space-y-1.5 relative z-10">
            <div class="font-mono text-[9px] uppercase tracking-wider text-[#54A47D] border-b border-[#1E1E24] pb-1">4. Correlated Assets <span class="text-[#9E7A38]">(≠ Causation)</span></div>
            ${tickersList.map(t => {
              const isSel = activeTickers.has(t);
              return `
                <div class="px-2 py-1.5 border font-mono text-[10px] flex items-center justify-between gap-1 ${isSel ? 'border-[#2F7D57] bg-[#0D1E16] text-[#7EE8B2] font-semibold' : 'border-[#1E1E24] bg-[#08080A] text-[#6E6E7A]'}">
                  <span class="truncate" title="${esc(t)}">${esc(t)}</span>
                  ${isSel ? `<span class="text-[7.5px] uppercase text-[#E6C987] shrink-0">CORR</span>` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>

      ${active ? `
        <div class="bg-[#08080A] border border-[#1E1E24] px-3 py-2 flex flex-wrap items-start justify-between gap-3 text-[11px]">
          <div class="space-y-1 min-w-[260px] flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-mono font-semibold text-[#00d4ff]">${esc(active.id)}</span>
              <span class="text-[#E8E8EC] font-medium">${esc(active.component)}</span>
              ${evidenceBadge(active._rule.tier)}
              <span class="font-mono text-[9px] text-[#E6C987]">Vuln ${esc(active.vulnerability || '—')}/5 · Subst: ${esc(active.substitutionDifficulty || '—')}</span>
            </div>
            <div class="text-[#C7C7CF]"><span class="font-mono text-[9.5px] uppercase text-[#6E6E7A]">Restriction / Rule:</span> ${esc(active.restrictions || active._rule.label)}</div>
            <div class="text-[#8E8E98]"><span class="font-mono text-[9.5px] uppercase text-[#6E6E7A]">Concentration:</span> ${esc(active.countries || '—')} — ${esc(active.concentration || '—')}</div>
            ${active.vendorSpecsNote ? `<div class="text-[10px] font-mono text-[#E6C987]">${esc(active.vendorSpecsNote)}</div>` : ''}
            ${activeSources.length ? `<div class="flex flex-wrap gap-1.5 pt-0.5 font-mono text-[8.5px]">${activeSources.map((u, idx) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" class="text-[#8BB4D9] hover:text-[#00d4ff] underline">Source ${idx + 1} ↗</a>`).join('')}</div>` : ''}
          </div>
          <div class="space-y-1 max-w-[340px]">
            <div class="font-mono text-[9px] uppercase text-[#6E6E7A]">Alternatives &amp; Exposed Programs</div>
            <div class="text-[10.5px] text-[#C7C7CF]">${esc(active.alternatives || 'Limited near-term substitutes')}</div>
            <div class="font-mono text-[9.5px] text-[#54A47D]">${esc(active.tickers || '—')} <span class="text-[#9E7A38]">· CORRELATION ≠ CAUSATION</span></div>
          </div>
        </div>
      ` : ''}
    </section>
  `;

  host.querySelectorAll('[data-eg-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      egState.filter = btn.dataset.egFilter || 'restricted';
      renderExposureGraphPanel(hostId);
    });
  });
  host.querySelectorAll('[data-eg-jump]').forEach(btn => {
    btn.addEventListener('click', () => {
      egState.filter = 'emso';
      egState.search = '';
      egState.selectedId = btn.dataset.egJump || 'SC-M44';
      renderExposureGraphPanel(hostId);
    });
  });
  host.querySelector('#eg-search')?.addEventListener('input', e => {
    egState.search = e.target.value;
    renderExposureGraphPanel(hostId);
    const inp = host.querySelector('#eg-search');
    if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  });
  host.querySelectorAll('[data-eg-node]').forEach(btn => {
    btn.addEventListener('click', () => {
      egState.selectedId = btn.dataset.egNode;
      renderExposureGraphPanel(hostId);
    });
  });
}
