// GTRAX — Interactive Sitemap & Quick-Jump Directory (v3.0-beta.8 / ARC-089)
// Provides footer Sitemap modal, Cmd/Ctrl+K shortcut, live filter, and direct navigation
// across all 21 web UI tabs, Sheet crosswalk, 5 dossiers, GeoMap layers, and researcher tools.
import { state } from './utils.js?v=3.0b11';

let _bound = false;
let _open = false;

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function getCounts() {
  const d = state.data || {};
  return {
    players: (d.powerPlayers || []).length || 242,
    congress: d.congressRegistryMeta?.totalSitting || 537,
    monitor: (d.monitorFeed || []).length || 248,
    catalysts: (d.catalysts || []).length || 58,
    budgets: (d.defenseBudgets || []).length || 48,
    countries: (d.countryProfiles || []).length || 55,
    islands: (d.geoTaxonomy?.strategicIslandsAndOutliers || []).length || 36,
    forensics: (d.briefingForensics || []).length || 7,
    innovation: (d.innovationPortfolio || []).length || 52,
    scenarios: (d.scenarios || []).length || 25,
    nuclear: (d.nuclearEntities || []).length || 0,
    ai: (d.aiEntities || []).length || 0,
  };
}

function buildItems() {
  const c = getCounts();
  return [
    {
      section: 'Core Tabs & Google Sheet Crosswalk',
      items: [
        { label: 'Overview', meta: 'Executive Brief + GeoMap + Key Deltas', action: { type: 'tab', tab: 'overview' } },
        { label: 'PDB', meta: 'Sheet: Executive Brief (PDB)', action: { type: 'tab', tab: 'pdb' } },
        { label: 'Markets', meta: `Sheet: Markets & Budgets · ${c.budgets} defense budgets`, action: { type: 'tab', tab: 'markets' } },
        { label: 'DTG Calendar', meta: `Sheet: Catalysts & Forecasts · ${c.catalysts} catalysts`, action: { type: 'tab', tab: 'catalysts' } },
        { label: 'Weekday Feed', meta: `Sheet: Weekday Monitor Feed · ${c.monitor} entries`, action: { type: 'tab', tab: 'monitor' } },
        { label: 'Forensics', meta: `Briefing Forensics · ${c.forensics} records`, action: { type: 'tab', tab: 'forensics' } },
        { label: 'Power Players', meta: `Sheet: Actors & Influence · ${c.players} entities + ${c.congress} Congress`, action: { type: 'tab', tab: 'players' } },
        { label: 'Threats & Cyber', meta: 'Sheet: Threats & Cyber · CISA / DoW advisories', action: { type: 'tab', tab: 'threats_cyber' } },
        { label: 'Unified Hub', meta: 'Sheet: Sources & OSINT Hub', action: { type: 'tab', tab: 'sources' } },
        { label: 'Nuclear', meta: `Sheet: Nuclear & Strategic Capital · ${c.nuclear} entities`, action: { type: 'tab', tab: 'nuclear' } },
        { label: 'AI / IC', meta: `Sheet: Tech, AI & Supply Chain · ${c.ai} entities`, action: { type: 'tab', tab: 'ai_ic' } },
        { label: 'Nexus', meta: 'Cross-domain linkages', action: { type: 'tab', tab: 'nexus' } },
        { label: 'Scenarios', meta: `Sheet: Strategic Scenario Modeling · ${c.scenarios} scenarios`, action: { type: 'tab', tab: 'scenarios' } },
        { label: 'Supply Chain', meta: 'Sheet: Tech, AI & Supply Chain', action: { type: 'tab', tab: 'supply' } },
        { label: 'Forecast Audit', meta: 'Sheet: Catalysts & Forecasts', action: { type: 'tab', tab: 'forecasts' } },
        { label: 'Countries', meta: `Sheet: Country & Regional Intelligence · ${c.countries} theaters + ${c.islands} islands`, action: { type: 'tab', tab: 'countries' } },
        { label: 'Cross-Cultural', meta: 'Regional narrative & posture framing', action: { type: 'tab', tab: 'cross_cultural' } },
        { label: 'Autonomous Systems', meta: `Innovation & autonomy · ${c.innovation} items`, action: { type: 'tab', tab: 'autonomous_systems' } },
        { label: 'Archive', meta: 'Sheet: Intelligence Archive & Change H', action: { type: 'tab', tab: 'archive' } },
        { label: 'Academia', meta: 'Research partners & university labs', action: { type: 'tab', tab: 'academia' } },
        { label: 'Lobbying', meta: 'Defense lobbying & disclosures', action: { type: 'tab', tab: 'lobbying' } },
      ],
    },
    {
      section: 'Dedicated Dossiers (5)',
      items: [
        { label: 'SC-03 · U.S.–Iran', meta: 'us-iran.json · 39 pins · THEATER view · Fiscal Layer', action: { type: 'dossier', scId: 'SC-03' } },
        { label: 'SC-13 · Israel–Iran', meta: 'israel-iran.json · 7 pins · 1 strike zone', action: { type: 'dossier', scId: 'SC-13' } },
        { label: 'IRAN-NUC · Iran Nuclear', meta: 'iran-nuclear.json · 10 sites · IAEA & BDA', action: { type: 'dossier', scId: 'IRAN-NUC' } },
        { label: 'SC-24/25 · Border Posture', meta: 'border-posture.json · 18 USBP sectors', action: { type: 'dossier', scId: 'SC-24' } },
        { label: 'SC-23 · U.S.–Cuba', meta: 'sc-23.json · 20 nodes · BDA inset', action: { type: 'dossier', scId: 'SC-23' } },
      ],
    },
    {
      section: 'GeoMap Layers & Datasets',
      items: [
        { label: 'COMBAT & ZONES', meta: 'combat_events_2026_2027.json · 28 events, 11 zones', action: { type: 'map', hint: 'combat' } },
        { label: 'NUCLEAR SITES', meta: 'iran_nuclear_sites.json · 10 unclassified sites', action: { type: 'map', hint: 'nuclear' } },
        { label: 'CI LAYER', meta: 'ci_indicators.json · 25 indicators (Adversary / Ally split)', action: { type: 'map', hint: 'ci' } },
        { label: 'BORDER POSTURE', meta: 'border_posture.json · 18 sectors, 8 linked bases', action: { type: 'map', hint: 'border' } },
        { label: 'Live adsb.lol + Open Waters AIS', meta: 'Real-time best-effort feeds (EMCON caveat applies)', action: { type: 'map', hint: 'ais' } },
        { label: `Strategic Islands (${c.islands})`, meta: 'IS-01 to IS-36 · geoTaxonomy in snapshot.json', action: { type: 'tab', tab: 'countries' } },
        { label: 'U.S. Bases (81)', meta: 'us_bases.json · CONUS & OCONUS installations', action: { type: 'map', hint: 'bases' } },
      ],
    },
    {
      section: 'Sub-Panels & Researcher Tools',
      items: [
        { label: `${c.congress}-Member Congress Registry`, meta: 'congress_members.json · Direct jump inside Power Players', action: { type: 'congress' } },
        { label: '72-Hour Pre-Kinetic Indicator Engine & Backtest', meta: 'risk_matrix.js · 25 scenarios + 2-case calibration', action: { type: 'tab', tab: 'scenarios' } },
        { label: 'Fiscal / Cost / Contracts Layer', meta: '$0 FY26/27 appn · $87.6B supp · CBO $38B · F-47', action: { type: 'dossier', scId: 'SC-03' } },
        { label: 'Briefing Forensics', meta: `briefing_forensics.js · ${c.forensics} forensic checks`, action: { type: 'tab', tab: 'forensics' } },
        { label: 'Executive Brief / "What Moved"', meta: 'Top-of-page strip on Overview', action: { type: 'scroll', id: 'executive-brief-strip', tab: 'overview' } },
        { label: 'Iran Econ 3-Band Sensitivity', meta: 'iran_econ_stats.json · Scenarios tab panel', action: { type: 'tab', tab: 'scenarios' } },
        { label: 'Print / Export Brief', meta: 'Triggers browser print CSS (#btn-print-brief)', action: { type: 'print' } },
        { label: 'Secondary Clock TZ', meta: 'Focuses #header-tz-select (UTC / PT + Theater TZ)', action: { type: 'tz' } },
      ],
    },
    {
      section: 'Data Feed & Architecture Reference',
      items: [
        { label: 'data/snapshot.json', meta: 'Static read-only lagged snapshot (primary workspace data)', action: { type: 'none' } },
        { label: 'data/api_manifest.json', meta: 'Documented API endpoint manifest (static reference)', action: { type: 'none' } },
        { label: 'https://api.adsb.lol/v2/', meta: 'Live public ADS-B feed (best-effort; EMCON applies)', action: { type: 'none' } },
        { label: 'https://ais.openwaters.io/v1/vessels', meta: 'Live public Open Waters AIS feed (replaces shut-down aisstream.io)', action: { type: 'none' } },
        { label: 'data/dossiers/index.json', meta: 'Dynamic manifest for 5 dedicated scenario dossiers', action: { type: 'none' } },
      ],
    },
  ];
}

