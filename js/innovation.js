// GTRAX Innovation Portfolio (INN-01..INN-22 · ARC-057) — Mobile-Friendly Filterable Directory
// Zero personal contacts, public corporate/IR portals only.
import { esc, safeUrl } from './utils.js?v=2.54';

function domainStyle(domain) {
  const d = String(domain || '').toUpperCase();
  if (d.includes('MINERAL')) return { border: 'border-[#f5c542]/60', bg: 'bg-[#1D1808]', text: 'text-[#f5c542]' };
  if (d.includes('SPACE')) return { border: 'border-[#43d98a]/60', bg: 'bg-[#0D1E16]', text: 'text-[#43d98a]' };
  if (d.includes('NAVAL')) return { border: 'border-[#4aa3ff]/60', bg: 'bg-[#0D1826]', text: 'text-[#4aa3ff]' };
  if (d.includes('EW') || d.includes('MISSILE')) return { border: 'border-[#ff7a7f]/60', bg: 'bg-[#221012]', text: 'text-[#ff7a7f]' };
  return { border: 'border-[#00d4ff]/60', bg: 'bg-[#071A21]', text: 'text-[#00d4ff]' };
}

function postureBadgeStyle(posture) {
  const p = String(posture || '').toLowerCase();
  if (p.includes('off') && p.includes('def')) return 'border-[#c084fc]/60 bg-[#1B1024] text-[#d8b4fe]';
  if (p.includes('off')) return 'border-[#ff5a5f]/60 bg-[#241013] text-[#ff8a8e]';
  if (p.includes('def')) return 'border-[#4aa3ff]/60 bg-[#0D1826] text-[#8ec5ff]';
  return 'border-[#43d98a]/60 bg-[#0D1E16] text-[#7ee8b2]';
}

const innState = {
  loaded: false,
  loading: false,
  error: '',
  items: [],
  domains: [],
  domainFilter: 'ALL',
  postureFilter: 'ALL', // 'ALL' | 'OFFENSIVE' | 'DEFENSIVE' | 'DUAL-USE'
  collapsed: false,
};

function ensureLoaded(hostId) {
  if (innState.loaded || innState.loading) return;
  innState.loading = true;
  fetch('./data/innovation_portfolio.json?v=2.54', { cache: 'no-cache' })
    .then(r => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    })
    .then(json => {
      innState.items = Array.isArray(json.items) ? json.items : [];
      innState.domains = Array.isArray(json.domains) && json.domains.length
        ? json.domains
        : [...new Set(innState.items.map(it => it.domain).filter(Boolean))].sort();
      innState.loaded = true;
      innState.error = '';
    })
    .catch(err => {
      innState.error = err?.message || 'Unable to load innovation_portfolio.json';
      innState.loaded = true;
    })
    .finally(() => {
      innState.loading = false;
      if (hostId) renderInnovationPanel(hostId);
    });
}

function renderCardHtml(it) {
  const dc = domainStyle(it.domain);
  const pStyle = postureBadgeStyle(it.posture);
  const portal = safeUrl(it.portalUrl || '');
  const src = safeUrl(it.sourceUrl || '');
  const scPills = (it.linkedScenarios || []).map(sc => `<span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[8.5px] font-mono text-[#A9B4DF]">${esc(sc)}</span>`).join('');
  return `
    <article class="bg-[#08080A] border border-[#1E1E24] hover:border-[#2F3A4A] p-3 flex flex-col justify-between gap-2">
      <div class="space-y-1.5">
        <div class="flex items-start justify-between gap-2">
          <div>
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-mono text-[9.5px] font-semibold text-[#00d4ff]">${esc(it.innId)}</span>
              ${it.cpId ? `<span class="px-1 py-0.5 border border-[#5D7F9E]/60 bg-[#0D131B] font-mono text-[8.5px] text-[#A9B4DF]">${esc(it.cpId)}</span>` : `<span class="px-1 py-0.5 border border-[#2A2A32] font-mono text-[8.5px] text-[#8E8E98]">${esc(it.countryCode)}</span>`}
              ${it.posture ? `<span class="px-1 py-0.5 border font-mono text-[8px] uppercase ${pStyle}">${esc(it.posture)}</span>` : ''}
            </div>
            <h3 class="text-xs font-semibold text-[#E8E8EC] mt-0.5">${esc(it.name)}</h3>
          </div>
          <span class="px-1.5 py-0.5 border text-[8px] font-mono uppercase whitespace-nowrap ${dc.border} ${dc.bg} ${dc.text}">${esc(it.domain)}</span>
        </div>
        ${it.briefDescription ? `<p class="text-[10.5px] text-[#E8E8EC]/90 leading-snug">${esc(it.briefDescription)}</p>` : ''}
        <p class="text-[9.5px] text-[#8E8E98] leading-snug">${esc(it.project)}</p>
        <div class="text-[9.5px] font-mono text-[#8E8E98] space-y-0.5">
          <div><span class="text-[#5E5E68]">Stage:</span> <span class="text-[#43d98a]">${esc(it.stage)}</span></div>
          <div><span class="text-[#5E5E68]">Timeline:</span> <span>${esc(it.timeline)}</span></div>
        </div>
      </div>
      <div class="pt-2 border-t border-[#1E1E24] space-y-1.5">
        <div class="flex flex-wrap items-center gap-1">
          ${scPills}
          <span class="ml-auto text-[8.5px] font-mono text-[#5E5E68]">${esc(it.evidenceGrade)}</span>
        </div>
        <div class="flex items-center justify-between gap-2 text-[9.5px] font-mono">
          <span class="text-[#5E5E68] truncate">${esc(it.ppRef)}</span>
          <div class="flex items-center gap-2 shrink-0">
            ${src && src !== portal ? `<a href="${esc(src)}" target="_blank" rel="noopener noreferrer" class="text-[#8E8E98] hover:text-[#E8E8EC] underline text-[9px]">Source</a>` : ''}
            ${portal ? `<a href="${esc(portal)}" target="_blank" rel="noopener noreferrer" class="px-2 py-0.5 border border-[#00d4ff]/60 bg-[#071A21] text-[#00d4ff] hover:text-[#FFFFFF] text-[9px]">Official Portal ↗</a>` : ''}
          </div>
        </div>
      </div>
    </article>
  `;
}

