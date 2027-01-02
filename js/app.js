import { initSitemap } from './sitemap.js?v=3.0b10';
import { renderAutonomousSystems } from './autonomous_systems.js?v=3.0b10';
import { renderCrossCultural } from './cross_cultural.js?v=3.0b10';
import { initBriefLab } from './brief_lab.js?v=3.0b10';
import { renderBriefingForensics } from './briefing_forensics.js?v=3.0b10';
// GTRAX — Application Entry Point, Data Loader & Tab Orchestration
import {
  STORAGE_KEYS, lsGet, lsSet, state,
  deepClone, deduplicateAndNormalize, parseDtgUtc, formatCountdown,
  showToast
} from './utils.js?v=3.0b10';
import { syncLiveSheet, updateSyncIndicator, registerSyncCallback } from './sync.js?v=3.0b10';
import { onProxyConfigSaved } from './airspace_monitor.js?v=3.0b10';
import { refreshEquityDrawerIfOpen } from './equity.js?v=3.0b10';
import { applyLensToGeoMap } from './geomap.js?v=3.0b10';
import { initAnalytics, trackEvent, getLocalStatsSummary, resetLocalStats, saveGoatCounterEndpoint } from './analytics.js?v=3.0b10';
import { renderCatalysts } from './calendar.js?v=3.0b10';
import { renderScenarios, renderSupplyChain, renderForecasts, renderBudgets, renderCountries, renderArchive, renderAcademia, renderLobbying, renderCyber, renderNexus, renderPdb } from './v2views.js?v=3.0b10';
import {
  closeDrawer, renderOverview, renderMarkets, renderMonitorFeed,
  renderPlayers, renderThreats, renderSources, renderNuclear, renderAiIc
} from './renderers.js?v=3.0b10';

function setNavDirectoryOpen(open) {
  const dir = document.getElementById('gtrax-nav-directory');
  const btn = document.getElementById('btn-nav-directory');
  if (!dir || !btn) return;
  dir.classList.toggle('hidden', !open);
  btn.setAttribute('aria-expanded', open ? 'true' : 'false');
}

function updateActiveTabPill(tabId) {
  const pill = document.getElementById('active-tab-pill');
  if (!pill) return;
  const activeBtn = document.querySelector(`.tab-btn[data-tab="${tabId}"]`);
  pill.textContent = activeBtn ? activeBtn.textContent.trim() : tabId.replace(/_/g, ' ');
}

function switchTab(tabId, subTab) {
  // Backwards-compatible redirects for consolidated Threats & Cyber tab
  if (tabId === 'threats') {
    tabId = 'threats_cyber';
    state.threatsSub = subTab || state.threatsSub || 'vectors';
  } else if (tabId === 'cyber') {
    tabId = 'threats_cyber';
    state.threatsSub = subTab || 'ecosystem';
  } else if (tabId === 'threats_cyber' && subTab) {
    state.threatsSub = subTab;
  } else if (tabId === 'budgets') {
    tabId = 'countries';
    state.v2CpSubTab = 'budgets';
  } else if (tabId === 'countries' && subTab) {
    state.v2CpSubTab = subTab === 'budgets' ? 'budgets' : 'profiles';
  }
  state.activeTab = tabId;
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabId);
  });
  updateActiveTabPill(tabId);
  setNavDirectoryOpen(false);
  const mobSel = document.getElementById('mobile-nav-select');
  if (mobSel && mobSel.value !== tabId) mobSel.value = tabId;
  document.querySelectorAll('.tab-panel').forEach(panel => {
    panel.classList.toggle('hidden', panel.id !== `tab-${tabId}`);
  });
  trackEvent('tab', tabId);
  renderActiveTab();
  window.scrollTo({ top: 0, behavior: (window.innerWidth <= 768 ? 'auto' : 'smooth') });
}