function executeAction(action) {
  closeSitemap();
  if (!action || action.type === 'none') return;
  if (action.type === 'tab') {
    if (window.__gtraxSwitchTab) window.__gtraxSwitchTab(action.tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else if (action.type === 'dossier') {
    if (window.__gtraxOpenDossier) window.__gtraxOpenDossier(action.scId);
  } else if (action.type === 'congress') {
    if (window.__gtraxSwitchTab) window.__gtraxSwitchTab('players');
    setTimeout(() => {
      const el = document.getElementById('congress-registry-panel');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
  } else if (action.type === 'scroll') {
    if (action.tab && window.__gtraxSwitchTab) window.__gtraxSwitchTab(action.tab);
    setTimeout(() => {
      const el = document.getElementById(action.id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  } else if (action.type === 'map') {
    if (window.__gtraxSwitchTab) window.__gtraxSwitchTab('overview');
    setTimeout(() => {
      const mapEl = document.getElementById('tactical-map') || document.getElementById('geo-map-container') || document.getElementById('tab-overview');
      if (mapEl) mapEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const btnMap = {
        ci: '#tm-ci-bar button, [data-layer="ci"], #tm-ci-count',
        border: '#tm-border-posture-bar button, [data-layer="border"]',
        bases: '#tm-us-bases-bar button, #tm-usbases-count',
        ais: '#tm-ais-hud-retry, #tm-ais-count',
      };
      if (btnMap[action.hint]) {
        const target = document.querySelector(btnMap[action.hint]);
        if (target && target.tagName === 'BUTTON') target.click();
      }
    }, 140);
  } else if (action.type === 'print') {
    const pb = document.getElementById('btn-print-brief');
    if (pb) pb.click();
    else window.print();
  } else if (action.type === 'tz') {
    const tz = document.getElementById('header-tz-select');
    if (tz) {
      tz.scrollIntoView({ behavior: 'smooth', block: 'center' });
      tz.focus();
    }
  }
}

function renderSitemapList(query = '') {
  const container = document.getElementById('gt-sitemap-body');
  if (!container) return;
  const q = query.trim().toLowerCase();
  const sections = buildItems();
  let totalMatches = 0;

  const html = sections.map(sec => {
    const filtered = !q
      ? sec.items
      : sec.items.filter(it => (it.label + ' ' + it.meta + ' ' + sec.section).toLowerCase().includes(q));
    if (!filtered.length) return '';
    totalMatches += filtered.length;
    return `
      <section class="gt-sm-section">
        <h3 class="gt-sm-heading">${esc(sec.section)}</h3>
        <div class="gt-sm-grid">
          ${filtered.map(it => {
            const payload = esc(JSON.stringify(it.action));
            const clickable = it.action.type !== 'none';
            return clickable
              ? `<button type="button" class="gt-sm-item" data-sm-action="${payload}"><span class="gt-sm-title">${esc(it.label)}</span><span class="gt-sm-meta">${esc(it.meta)}</span></button>`
              : `<div class="gt-sm-item gt-sm-static"><span class="gt-sm-title">${esc(it.label)}</span><span class="gt-sm-meta">${esc(it.meta)}</span></div>`;
          }).join('')}
        </div>
      </section>
    `;
  }).join('');

  container.innerHTML = totalMatches
    ? html
    : `<div class="font-mono text-[11px] text-[#8E8E98] py-6 text-center">No matching tabs, dossiers, layers, or tools for “${esc(query)}”.</div>`;

  container.querySelectorAll('[data-sm-action]').forEach(btn => {
    btn.addEventListener('click', () => {
      try {
        executeAction(JSON.parse(btn.dataset.smAction));
      } catch (_) {}
    });
  });
}

function ensureModal() {
  let root = document.getElementById('gt-sitemap-modal');
  if (root) return root;
  root = document.createElement('div');
  root.id = 'gt-sitemap-modal';
  root.className = 'hidden fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-5';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', 'GTRAX Sitemap and Quick-Jump');
  root.innerHTML = `
    <div id="gt-sitemap-backdrop" class="fixed inset-0 bg-black/80 backdrop-blur-[2px]"></div>
    <div class="relative z-10 w-full max-w-[1080px] max-h-[88vh] flex flex-col border border-[#2A2F3A] bg-[#0B0D12] text-[#E8EBF0] shadow-2xl">
      <div class="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#1E222B] bg-[#080A0E]">
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <h2 class="text-[13px] font-semibold tracking-[0.04em] uppercase text-[#E8EBF0]">GTRAX Sitemap &amp; Quick-Jump</h2>
            <span class="font-mono text-[10px] text-[#6E7685] hidden sm:inline">v3.0 · Cmd/Ctrl+K</span>
          </div>
          <p class="font-mono text-[10px] text-[#8E8E98] mt-0.5">21 tabs · 5 dossiers · 7 map layers · Sheet crosswalk · Live vs. static architecture</p>
        </div>
        <button type="button" id="gt-sitemap-close" aria-label="Close sitemap" class="min-w-[36px] min-h-[36px] px-2 border border-[#2A2F3A] bg-[#0E1014] text-[#C7C7CF] hover:text-white hover:border-[#5D7F9E] text-[16px] leading-none">×</button>
      </div>
      <div class="px-4 py-2 border-b border-[#1E222B] bg-[#090B0E]">
        <input id="gt-sitemap-search" type="search" placeholder="Filter tabs, dossiers, Congress, islands, map layers, Sheet names…" class="w-full px-3 py-2 bg-[#0E1014] border border-[#2A2F3A] text-[12px] text-[#E8EBF0] placeholder-[#6E7685] focus:outline-none focus:border-[#5D7F9E]" />
      </div>
      <div id="gt-sitemap-body" class="flex-1 overflow-y-auto thin-scroll p-4 space-y-4"></div>
    </div>
  `;
  document.body.appendChild(root);

  document.getElementById('gt-sitemap-backdrop')?.addEventListener('click', closeSitemap);
  document.getElementById('gt-sitemap-close')?.addEventListener('click', closeSitemap);
  document.getElementById('gt-sitemap-search')?.addEventListener('input', e => renderSitemapList(e.target.value));
  return root;
}

export function openSitemap() {
  const modal = ensureModal();
  _open = true;
  modal.classList.remove('hidden');
  renderSitemapList('');
  const inp = document.getElementById('gt-sitemap-search');
  if (inp) {
    inp.value = '';
    setTimeout(() => inp.focus(), 40);
  }
}

export function closeSitemap() {
  const modal = document.getElementById('gt-sitemap-modal');
  _open = false;
  if (modal) modal.classList.add('hidden');
}

export function initSitemap() {
  if (_bound) return;
  _bound = true;
  document.getElementById('btn-footer-sitemap')?.addEventListener('click', openSitemap);
  document.querySelectorAll('[data-open-dossier]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.openDossier;
      if (id && window.__gtraxOpenDossier) window.__gtraxOpenDossier(id);
    });
  });
  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (_open) closeSitemap();
      else openSitemap();
    } else if (e.key === 'Escape' && _open) {
      closeSitemap();
    }
  });
}

window.__gtraxOpenSitemap = openSitemap;
