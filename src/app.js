import { STORAGE_KEYS, TAB_IDS, getBaselineSnapshot, lsGet, lsSet, state } from './config.js';
import { deduplicateAndNormalize } from './normalize.js';
import { loadInitialSnapshot, setDataUpdatedHandler, syncLiveSheet, updateSyncIndicator } from './sync.js';
import { closeDrawer } from './ui.js';
import { copyText, deepClone, esc, formatCountdown, parseDtgUtc, showToast } from './utils.js';
import { renderOverview } from './tabs/overview.js';
import { renderMarkets } from './tabs/markets.js';
import { renderCatalysts } from './tabs/catalysts.js';
import { renderMonitorFeed } from './tabs/monitor.js';
import { renderPlayers } from './tabs/players.js';
import { renderThreats } from './tabs/threats.js';
import { renderSources } from './tabs/sources.js';
import { renderNuclear } from './tabs/nuclear.js';
import { renderAiIc } from './tabs/ai_ic.js';

function switchTab(tabId, { updateHash = true } = {}) {
  const validTab = TAB_IDS.includes(tabId) ? tabId : 'overview';
  state.activeTab = validTab;
  document.querySelectorAll('.tab-btn').forEach(btn => {
    const active = btn.dataset.tab === validTab;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  document.querySelectorAll('.tab-panel').forEach(panel => {
    panel.classList.toggle('hidden', panel.id !== `tab-${validTab}`);
  });
  if (updateHash && window.location.hash !== `#${validTab}`) {
    window.history.replaceState(null, '', `#${validTab}`);
  }
  renderActiveTab();
}

function renderActiveTab() {
  if (!state.data) return;
  switch (state.activeTab) {
    case 'overview': renderOverview(); break;
    case 'markets': renderMarkets(); break;
    case 'catalysts': renderCatalysts(); break;
    case 'monitor': renderMonitorFeed(); break;
    case 'players': renderPlayers(); break;
    case 'threats': renderThreats(); break;
    case 'sources': renderSources(); break;
    case 'nuclear': renderNuclear(); break;
    case 'ai_ic': renderAiIc(); break;
    default: renderOverview(); break;
  }
}

function updateClocksAndCountdowns() {
  const now = new Date();
  const utc = now.toISOString().slice(11, 19);
  const pt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles', hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit'
  }).format(now);
  const el = document.getElementById('header-clock');
  if (el) el.textContent = `UTC ${utc} • PT ${pt} • ${now.toISOString().slice(0, 10)}`;

  document.querySelectorAll('[data-dtg-countdown]').forEach(node => {
    const dt = parseDtgUtc(node.dataset.dtgCountdown);
    node.textContent = formatCountdown(dt);
  });
}

function setupAutoRefresh(sec) {
  if (state.autoRefreshTimer) {
    clearInterval(state.autoRefreshTimer);
    state.autoRefreshTimer = null;
  }
  if (sec > 0) {
    state.autoRefreshTimer = setInterval(() => syncLiveSheet(true), sec * 1000);
  }
}

function showLoadError(err) {
  const overview = document.getElementById('tab-overview');
  if (!overview) return;
  overview.innerHTML = `
    <div class="intel-card rounded-xl p-6 max-w-2xl mx-auto mt-6 border border-rose-500/40 space-y-3">
      <h2 class="text-base font-semibold text-rose-300">Unable to load intelligence snapshot</h2>
      <p class="text-xs text-slate-300">${esc(err?.message || String(err))}</p>
      <p class="text-xs text-slate-400">
        If you opened <code>index.html</code> directly via <code>file://</code>, serve the folder over HTTP
        (e.g. <code>python3 -m http.server 8080</code>) or open the standalone bundle
        <code>Global_Defense_Intelligence_Dashboard.html</code>.
      </p>
    </div>
  `;
}

