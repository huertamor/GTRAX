// GTRAX — Sitting U.S. Congress Registry (119th Sitting; 120th Jan 3, 2027 assign. pending)
// Standalone loader backed by data/congress_members.json (537 members: 100 Sen, 431 voting Rep, 6 Del/RC).
// Strictly public clear-net records only (zero private/medical data).
import { esc } from './utils.js?v=3.0b11';

const cState = {
  loaded: false,
  loading: false,
  error: '',
  meta: null,
  members: [],
  chamber: 'all', // 'all' | 'Sen' | 'Hse' | 'DelRC'
  party: 'all',   // 'all' | 'R' | 'D' | 'I'
  search: '',
  limit: 75,
};

function isDelRc(m) {
  return m.chamber === 'Hse' && /-(Del|RC)$/i.test(String(m.stateDist || ''));
}

function ensureLoaded(hostId) {
  if (cState.loaded || cState.loading) return;
  cState.loading = true;
  fetch('./data/congress_members.json?v=3.0b11', { cache: 'no-cache' })
    .then(r => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    })
    .then(json => {
      cState.meta = json.meta || {};
      cState.members = Array.isArray(json.members) ? json.members : [];
      cState.loaded = true;
      cState.error = '';
    })
    .catch(err => {
      cState.error = err?.message || 'Unable to load congress_members.json';
      cState.loaded = true;
    })
    .finally(() => {
      cState.loading = false;
      if (hostId) renderCongressPanel(hostId);
    });
}

function partyBadge(party) {
  if (party === 'R') return `<span class="px-1 py-0.5 border border-[#E37A80]/60 bg-[#221012] text-[#E37A80] font-mono text-[8.5px]">R</span>`;
  if (party === 'D') return `<span class="px-1 py-0.5 border border-[#4aa3ff]/60 bg-[#0D1826] text-[#8ec5ff] font-mono text-[8.5px]">D</span>`;
  return `<span class="px-1 py-0.5 border border-[#E6C987]/60 bg-[#1B1508] text-[#E6C987] font-mono text-[8.5px]">${esc(party || 'I')}</span>`;
}