// Helper exported for Country Profile cards/drawers to display matching INN-* items directly
export function renderCountryInnovations(cpId) {
  const key = String(cpId || '').trim().toUpperCase();
  if (!key || !innState.loaded || !innState.items.length) return '';
  const matches = innState.items.filter(it => String(it.cpId || '').toUpperCase() === key);
  if (!matches.length) return '';
  return `
    <div class="mt-2 pt-2 border-t border-[#1E1E24] space-y-2">
      <div class="text-[9.5px] font-mono uppercase tracking-wider text-[#00d4ff]">Innovation Portfolio (${matches.length})</div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
        ${matches.map(renderCardHtml).join('')}
      </div>
    </div>
  `;
}

export function renderInnovationPanel(hostId = 'innovation-portfolio-panel') {
  const host = document.getElementById(hostId);
  if (!host) return;
  if (!innState.loaded) {
    host.innerHTML = `<div class="bg-[#0D0D10] border border-[#1E1E24] p-3 text-[10px] font-mono text-[#8E8E98]">Loading Innovation Portfolio (INN-01–INN-22 · ARC-057)…</div>`;
    ensureLoaded(hostId);
    return;
  }
  if (innState.error) {
    host.innerHTML = `<div class="bg-[#0D0D10] border border-[#9E7A38]/50 p-3 text-[10px] font-mono text-[#E6C987]">Innovation Portfolio unavailable (${esc(innState.error)}).</div>`;
    return;
  }

  const all = innState.items;
  const filtered = all.filter(it => {
    if (innState.domainFilter !== 'ALL' && it.domain !== innState.domainFilter) return false;
    if (innState.postureFilter !== 'ALL') {
      const tags = Array.isArray(it.postureTags) ? it.postureTags : [];
      if (!tags.includes(innState.postureFilter)) return false;
    }
    return true;
  });

  const postures = ['ALL', 'OFFENSIVE', 'DEFENSIVE', 'DUAL-USE'];
  const domains = ['ALL', ...innState.domains];

  host.innerHTML = `
    <section class="bg-[#0D0D10] border border-[#1E1E24] overflow-hidden">
      <div class="px-3 py-2 flex flex-wrap items-center justify-between gap-2 bg-[#08080A] border-b ${innState.collapsed ? 'border-transparent' : 'border-[#1E1E24]'}">
        <button type="button" id="inn-collapse-btn" class="text-[11px] font-semibold uppercase tracking-wider text-[#00d4ff] hover:text-[#E8E8EC] flex items-center gap-1.5">
          <span>${innState.collapsed ? '▸' : '▾'}</span>
          <span>INNOVATION PORTFOLIO (INN-01–INN-${String(all.length).padStart(2, '0')} · ARC-057)</span>
        </button>
        <div class="flex flex-wrap items-center gap-1 text-[9px] font-mono">
          <span class="text-[#5E5E68] mr-1">POSTURE:</span>
          ${postures.map(ps => `
            <button type="button" data-inn-posture="${esc(ps)}" class="px-2 py-0.5 border uppercase transition ${innState.postureFilter === ps ? 'border-[#c084fc] bg-[#1B1024] text-[#d8b4fe]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}">${esc(ps)}</button>
          `).join('')}
        </div>
      </div>
      ${innState.collapsed ? '' : `
        <div class="p-3 space-y-2.5">
          <div class="flex flex-wrap items-center gap-1 text-[9px] font-mono">
            <span class="text-[#5E5E68] mr-1">DOMAIN:</span>
            ${domains.map(dm => {
              const cnt = dm === 'ALL' ? all.length : all.filter(x => x.domain === dm).length;
              return `<button type="button" data-inn-domain="${esc(dm)}" class="px-2 py-0.5 border uppercase transition ${innState.domainFilter === dm ? 'border-[#00d4ff] bg-[#071A21] text-[#00d4ff]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}">${esc(dm)} (${cnt})</button>`;
            }).join('')}
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
            ${filtered.length ? filtered.map(renderCardHtml).join('') : `<div class="col-span-full py-6 text-center text-[10px] font-mono text-[#8E8E98]">No INN-* projects match the selected posture/domain filters.</div>`}
          </div>
          <div class="text-[9px] font-mono text-[#5E5E68] flex flex-wrap items-center justify-between gap-2">
            <span>Public corporate &amp; IR portals only (zero personal contacts). Linked to CP-* Country Profiles &amp; SC-*/SC-M* supply risks.</span>
            <span>Showing ${filtered.length} of ${all.length}</span>
          </div>
        </div>
      `}
    </section>
  `;

  document.getElementById('inn-collapse-btn')?.addEventListener('click', () => {
    innState.collapsed = !innState.collapsed;
    renderInnovationPanel(hostId);
  });
  host.querySelectorAll('[data-inn-domain]').forEach(btn => {
    btn.addEventListener('click', () => {
      innState.domainFilter = btn.dataset.innDomain || 'ALL';
      renderInnovationPanel(hostId);
    });
  });
  host.querySelectorAll('[data-inn-posture]').forEach(btn => {
    btn.addEventListener('click', () => {
      innState.postureFilter = btn.dataset.innPosture || 'ALL';
      renderInnovationPanel(hostId);
    });
  });
}