function renderActiveTab() {
  if (!state.data) return;
  switch (state.activeTab) {
    case 'overview': renderOverview(); break;
    case 'markets': renderMarkets(); break;
    case 'catalysts': renderCatalysts(); break;
    case 'monitor': renderMonitorFeed(); break;
    case 'forensics': renderBriefingForensics(); break;
    case 'players': renderPlayers(); break;
    case 'threats_cyber': renderThreats(); break;
    case 'sources': renderSources(); break;
    case 'nuclear': renderNuclear(); break;
    case 'ai_ic': renderAiIc(); break;
    case 'scenarios': renderScenarios(); break;
    case 'supply': renderSupplyChain(); break;
    case 'forecasts': renderForecasts(); break;
    case 'budgets': renderCountries('budgets'); break;
    case 'countries': renderCountries(); break;
    case 'cross_cultural': renderCrossCultural(); break;
    case 'autonomous_systems': renderAutonomousSystems(); break;
    case 'archive': renderArchive(); break;
    case 'academia': renderAcademia(); break;
    case 'lobbying': renderLobbying(); break;
    case 'nexus': renderNexus(); break;
    case 'pdb': renderPdb(); break;
  }
}

window.__gtraxSwitchTab = switchTab;
document.getElementById('mobile-nav-select')?.addEventListener('change', e => switchTab(e.target.value));
registerSyncCallback(renderActiveTab);


const LENS_PRIORITY_TABS = {
  all: [],
  policymaker: ['pdb', 'forensics', 'lobbying', 'academia', 'cross_cultural', 'nuclear', 'countries', 'scenarios'],
  capital: ['markets', 'players', 'autonomous_systems', 'supply', 'nexus', 'overview'],
  military: ['overview', 'pdb', 'monitor', 'forensics', 'threats_cyber', 'autonomous_systems', 'cross_cultural', 'nuclear'],
};

function applyLensUI() {
  const active = state.lens || 'all';
  if (document.body) document.body.dataset ? (document.body.dataset.lens = active) : null;
  document.querySelectorAll('.lens-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.lens === active);
  });
  const badge = document.getElementById('lens-active-badge');
  if (badge) {
    badge.textContent = `LENS: ${active.toUpperCase()}`;
    badge.className = 'hidden sm:inline-flex items-center px-1.5 py-0.5 border text-[9px] font-mono uppercase tracking-wider ' + (
      active === 'policymaker' ? 'border-[#5D7F9E] bg-[#1B1D29] text-[#A9B4DF]' :
      active === 'capital' ? 'border-[#2F7D57] bg-[#102019] text-[#54A47D]' :
      active === 'military' ? 'border-[#9E7A38] bg-[#221B10] text-[#C2994A]' :
      'border-[#2A2A32] bg-[#0D0D10] text-[#8E8E98]'
    );
  }
  const prio = LENS_PRIORITY_TABS[active] || [];
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.toggle('lens-priority', prio.includes(btn.dataset.tab));
  });
}

function setPerspectiveLens(lens) {
  state.lens = ['all', 'policymaker', 'capital', 'military'].includes(lens) ? lens : 'all';
  trackEvent('lens', state.lens);
  refreshEquityDrawerIfOpen();
  lsSet(STORAGE_KEYS.lens, state.lens);
  applyLensToGeoMap(state.lens);
  applyLensUI();
  renderActiveTab();
  const labels = { all: 'Unified 3-Pillar View', policymaker: 'Policymaker Lens', capital: 'Capital & Markets Lens', military: 'Military & Geostrategic Lens' };
  showToast(`Switched to ${labels[state.lens] || 'Unified View'}.`, 'info');
}
window.__gtraxSetLens = setPerspectiveLens;

const GTRAX_SEC_TZ_KEY = 'gtrax_secondary_tz';

function getSecondaryTzValue() {
  try { return localStorage.getItem(GTRAX_SEC_TZ_KEY) || ''; } catch (_) { return ''; }
}

function initSecondaryTzSelector() {
  const sel = document.getElementById('header-tz-select');
  if (!sel || sel.dataset.tzBound) return;
  sel.dataset.tzBound = '1';
  const saved = getSecondaryTzValue();
  if (saved) sel.value = saved;
  sel.addEventListener('change', () => {
    try {
      if (sel.value) localStorage.setItem(GTRAX_SEC_TZ_KEY, sel.value);
      else localStorage.removeItem(GTRAX_SEC_TZ_KEY);
    } catch (_) {}
    updateClocksAndCountdowns();
  });
}

