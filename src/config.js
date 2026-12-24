// GTRAX Dashboard — Configuration, Constants & State

export const SPREADSHEET_ID = '1DC8cuIYSr5fG_r6xLyCp0eRQ-awzbuhRKBDKFhyvYCk';
export const SPREADSHEET_URL = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/edit`;
export const SNAPSHOT_URL = './data/snapshot.json';
export const SHEET_TABS = [
  'Start Here',
  'Dashboard',
  'Core Primes & ETFs',
  'Global & Defense-Tech',
  'Adjacent Layers & Macro',
  'Contract & Catalyst Log',
  'Global Source Directory',
  'Power Players & Mailing Lists',
  'Catalyst DTG Calendar',
  'Weekday Monitor Feed',
  'Telegram OSINT Sources',
  'Multi-Platform Intel Blueprint',
  'Nuclear & Strategic Capital',
  'AI, Tech & IC Nexus',
  'Threat Summaries'
];

export const TAB_IDS = [
  'overview',
  'markets',
  'catalysts',
  'monitor',
  'players',
  'threats',
  'sources',
  'nuclear',
  'ai_ic'
];

export const STORAGE_KEYS = {
  gasUrl: 'gdci_apps_script_url_v1',
  reviewedCatalysts: 'gdci_reviewed_catalysts_v1',
  reviewedFeed: 'gdci_reviewed_feed_v1',
  autoRefresh: 'gdci_auto_refresh_v1'
};

export const MONTHS = { JAN:0, FEB:1, MAR:2, APR:3, MAY:4, JUN:5, JUL:6, AUG:7, SEP:8, OCT:9, NOV:10, DEC:11 };

// Safe localStorage helpers (sandboxed previews may restrict storage)
export function lsGet(key, fallback = null) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}

export function lsSet(key, val) {
  try { window.localStorage.setItem(key, JSON.stringify(val)); } catch {}
}

let baselineSnapshot = null;

export function setBaselineSnapshot(snap) {
  baselineSnapshot = snap;
}

export function getBaselineSnapshot() {
  return baselineSnapshot;
}

export const state = {
  data: null,
  syncMode: 'snapshot', // 'snapshot' | 'live-gviz' | 'live-gas'
  lastSyncTs: new Date().toISOString(),
  lastSyncNote: 'Verified snapshot loading',
  activeTab: 'overview',
  search: '',
  marketsSub: 'primes', // primes | global | adjacent | contracts
  calView: 'month', // month | agenda | cards
  calYear: 2026,
  calMonth: 11, // 0-indexed (11 = December 2026)
  calCategory: 'All',
  threatsSub: 'vectors', // vectors | apts | precedents | cisa
  sourcesSub: 'blueprint', // blueprint | telegram | directory
  filters: {
    marketsRegion: 'All',
    marketsType: 'All',
    catalystStatus: 'All',
    catalystReviewed: 'All',
    feedSection: 'All',
    feedReviewed: 'All',
    playerAlign: 'All',
    playerRegion: 'All',
    playerTier: 'All',
    playerAlert: 'All',
    threatSector: 'All',
    threatSeverity: 'All',
    threatHorizon: 'All',
    threatStatus: 'All',
    aptOrigin: 'All',
    bpDomain: 'All',
    bpSphere: 'All',
    bpChannelType: 'All',
    bpPlatform: 'All',
    bpDiscipline: 'All',
    bpRegion: 'All',
    bpAccess: 'All',
    bpBias: 'All',
    srcRegion: 'All',
    srcType: 'All',
    tgRegion: 'All',
    tgCategory: 'All',
    tgVerified: 'All',
    tgBias: 'All'
  },
  sort: {
    primes: { key: 'defRev', dir: 'desc' },
    global: { key: 'defRev', dir: 'desc' },
    adjacent: { key: 'layer', dir: 'asc' },
    contracts: { key: 'date', dir: 'desc' },
    players: { key: 'defRev', dir: 'desc' },
    feed: { key: 'date', dir: 'desc' },
    threats: { key: 'id', dir: 'asc' },
    apts: { key: 'origin', dir: 'asc' },
    blueprint: { key: 'id', dir: 'asc' },
    directory: { key: 'region', dir: 'asc' },
    telegram: { key: 'name', dir: 'asc' }
  },
  reviewedCatalysts: lsGet(STORAGE_KEYS.reviewedCatalysts, {}),
  reviewedFeed: lsGet(STORAGE_KEYS.reviewedFeed, {}),
  charts: {},
  autoRefreshTimer: null
};