export function renderCongressPanel(hostId = 'congress-registry-panel') {
  const host = document.getElementById(hostId);
  if (!host) return;

  if (!cState.loaded) {
    host.innerHTML = `
      <section class="intel-card rounded-xl p-3 text-xs font-mono text-[#8E8E98]">
        Loading Sitting U.S. Congress Registry (537 members)…
      </section>`;
    ensureLoaded(hostId);
    return;
  }

  if (cState.error) {
    host.innerHTML = `
      <section class="intel-card rounded-xl p-3 text-xs font-mono text-[#E37A80]">
        Unable to load U.S. Congress registry: ${esc(cState.error)}
      </section>`;
    return;
  }

  const all = cState.members;
  const meta = cState.meta || {};
  const cntSen = all.filter(m => m.chamber === 'Sen').length;
  const cntDel = all.filter(isDelRc).length;
  const cntHouse = all.filter(m => m.chamber === 'Hse' && !isDelRc(m)).length;
  const cntR = all.filter(m => m.party === 'R').length;
  const cntD = all.filter(m => m.party === 'D').length;
  const cntI = all.filter(m => m.party !== 'R' && m.party !== 'D').length;

  const q = cState.search.trim().toLowerCase();
  const filtered = all.filter(m => {
    if (cState.chamber === 'Sen' && m.chamber !== 'Sen') return false;
    if (cState.chamber === 'Hse' && (m.chamber !== 'Hse' || isDelRc(m))) return false;
    if (cState.chamber === 'DelRC' && !isDelRc(m)) return false;
    if (cState.party !== 'all' && m.party !== cState.party) return false;
    if (!q) return true;
    return [m.bioguideId, m.name, m.stateDist, m.party, m.committees, m.focus, m.fecId, m.publicBio]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  const shown = filtered.slice(0, cState.limit);
  const remaining = Math.max(0, filtered.length - shown.length);

  host.innerHTML = `
    <section class="intel-card rounded-xl p-3 space-y-2.5">
      <div class="flex flex-wrap items-start justify-between gap-2 border-b border-slate-800 pb-2">
        <div class="space-y-0.5">
          <div class="flex flex-wrap items-center gap-2">
            <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-100">U.S. Congress — Sitting Registry (${all.length} Members)</h3>
            <span class="px-1.5 py-0.5 border border-[#00d4ff]/50 bg-[#071A21] text-[#00d4ff] font-mono text-[8.5px] uppercase">${esc(meta.sessionFlag || '119th Sitting; 120th Jan 3, 2027 (assign. pending)')}</span>
            <span class="px-1.5 py-0.5 border border-[#9E7A38]/60 bg-[#1B1508] text-[#E6C987] font-mono text-[8.5px] uppercase">${esc(meta.vacancies ?? 4)} House Vacancies</span>
          </div>
          <p class="font-mono text-[9.5px] text-slate-400">
            ${cntSen} Senators · ${cntHouse} voting Reps · ${cntDel} Del/RC · ${cntR}R / ${cntD}D / ${cntI}I · FEC ID: ${meta.withFecId ?? '—'}/${all.length} · Public bio (b./1st/Terms): ${meta.withPublicBio ?? '—'}/${all.length} · <span class="text-[#E6C987]">Donor-sector totals &amp; 120th Congress committee re-assignments pending.</span>
          </p>
        </div>
        <span class="font-mono text-[9px] text-slate-500 uppercase">[C]=Chair · [RM]=Ranking · [V]=Vice Chair</span>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
        <div class="flex flex-wrap items-center gap-1">
          ${[
            ['all', `All (${all.length})`],
            ['Sen', `Senate (${cntSen})`],
            ['Hse', `House (${cntHouse})`],
            ['DelRC', `Del/RC (${cntDel})`],
          ].map(([k, lbl]) => `
            <button type="button" data-cg-chamber="${k}" class="sc-hz-pill whitespace-nowrap ${cState.chamber === k ? 'active' : ''}">${lbl}</button>
          `).join('')}
          <span class="mx-1 text-slate-600">|</span>
          ${[
            ['all', 'All Parties'],
            ['R', `R (${cntR})`],
            ['D', `D (${cntD})`],
            ['I', `I (${cntI})`],
          ].map(([k, lbl]) => `
            <button type="button" data-cg-party="${k}" class="sc-hz-pill whitespace-nowrap ${cState.party === k ? 'active' : ''}">${lbl}</button>
          `).join('')}
        </div>
        <div class="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <input id="cg-search" type="search" value="${esc(cState.search)}" placeholder="Search name, state, committee, Bioguide, FEC..." class="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-[10px] text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500 w-full sm:w-64" />
          <span class="text-slate-400 whitespace-nowrap">${shown.length} / ${filtered.length}</span>
        </div>
      </div>

      <div class="gt-table-scroll overflow-x-auto thin-scroll max-h-[60vh]">
        <table class="w-full text-left text-[11px]">
          <thead class="sticky top-0 z-10 border-b border-slate-800 bg-navy-950 text-[9.5px] font-mono uppercase text-slate-400">
            <tr>
              <th class="px-2 py-1.5">Chamber</th>
              <th class="px-2 py-1.5">Dist</th>
              <th class="px-2 py-1.5">Party</th>
              <th class="px-2 py-1.5">Member</th>
              <th class="px-2 py-1.5">Bioguide</th>
              <th class="px-2 py-1.5 min-w-[240px]">Committees &amp; Sub-Leads</th>
              <th class="px-2 py-1.5 min-w-[140px]">Focus</th>
              <th class="px-2 py-1.5">FEC ID</th>
              <th class="px-2 py-1.5">Public Bio</th>
            </tr>
          </thead>
          <tbody>
            ${shown.map(m => `
              <tr class="border-b border-slate-800/60 hover:bg-slate-900/50">
                <td class="px-2 py-1 font-mono text-[9.5px] text-slate-400 whitespace-nowrap">${isDelRc(m) ? 'Del/RC' : esc(m.chamber)}</td>
                <td class="px-2 py-1 font-mono text-[9.5px] text-sky-300 whitespace-nowrap">${esc(m.stateDist)}</td>
                <td class="px-2 py-1">${partyBadge(m.party)}</td>
                <td class="px-2 py-1 text-slate-100 font-medium whitespace-nowrap">${esc(m.name)}</td>
                <td class="px-2 py-1 font-mono text-[9.5px] text-slate-400 whitespace-nowrap">${esc(m.bioguideId)}</td>
                <td class="px-2 py-1 text-slate-300 max-w-[320px] truncate" title="${esc(m.committees)}">${esc(m.committees || '—')}</td>
                <td class="px-2 py-1 text-slate-400 max-w-[180px] truncate" title="${esc(m.focus)}">${esc(m.focus || '—')}</td>
                <td class="px-2 py-1 font-mono text-[9.5px] text-emerald-400 whitespace-nowrap">${esc(m.fecId || 'Pending')}</td>
                <td class="px-2 py-1 font-mono text-[9.5px] text-slate-400 whitespace-nowrap">${esc(m.publicBio || '—')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      ${remaining > 0 ? `
        <div class="flex items-center justify-center gap-2 pt-1 font-mono text-[10px]">
          <button type="button" id="cg-load-more" class="px-3 py-1 border border-slate-700 bg-slate-900 text-slate-200 hover:border-sky-500 rounded cursor-pointer">Show 100 more (${remaining} remaining)</button>
          <button type="button" id="cg-show-all" class="px-3 py-1 border border-slate-700 bg-slate-950 text-slate-400 hover:text-slate-100 rounded cursor-pointer">Show all ${filtered.length}</button>
        </div>
      ` : ''}
    </section>
  `;

  host.querySelectorAll('[data-cg-chamber]').forEach(btn => btn.addEventListener('click', () => {
    cState.chamber = btn.dataset.cgChamber || 'all';
    cState.limit = 75;
    renderCongressPanel(hostId);
  }));
  host.querySelectorAll('[data-cg-party]').forEach(btn => btn.addEventListener('click', () => {
    cState.party = btn.dataset.cgParty || 'all';
    cState.limit = 75;
    renderCongressPanel(hostId);
  }));
  host.querySelector('#cg-search')?.addEventListener('input', e => {
    cState.search = e.target.value;
    cState.limit = 75;
    renderCongressPanel(hostId);
    const inp = host.querySelector('#cg-search');
    if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  });
  host.querySelector('#cg-load-more')?.addEventListener('click', () => {
    cState.limit += 100;
    renderCongressPanel(hostId);
  });
  host.querySelector('#cg-show-all')?.addEventListener('click', () => {
    cState.limit = filtered.length;
    renderCongressPanel(hostId);
  });
}