function updateClocksAndCountdowns() {
  initSecondaryTzSelector();
  const now = new Date();
  const utc = now.toISOString().slice(11, 19) + 'Z';
  const pt = now.toLocaleTimeString('en-US', {
    timeZone: 'America/Los_Angeles', hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit'
  });
  let clockStr = `UTC ${utc} · PT ${pt}`;
  const secVal = getSecondaryTzValue();
  if (secVal && secVal.includes('|')) {
    const [tzZone, tzLbl] = secVal.split('|');
    try {
      const secTime = now.toLocaleTimeString('en-US', {
        timeZone: tzZone, hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit'
      });
      clockStr += ` · ${tzLbl} ${secTime}`;
    } catch (_) {}
  }
  const clk = document.getElementById('header-clock');
  if (clk) clk.textContent = clockStr;

  document.querySelectorAll('.dtg-countdown').forEach(el => {
    const cd = formatCountdown(parseDtgUtc(el.dataset.dtg));
    el.textContent = cd.label;
    el.className = `shrink-0 font-mono text-[11px] tabular-nums dtg-countdown ${cd.tone}`;
  });
}

function setupAutoRefresh(sec) {
  if (state.autoRefreshTimer) {
    clearInterval(state.autoRefreshTimer);
    state.autoRefreshTimer = null;
  }
  state.autoRefreshSec = Number(sec) || 0;
  lsSet(STORAGE_KEYS.autoRefresh, String(state.autoRefreshSec));
  if (state.autoRefreshSec > 0) {
    state.autoRefreshTimer = setInterval(() => {
      if (!document.hidden) syncLiveSheet(true);
    }, state.autoRefreshSec * 1000);
  }
}

function openSyncModal() {
  const m = document.getElementById('sync-modal');
  const sidInput = document.getElementById('sheet-id-input');
  const urlInput = document.getElementById('apps-script-url');
  const keyInput = document.getElementById('apps-script-key');
  const sel = document.getElementById('auto-refresh-select');
  if (sidInput) sidInput.value = lsGet(STORAGE_KEYS.sheetId, '');
  if (urlInput) urlInput.value = lsGet(STORAGE_KEYS.gasUrl, '');
  if (keyInput) keyInput.value = lsGet(STORAGE_KEYS.gasKey, '');
  if (sel) sel.value = String(state.autoRefreshSec || 0);
  if (m) m.classList.remove('hidden');
}

function closeSyncModal() {
  const m = document.getElementById('sync-modal');
  if (m) m.classList.add('hidden');
}