function bindEvents() {
  // Cross-module tab navigation (e.g. from Overview quick links)
  document.addEventListener('gtrax:navigate', e => switchTab(e.detail));

  // Tab navigation buttons
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Hash navigation (supports browser back/forward and deep links)
  window.addEventListener('hashchange', () => {
    const hashTab = window.location.hash.replace(/^#/, '');
    if (hashTab && TAB_IDS.includes(hashTab) && hashTab !== state.activeTab) {
      switchTab(hashTab, { updateHash: false });
    }
  });

  // Global instant search
  const searchEl = document.getElementById('global-search');
  const clearBtn = document.getElementById('search-clear-btn');
  searchEl.addEventListener('input', e => {
    state.search = e.target.value.trim();
    clearBtn.classList.toggle('hidden', !state.search);
    renderActiveTab();
  });
  clearBtn.addEventListener('click', () => {
    state.search = '';
    searchEl.value = '';
    clearBtn.classList.add('hidden');
    renderActiveTab();
    searchEl.focus();
  });

  // Drawer close & global keyboard shortcuts (/ to search, Esc to close/clear)
  document.getElementById('drawer-close').addEventListener('click', closeDrawer);
  document.getElementById('drawer-backdrop').addEventListener('click', closeDrawer);
  document.addEventListener('keydown', e => {
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    const isEditing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable;

    if (e.key === '/' && !isEditing && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      searchEl.focus();
      searchEl.select();
      return;
    }

    if (e.key === 'Escape') {
      const syncModal = document.getElementById('sync-modal');
      const drawer = document.getElementById('detail-drawer');
      if (drawer && !drawer.classList.contains('hidden')) {
        closeDrawer();
      } else if (syncModal && !syncModal.classList.contains('hidden')) {
        syncModal.classList.add('hidden');
      } else if (document.activeElement === searchEl && state.search) {
        state.search = '';
        searchEl.value = '';
        clearBtn.classList.add('hidden');
        renderActiveTab();
      }
    }
  });

  // Sync button & auto-refresh
  document.getElementById('sync-btn').addEventListener('click', () => syncLiveSheet(false));
  const arSel = document.getElementById('auto-refresh-select');
  const savedAr = Number(lsGet(STORAGE_KEYS.autoRefresh, 0));
  if (savedAr) {
    arSel.value = String(savedAr);
    setupAutoRefresh(savedAr);
  }
  arSel.addEventListener('change', e => {
    const val = Number(e.target.value);
    lsSet(STORAGE_KEYS.autoRefresh, val);
    setupAutoRefresh(val);
    showToast(val ? `Auto-refresh enabled (every ${val >= 60 ? `${val / 60}m` : `${val}s`}).` : 'Auto-refresh turned off.', 'info');
  });

  // Sync Setup modal
  const syncModal = document.getElementById('sync-modal');
  const gasInput = document.getElementById('apps-script-url-input');
  document.getElementById('sync-setup-btn').addEventListener('click', () => {
    gasInput.value = lsGet(STORAGE_KEYS.gasUrl, '');
    syncModal.classList.remove('hidden');
  });
  document.getElementById('sync-modal-close').addEventListener('click', () => syncModal.classList.add('hidden'));
  document.getElementById('sync-modal-backdrop').addEventListener('click', () => syncModal.classList.add('hidden'));
  document.getElementById('save-script-url-btn').addEventListener('click', () => {
    const val = gasInput.value.trim();
    if (val && !/^https:\/\//i.test(val)) {
      showToast('Please enter a valid https:// Apps Script Web App URL.', 'error');
      return;
    }
    lsSet(STORAGE_KEYS.gasUrl, val);
    syncModal.classList.add('hidden');
    syncLiveSheet(false);
  });
  document.getElementById('clear-script-url-btn').addEventListener('click', () => {
    lsSet(STORAGE_KEYS.gasUrl, '');
    gasInput.value = '';
    showToast('Custom Web App URL cleared. GViz endpoint will be used.', 'info');
  });
  document.getElementById('copy-gas-btn').addEventListener('click', () => {
    copyText(document.getElementById('gas-snippet').textContent);
  });
  document.getElementById('reset-snapshot-btn').addEventListener('click', () => {
    const base = getBaselineSnapshot();
    if (!base) return;
    state.data = deduplicateAndNormalize(deepClone(base));
    state.syncMode = 'snapshot';
    state.lastSyncTs = base.meta?.snapshotTimestamp || new Date().toISOString();
    updateSyncIndicator();
    renderActiveTab();
    syncModal.classList.add('hidden');
    showToast('Reverted to verified snapshot.', 'info');
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  setDataUpdatedHandler(renderActiveTab);
  bindEvents();
  updateClocksAndCountdowns();
  setInterval(updateClocksAndCountdowns, 1000);

  try {
    await loadInitialSnapshot();
    updateSyncIndicator();
    const initialHash = window.location.hash.replace(/^#/, '');
    if (initialHash && TAB_IDS.includes(initialHash)) {
      switchTab(initialHash, { updateHash: false });
    } else {
      switchTab('overview', { updateHash: false });
    }
  } catch (err) {
    showLoadError(err);
  }
});
