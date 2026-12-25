// GTRAX v2.12 — Cookieless, Zero-Bloat Usage Analytics (GoatCounter + Local Diagnostics)
// Strictly respects DNT & GPC. Zero cookies, zero IP storage, zero PII, zero 404s when unconfigured.

const LOCAL_STATS_KEY = 'gtrax_usage_local_v1';
const GC_URL_KEY = 'gtrax_gc_url';
let _gcLoaded = false;

export function isDntActive() {
  try {
    return navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true;
  } catch {
    return false;
  }
}

export function getGoatCounterEndpoint() {
  try {
    const winCfg = (window.GTRAX_CONFIG && window.GTRAX_CONFIG.goatcounterUrl) || '';
    const metaEl = document.querySelector('meta[name="gtrax-goatcounter"]');
    const metaUrl = (metaEl && metaEl.getAttribute('content')) || '';
    const localUrl = localStorage.getItem(GC_URL_KEY) || '';
    const raw = (localUrl || metaUrl || winCfg).trim();
    if (!raw) return '';
    // Normalize https://yourcode.goatcounter.com/count
    const u = new URL(raw);
    if (u.protocol !== 'https:') return '';
    return u.href.replace(/\/+$/, '');
  } catch {
    return '';
  }
}

function loadGoatCounterIfConfigured() {
  if (_gcLoaded || isDntActive()) return;
  const endpoint = getGoatCounterEndpoint();
  if (!endpoint) return;
  try {
    const s = document.createElement('script');
    s.async = true;
    s.defer = true;
    s.setAttribute('data-goatcounter', endpoint);
    s.setAttribute('data-goatcounter-settings', JSON.stringify({ allow_local: false, no_onload: false }));
    s.src = 'https://gc.zgo.at/count.js';
    document.head.appendChild(s);
    _gcLoaded = true;
  } catch {}
}

function readLocalStats() {
  try {
    const parsed = JSON.parse(localStorage.getItem(LOCAL_STATS_KEY) || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalStats(stats) {
  try {
    localStorage.setItem(LOCAL_STATS_KEY, JSON.stringify(stats));
  } catch {}
}

export function trackEvent(category, name) {
  try {
    const key = name ? `${category}:${name}` : String(category);
    // Record anonymous aggregate count locally for Cfg diagnostics
    const stats = readLocalStats();
    stats[key] = (stats[key] || 0) + 1;
    writeLocalStats(stats);

    // Fire remote GoatCounter beacon only if configured & DNT/GPC not active
    if (isDntActive()) return;
    if (window.goatcounter && typeof window.goatcounter.count === 'function') {
      window.goatcounter.count({ path: `/${key}`, title: key, event: true });
    }
  } catch {}
}

export function getLocalStatsSummary() {
  const stats = readLocalStats();
  const entries = Object.entries(stats).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((sum, [, n]) => sum + n, 0);
  return { total, entries, dnt: isDntActive(), endpoint: getGoatCounterEndpoint() };
}

export function resetLocalStats() {
  try { localStorage.removeItem(LOCAL_STATS_KEY); } catch {}
}

export function saveGoatCounterEndpoint(rawUrl) {
  try {
    const v = String(rawUrl || '').trim();
    if (v) localStorage.setItem(GC_URL_KEY, v);
    else localStorage.removeItem(GC_URL_KEY);
    _gcLoaded = false;
    loadGoatCounterIfConfigured();
  } catch {}
}

export function initAnalytics() {
  loadGoatCounterIfConfigured();
  const isMobile = window.matchMedia && window.matchMedia('(max-width: 768px)').matches;
  trackEvent('page', 'load');
  trackEvent('viewport', isMobile ? 'mobile' : 'desktop');
}