async function init() {
  // 3-Pillar Perspective Lens Switcher (restore persisted gtrax_lens)
  state.lens = lsGet(STORAGE_KEYS.lens, state.lens || 'all') || 'all';
  applyLensToGeoMap(state.lens);
  applyLensUI();
  document.querySelectorAll('.lens-btn').forEach(btn => {
    btn.addEventListener('click', () => setPerspectiveLens(btn.dataset.lens));
  });

  // Collapsible GTRAX Logo Navigation Directory
  document.getElementById('btn-nav-directory')?.addEventListener('click', e => {
    e.stopPropagation();
    const dir = document.getElementById('gtrax-nav-directory');
    setNavDirectoryOpen(dir ? dir.classList.contains('hidden') : false);
  });
  document.getElementById('btn-nav-directory-close')?.addEventListener('click', () => setNavDirectoryOpen(false));
  document.addEventListener('click', e => {
    const dir = document.getElementById('gtrax-nav-directory');
    const btn = document.getElementById('btn-nav-directory');
    if (!dir || dir.classList.contains('hidden')) return;
    if (!dir.contains(e.target) && !btn?.contains(e.target)) setNavDirectoryOpen(false);
  });

  // Tab navigation
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  updateActiveTabPill(state.activeTab || 'overview');

  // Sync button & settings modal
  document.getElementById('btn-sync')?.addEventListener('click', () => syncLiveSheet(false));
  document.getElementById('btn-sync-settings')?.addEventListener('click', openSyncModal);
  document.getElementById('modal-close')?.addEventListener('click', closeSyncModal);
  document.getElementById('sync-modal')?.addEventListener('click', e => {
    if (e.target.id === 'sync-modal') closeSyncModal();
  });

  // Drawer close handlers
  document.getElementById('drawer-close')?.addEventListener('click', closeDrawer);
  document.getElementById('drawer-backdrop')?.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeDrawer(); closeSyncModal(); setNavDirectoryOpen(false); }
  });

  // Save sync settings strictly in browser localStorage
  document.getElementById('btn-save-sync')?.addEventListener('click', () => {
    const sid = (document.getElementById('sheet-id-input')?.value || '').trim();
    const url = (document.getElementById('apps-script-url')?.value || '').trim();
    const key = (document.getElementById('apps-script-key')?.value || '').trim();
    const sec = document.getElementById('auto-refresh-select')?.value || '0';
    lsSet(STORAGE_KEYS.sheetId, sid);
    lsSet(STORAGE_KEYS.gasUrl, url);
    lsSet(STORAGE_KEYS.gasKey, key);
    setupAutoRefresh(sec);
    closeSyncModal();
    try { onProxyConfigSaved(); } catch (_) {}
    showToast('Private sync settings saved locally in browser storage.', 'success');
  });

  document.getElementById('btn-reset-snapshot')?.addEventListener('click', async () => {
    try {
      const resp = await fetch('./data/snapshot.json?v=3.0b10', { cache: 'no-store' });
      const snap = await resp.json();
      state.data = deduplicateAndNormalize(deepClone(snap));
      state.syncMode = 'snapshot';
      state.lastSyncTs = snap.meta?.snapshotTimestamp || null;
      state.lastSyncNote = 'Verified 13-tab snapshot loaded';
      updateSyncIndicator();
      closeSyncModal();
      renderActiveTab();
      showToast('Restored bundled 13-tab snapshot.json.', 'info');
    } catch (err) {
      showToast('Could not reload ./data/snapshot.json: ' + err.message, 'error');
    }
  });

  // Start UTC/PT clock immediately before network fetch so header never stalls at --:--:--
  try {
    updateClocksAndCountdowns();
  try { initBriefLab();
  initSitemap(); } catch (e) { console.warn("brief_lab init:", e); }
    setInterval(updateClocksAndCountdowns, 1000);
  } catch (clkErr) {
    console.error('Clock init warning:', clkErr);
  }

  // Load initial snapshot via HTTP fetch (works on GitHub Pages & localhost)
  try {
    const resp = await fetch('./data/snapshot.json?v=3.0b10', { cache: 'no-store' });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const snap = await resp.json();
    state.data = deduplicateAndNormalize(deepClone(snap));
    state.syncMode = 'snapshot';
    state.lastSyncTs = snap.meta?.snapshotTimestamp || null;
    state.lastSyncNote = 'Verified 13-tab snapshot loaded';
  } catch (err) {
    console.error('Failed to load ./data/snapshot.json:', err);
    showToast('Failed to fetch ./data/snapshot.json. Serve over HTTP (e.g. python3 -m http.server) instead of file://.', 'error');
    const ov = document.getElementById('tab-overview') || document.querySelector('main');
    if (ov) {
      ov.classList.remove('hidden');
      ov.innerHTML = `<div class="bg-[#1A0D10] border border-[#9E3A41] rounded p-6 text-sm text-[#F4D5D7] space-y-2 m-4">
        <div class="font-semibold">Unable to load <code>./data/snapshot.json</code></div>
        <p class="text-xs text-[#C7C7CF]">${err?.message || 'Fetch error'}. ES modules and <code>fetch()</code> require HTTP. Serve locally or refresh GitHub Pages with hard reload.</p>
      </div>`;
    }
    return;
  }

  try { updateSyncIndicator(); } catch (e) { console.error('updateSyncIndicator error:', e); }
  const savedRefresh = Number(lsGet(STORAGE_KEYS.autoRefresh, 0)) || 0;
  if (savedRefresh > 0) {
    try { setupAutoRefresh(savedRefresh); } catch (e) { console.error('setupAutoRefresh error:', e); }
  }
  try {
    applyHashRoute();
  } catch (e) {
    console.error('applyHashRoute error:', e);
  }
  try {
    renderActiveTab();
  } catch (err) {
    console.error('renderActiveTab error:', err);
    const mainEl = document.getElementById(`tab-${state.activeTab}`) || document.getElementById('tab-overview') || document.querySelector('main');
    if (mainEl) {
      mainEl.classList.remove('hidden');
      mainEl.innerHTML = `<div class="bg-[#1A0D10] border border-[#9E3A41] rounded p-6 text-sm text-[#F4D5D7] space-y-2 m-4">
        <div class="font-semibold">GTRAX Render Error (Recovered)</div>
        <p class="text-xs text-[#C7C7CF] font-mono">${String(err?.message || err)}</p>
        <p class="text-xs text-[#8E8E98]">Check browser console for details or clear cache and reload <code>?v=3.0b10</code>.</p>
      </div>`;
    }
  }
}

function applyHashRoute() {
  const raw = (window.location.hash || '').replace(/^#/, '').trim();
  if (!raw) return;
  const cleaned = raw.replace(/^tab-/, '');
  const parts = cleaned.split('/');
  const route = parts[0];
  const sub = parts[1] || '';
  if (route === 'cyber') { switchTab('threats_cyber', sub || 'ecosystem'); return; }
  if (route === 'threats') { switchTab('threats_cyber', sub || 'vectors'); return; }
  if (route === 'threats_cyber') { switchTab('threats_cyber', sub || undefined); return; }
  if (route === 'budgets') { switchTab('countries', 'budgets'); return; }
  if (route === 'countries') { switchTab('countries', sub || undefined); return; }
  if (document.getElementById(`tab-${route}`)) { switchTab(route, sub || undefined); }
}
window.addEventListener('hashchange', applyHashRoute);
window.__gtraxApplyHashRoute = applyHashRoute;

window.addEventListener('DOMContentLoaded', init);

// GTRAX v2.19 — Persist optional AISStream WebSocket API key strictly in localStorage
(function wireAisKeyStorage() {
  const KEY = 'gtrax_aisstream_key';
  const load = () => {
    const inp = document.getElementById('aisstream-key-input');
    if (inp) inp.value = localStorage.getItem(KEY) || '';
  };
  document.getElementById('btn-sync-settings')?.addEventListener('click', load);
  document.getElementById('btn-save-sync')?.addEventListener('click', () => {
    const inp = document.getElementById('aisstream-key-input');
    if (!inp) return;
    const val = inp.value.trim();
    if (val) localStorage.setItem(KEY, val);
    else localStorage.removeItem(KEY);
  });
})();

// GTRAX v2.19 — Initialize cookieless analytics & bind Cfg diagnostics
(function wireAnalyticsCfg() {
  const renderStats = () => {
    const out = document.getElementById('gc-local-stats-readout');
    const inp = document.getElementById('gc-endpoint-input');
    const sum = getLocalStatsSummary();
    if (inp) inp.value = localStorage.getItem('gtrax_gc_url') || '';
    if (!out) return;
    const status = sum.dnt
      ? 'DNT/GPC ACTIVE (remote disabled)'
      : sum.endpoint ? `REMOTE: ${sum.endpoint}` : 'LOCAL ONLY (no GoatCounter URL set)';
    const rows = sum.entries.slice(0, 12).map(([k, v]) => `${k}: ${v}`).join(' • ');
    out.textContent = `${status} | Total: ${sum.total}${rows ? ' — ' + rows : ''}`;
  };
  document.getElementById('btn-sync-settings')?.addEventListener('click', renderStats);
  document.getElementById('btn-save-sync')?.addEventListener('click', () => {
    const inp = document.getElementById('gc-endpoint-input');
    if (inp) saveGoatCounterEndpoint(inp.value);
    renderStats();
  });
  document.getElementById('btn-reset-local-stats')?.addEventListener('click', () => {
    resetLocalStats();
    renderStats();
  });
  initAnalytics();
})();

// Executive Brief print/export handler (safe for deferred ES module execution)
function bindPrintBrief() {
  const pb = document.getElementById('btn-print-brief');
  if (pb && !pb.dataset.printBound) {
    pb.dataset.printBound = '1';
    pb.addEventListener('click', () => window.print());
  }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindPrintBrief);
else bindPrintBrief();
