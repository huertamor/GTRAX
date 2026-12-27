// GTRAX v2.52 — IP-Located Overhead Airspace Monitor & GeoMap Layer (Strictly Unclassified, Ephemeral, OPSEC-Safe)
// Zero writes to localStorage/sessionStorage/cookies, zero raw IP display, zero writes to snapshot.json or GitHub.
import { esc, STORAGE_KEYS, lsGet } from './utils.js?v=2.52';

const PRESETS = [
  { id: 'la_basin', label: 'LA Basin / South Bay', sub: 'LAX–KHHR Sector', lat: 33.92, lon: -118.35, dist: 25, regionCode: 'CA', countryCode: 'US' },
  { id: 'dc', label: 'Washington DC', sub: 'NCR / DCA–IAD Sector', lat: 38.90, lon: -77.04, dist: 30, regionCode: 'DC', countryCode: 'US' },
  { id: 'norfolk', label: 'Norfolk / Hampton Roads', sub: 'NGU–ORF Sector', lat: 36.94, lon: -76.30, dist: 35, regionCode: 'VA', countryCode: 'US' },
  { id: 'san_diego', label: 'San Diego', sub: 'SAN–NZY Sector', lat: 32.72, lon: -117.16, dist: 30, regionCode: 'CA', countryCode: 'US' },
];

const COMMERCIAL_PREFIX_RE = /^(AAL|UAL|DAL|SWA|ASA|JBU|FFT|NKS|SKW|FDX|UPS|VRD|AFR|BAW|DLH|QFA|ANA|JAL|CAL|EVA|ACA|AMX|ASH|AWI|CPA|CSN|ENY|HAL|JIA|KAL|KLM|MXA|QTR|RPA|SCX|SIA|UAE|VOI|WJA)\d/i;
const MIL_GOV_PREFIX_RE = /^(RCH|REACH|SAM|EXEC|AF1|AF2|NAVY|ARMY|USAF|USMC|CG\d|USCG|PAT|BOXER|SPAR|KNIFE|VIPER|DUKE|TOPCAT|KING|JOLLY|DOOM|TEAL|MOOSE|SHELL|GOLD|BLUE|BISON|HAVOC|REAPER|GHOST|VENUS|IRON|STEEL|HAWK|EAGLE|FALCON|VALOR|TITAN|HOMER|FORTE|NOBLE|SENTRY|MAGMA|ROCCO|PACK|SNOOP|SHARK|COBRA|BOLT|SABER|BAMA|CONVOY|JANET)/i;
const EMERGENCY_SQUAWKS = new Set(['7500', '7600', '7700']);

const FA_FEEDS = [
  { label: 'FAA NAS Status', url: 'https://nasstatus.faa.gov/' },
  { label: 'FAA TFR Map', url: 'https://tfr.faa.gov/' },
  { label: 'FAA NOTAMs', url: 'https://notams.aim.faa.gov/' },
];

const CA_PUBLIC_SAFETY_FEEDS = [
  { label: 'CHP Incidents', url: 'https://cad.chp.ca.gov/' },
  { label: 'Caltrans QuickMap', url: 'https://quickmap.dot.ca.gov/' },
  { label: 'Hawthorne PD', url: 'https://www.hawthornepd.org/' },
  { label: 'LASD Nixle', url: 'https://local.nixle.com/lasd----hq-newsroom-shb-los-angeles-county-sheriff/' },
  { label: 'NotifyLA', url: 'https://emergency.lacity.gov/notifyla' },
  { label: 'Alert LA County', url: 'https://alert.lacounty.gov/' },
];

const GENERAL_PUBLIC_SAFETY_FEEDS = [
  { label: 'Nixle Local Alerts', url: 'https://www.nixle.com/' },
  { label: 'NWS Alerts', url: 'https://www.weather.gov/' },
  { label: 'Ready.gov Alerts', url: 'https://www.ready.gov/alerts' },
];

const DC_NIGHT_OPS_PROXIES = [
  { label: 'Pentagon Pizza Alert ↗', url: 'https://pentagonpizzaalert.com', title: 'Pentagon area late-night dining proxy' },
  { label: 'Pizza Meter ↗', url: 'https://pizzameter.live', title: 'Aggregate DC dining crowd-traffic proxy' },
  { label: 'VDOT 511 Virginia ↗', url: 'https://511virginia.org', title: 'I-395 / Route 110 Pentagon corridor live traffic' },
  { label: 'FAA TFRs ↗', url: 'https://tfr.faa.gov', title: 'Official FAA Temporary Flight Restrictions' },
];

function isDcSector() {
  if (amState.presetId === 'dc') return true;
  return String(amState.regionCode || '').toUpperCase() === 'DC';
}

export function isDcSectorPublic() {
  return isDcSector();
}

export function faaRegistryUrl(reg) {
  const clean = String(reg || '').trim().toUpperCase();
  if (!clean.startsWith('N') || clean.length < 2) return '';
  return `https://registry.faa.gov/AircraftInquiry/Search/NNumberResult?nNumberTxt=${encodeURIComponent(clean.slice(1))}`;
}

// Strictly in-memory enrichment cache (never saved to localStorage/sessionStorage/GitHub)
const _acEnrichCache = new Map(); // hex -> { owner, typeDesc, route, loading, fetchedAt }
let _lastAdsbdbCallMs = 0;

export function getAircraftEnrichment(hex) {
  if (!hex) return null;
  return _acEnrichCache.get(String(hex).toUpperCase()) || null;
}

export async function enrichAircraftDetails(hex) {
  const key = String(hex || '').trim().toUpperCase();
  if (!key) return null;
  const existing = _acEnrichCache.get(key);
  if (existing && (existing.loading || (Date.now() - existing.fetchedAt < 300000))) {
    return existing;
  }
  const ac = amState.aircraft.find(a => a.hex === key);
  const entry = {
    owner: ac?.ownOp || '',
    typeDesc: ac?.desc || ac?.type || '',
    route: '',
    loading: true,
    fetchedAt: Date.now(),
  };
  _acEnrichCache.set(key, entry);

  // Light rate-limit spacing (>=120ms)
  const waitMs = Math.max(0, 120 - (Date.now() - _lastAdsbdbCallMs));
  if (waitMs > 0) await new Promise(r => setTimeout(r, waitMs));
  _lastAdsbdbCallMs = Date.now();

  try {
    if (!entry.owner) {
      const ctrl1 = new AbortController();
      const t1 = setTimeout(() => ctrl1.abort(), 5000);
      try {
        const resp = await fetch(`https://api.adsbdb.com/v0/aircraft/${encodeURIComponent(key)}`, { signal: ctrl1.signal });
        if (resp.ok) {
          const data = await resp.json();
          const a = data?.response?.aircraft;
          if (a?.registered_owner) entry.owner = String(a.registered_owner).trim();
          if (!entry.typeDesc && a?.type) entry.typeDesc = String(a.type).trim();
        }
      } finally { clearTimeout(t1); }
    }
    const cs = ac?.callsign && ac.callsign !== key && ac.callsign !== 'UNKN' ? ac.callsign : '';
    if (cs) {
      const ctrl2 = new AbortController();
      const t2 = setTimeout(() => ctrl2.abort(), 5000);
      try {
        const resp = await fetch(`https://api.adsbdb.com/v0/callsign/${encodeURIComponent(cs)}`, { signal: ctrl2.signal });
        if (resp.ok) {
          const data = await resp.json();
          const rt = data?.response?.flightroute;
          const orig = rt?.origin?.icao_code || rt?.origin?.iata_code || '';
          const dest = rt?.destination?.icao_code || rt?.destination?.iata_code || '';
          if (orig && dest) entry.route = `${orig} → ${dest}`;
        }
      } finally { clearTimeout(t2); }
    }
  } catch (_) {
    // Graceful fallback if adsbdb.com is unavailable or rate-limited
  } finally {
    entry.loading = false;
    entry.fetchedAt = Date.now();
    _acEnrichCache.set(key, entry);
  }
  return entry;
}

async function enrichTopVisibleBatch() {
  const batch = getFilteredAircraft().slice(0, 6);
  let changed = false;
  for (const ac of batch) {
    const cached = _acEnrichCache.get(ac.hex);
    if (cached && (cached.loading || (Date.now() - cached.fetchedAt < 300000))) continue;
    await enrichAircraftDetails(ac.hex);
    changed = true;
  }
  if (changed && amState.active) notifyChange();
}

function renderDcNightOpsStrip() {
  if (!isDcSector()) return '';
  return `
    <div id="am-dc-night-ops-strip" class="border-t border-[#1E1E24] bg-[#0A0B0F] px-3 py-2 space-y-1.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-[9px] font-mono uppercase tracking-wider text-[#E8E8EC] font-semibold">DC Night-Ops Proxy Links</span>
          <span class="px-1.5 py-0.5 border border-[#9E7A38]/60 bg-[#221B10] text-[9px] font-mono text-[#C2994A]">LOW-WEIGHT · CORROBORATIVE ONLY (Contextual / plausible)</span>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          ${DC_NIGHT_OPS_PROXIES.map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer" title="${esc(x.title)}" class="px-2 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[9px] font-mono text-[#5D7F9E] hover:text-[#E8E8EC] hover:border-[#5D7F9E]">${esc(x.label)}</a>`).join('')}
        </div>
      </div>
      <div class="text-[9px] font-mono text-[#5E5E68] leading-snug">Public crowd-traffic proxies fluctuate on holidays, weekends, and missing live feeds; internal Pentagon dining reduces signal. Pair only with harder airspace, road, or official press-lid shifts.</div>
    </div>
  `;
}

// Strictly in-memory session state (cleared on page refresh)
const amState = {
  active: false,       // true when GeoMap Airspace layer is toggled ON
  drawerOpen: true,    // collapsible detail table inside GeoMap while keeping SVG layer ON
  presetId: 'ip',      // 'ip' | 'la_basin' | 'dc' | 'norfolk' | 'san_diego' | 'custom'
  lat: 33.92,
  lon: -118.35,
  dist: 25,
  regionCode: '',
  countryCode: '',
  ipStatus: 'IDLE',    // IDLE | DETECTING | RESOLVED | FALLBACK
  ipSector: null,      // { label, regionCode, countryCode, lat, lon, provider } — zero raw IP stored
  ipNote: '',
  proxyUrl: '',
  filter: 'all',       // 'all' | 'mil' | 'low' | 'slow' | 'squawk'
  hideCommercial: true,
  autoRefresh: false,
  timerId: null,
  loading: false,
  error: '',
  sourceNote: '',
  lastFetchMs: 0,
  lastFetchUtc: '',
  aircraft: [],
};

const _listeners = new Set();
let _uiHooks = { onCenterMap: null, onSelectAircraft: null };

export function registerAirspaceChangeListener(fn) {
  if (typeof fn === 'function') _listeners.add(fn);
  return () => _listeners.delete(fn);
}

function notifyChange(meta = {}) {
  _listeners.forEach(fn => {
    try { fn(meta); } catch (_) {}
  });
}

function roundCoarse(val) {
  return Math.round(Number(val) * 100) / 100;
}

function isCaliforniaSector() {
  if (amState.regionCode && String(amState.regionCode).toUpperCase() === 'CA') return true;
  if (amState.presetId === 'la_basin' || amState.presetId === 'san_diego') return true;
  return amState.lat >= 32.4 && amState.lat <= 42.1 && amState.lon >= -124.5 && amState.lon <= -114.0;
}

function getActiveSectorLabel() {
  if (amState.presetId === 'ip') {
    if (amState.ipSector?.label) return `IP Sector: ${amState.ipSector.label}`;
    if (amState.ipStatus === 'DETECTING') return 'Detecting IP Sector…';
    return 'LA Basin / South Bay (Fallback)';
  }
  const p = PRESETS.find(x => x.id === amState.presetId);
  return p ? p.label : 'Custom Sector';
}

function haversineNm(lat1, lon1, lat2, lon2) {
  if (!Number.isFinite(lat2) || !Number.isFinite(lon2)) return null;
  const toRad = d => (d * Math.PI) / 180;
  const R = 3440.065; // Earth radius in nautical miles
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function normalizeAircraft(raw) {
  const callsign = String(raw.flight || raw.r || '').trim().toUpperCase();
  const hex = String(raw.hex || '').trim().toUpperCase();
  const reg = String(raw.r || '').trim().toUpperCase();
  const type = String(raw.t || raw.desc || '—').trim().toUpperCase();
  const desc = String(raw.desc || '').trim();
  const ownOp = String(raw.ownOp || '').trim();
  const lat = Number.isFinite(Number(raw.lat)) ? Number(raw.lat) : null;
  const lon = Number.isFinite(Number(raw.lon)) ? Number(raw.lon) : null;
  const altRaw = raw.alt_baro;
  const altFt = altRaw === 'ground' ? 0 : (Number.isFinite(Number(altRaw)) ? Number(altRaw) : null);
  const gsKt = Number.isFinite(Number(raw.gs)) ? Math.round(Number(raw.gs)) : null;
  const track = Number.isFinite(Number(raw.track)) ? Math.round(Number(raw.track)) : null;
  const squawk = String(raw.squawk || '').trim();
  const dbFlags = Number(raw.dbFlags) || 0;
  const isMilFlag = (dbFlags & 1) === 1;
  const isMilCallsign = MIL_GOV_PREFIX_RE.test(callsign);
  const isMil = isMilFlag || isMilCallsign;
  const isSquawkAlert = EMERGENCY_SQUAWKS.has(squawk);
  const isLow = altFt !== null && altFt > 0 && altFt < 5000;
  const isSlow = gsKt !== null && gsKt > 0 && gsKt < 140;
  const isCommercial = !isMil && COMMERCIAL_PREFIX_RE.test(callsign);
  const distNm = (lat !== null && lon !== null) ? haversineNm(amState.lat, amState.lon, lat, lon) : null;
  return {
    hex,
    callsign: callsign || hex || 'UNKN',
    reg: reg || '—',
    type,
    desc,
    ownOp,
    lat,
    lon,
    altLabel: altRaw === 'ground' ? 'GND' : (altFt !== null ? altFt.toLocaleString('en-US') : '—'),
    altFt,
    gsKt,
    track,
    squawk: squawk || '—',
    distNm,
    isMil,
    isSquawkAlert,
    isLow,
    isSlow,
    isCommercial,
  };
}

export function getFilteredAircraft() {
  return amState.aircraft.filter(ac => {
    if (amState.hideCommercial && ac.isCommercial) return false;
    if (amState.filter === 'mil') return ac.isMil;
    if (amState.filter === 'low') return ac.isLow;
    if (amState.filter === 'slow') return ac.isSlow;
    if (amState.filter === 'squawk') return ac.isSquawkAlert;
    return true;
  }).sort((a, b) => {
    if (a.isSquawkAlert !== b.isSquawkAlert) return a.isSquawkAlert ? -1 : 1;
    if (a.isMil !== b.isMil) return a.isMil ? -1 : 1;
    return (a.distNm ?? 999) - (b.distNm ?? 999);
  });
}

export function getAirspaceLayerSnapshot() {
  const filtered = getFilteredAircraft();
  return {
    active: amState.active,
    drawerOpen: amState.drawerOpen,
    lat: amState.lat,
    lon: amState.lon,
    dist: amState.dist,
    presetId: amState.presetId,
    sectorLabel: getActiveSectorLabel(),
    ipStatus: amState.ipStatus,
    ipSector: amState.ipSector,
    ipNote: amState.ipNote,
    loading: amState.loading,
    error: amState.error,
    sourceNote: amState.sourceNote,
    lastFetchUtc: amState.lastFetchUtc,
    totalCount: amState.aircraft.length,
    milCount: amState.aircraft.filter(a => a.isMil).length,
    sqkCount: amState.aircraft.filter(a => a.isSquawkAlert).length,
    filtered,
    allAircraft: amState.aircraft,
    autoRefresh: amState.autoRefresh,
  };
}

function clearAutoTimer() {
  if (amState.timerId) {
    clearInterval(amState.timerId);
    amState.timerId = null;
  }
}

function syncAutoTimer() {
  clearAutoTimer();
  if (amState.autoRefresh && amState.active) {
    amState.timerId = setInterval(() => {
      if (!document.hidden && amState.active) fetchAirspaceData();
    }, 30000);
  }
}

function buildExternalViewerLinks() {
  const lat = amState.lat.toFixed(2);
  const lon = amState.lon.toFixed(2);
  const zoom = amState.dist <= 20 ? 11 : amState.dist <= 45 ? 10 : 9;
  return [
    { label: 'adsb.fi ↗', url: `https://globe.adsb.fi/?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&zoom=${zoom}` },
    { label: 'airplanes.live ↗', url: `https://globe.airplanes.live/?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&zoom=${zoom}` },
    { label: 'ADSBexchange ↗', url: `https://globe.adsbexchange.com/?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&zoom=${zoom}` },
  ];
}

// Client-side ephemeral IP geolocation (coarse metro ~0.01°, zero raw IP stored/shown)
async function queryIpProvider(url, parseFn) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 6000);
  try {
    const resp = await fetch(url, { signal: ctrl.signal, cache: 'no-store' });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();
    const parsed = parseFn(data);
    if (!parsed || !Number.isFinite(parsed.lat) || !Number.isFinite(parsed.lon)) {
      throw new Error('Missing coordinates');
    }
    return parsed;
  } finally {
    clearTimeout(t);
  }
}

export async function detectIpSector({ fetchAfter = true, autoCenter = true } = {}) {
  amState.ipStatus = 'DETECTING';
  amState.ipNote = 'Resolving coarse metro sector from your current IP…';
  amState.presetId = 'ip';
  notifyChange();

  const providers = [
    {
      name: 'ipwho.is',
      url: 'https://ipwho.is/',
      parse: d => {
        if (d && d.success === false) return null;
        return {
          lat: Number(d?.latitude),
          lon: Number(d?.longitude),
          city: String(d?.city || '').trim(),
          region: String(d?.region || '').trim(),
          regionCode: String(d?.region_code || '').trim(),
          countryCode: String(d?.country_code || '').trim(),
        };
      },
    },
    {
      name: 'geojs.io',
      url: 'https://get.geojs.io/v1/ip/geo.json',
      parse: d => ({
        lat: Number(d?.latitude),
        lon: Number(d?.longitude),
        city: String(d?.city || '').trim(),
        region: String(d?.region || '').trim(),
        regionCode: String(d?.region || '').trim().length === 2 ? String(d.region).trim() : '',
        countryCode: String(d?.country_code || '').trim(),
      }),
    },
    {
      name: 'ipapi.co',
      url: 'https://ipapi.co/json/',
      parse: d => {
        if (d && d.error) return null;
        return {
          lat: Number(d?.latitude),
          lon: Number(d?.longitude),
          city: String(d?.city || '').trim(),
          region: String(d?.region || '').trim(),
          regionCode: String(d?.region_code || '').trim(),
          countryCode: String(d?.country_code || '').trim(),
        };
      },
    },
  ];

  let resolved = null;
  for (const prov of providers) {
    try {
      const res = await queryIpProvider(prov.url, prov.parse);
      if (res && res.lat >= -90 && res.lat <= 90 && res.lon >= -180 && res.lon <= 180) {
        const coarseLat = roundCoarse(res.lat);
        const coarseLon = roundCoarse(res.lon);
        const regionDisplay = res.regionCode || res.region || res.countryCode;
        const label = [res.city, regionDisplay].filter(Boolean).join(', ') || `${coarseLat.toFixed(2)}, ${coarseLon.toFixed(2)}`;
        resolved = {
          lat: coarseLat,
          lon: coarseLon,
          label,
          regionCode: res.regionCode || (res.region === 'California' ? 'CA' : ''),
          countryCode: res.countryCode,
          provider: prov.name,
        };
        break;
      }
    } catch (_) {
      // Try next CORS-friendly IP geolocation provider
    }
  }

  if (resolved) {
    amState.ipSector = resolved;
    amState.ipStatus = 'RESOLVED';
    amState.presetId = 'ip';
    amState.lat = resolved.lat;
    amState.lon = resolved.lon;
    amState.regionCode = resolved.regionCode;
    amState.countryCode = resolved.countryCode;
    amState.ipNote = `Coarse IP metro (${resolved.label}, rounded to 0.01° via ${resolved.provider}; raw IP never stored)`;
    notifyChange({ panToSector: autoCenter });
  } else {
    amState.ipStatus = 'FALLBACK';
    amState.presetId = 'la_basin';
    amState.lat = PRESETS[0].lat;
    amState.lon = PRESETS[0].lon;
    amState.regionCode = PRESETS[0].regionCode;
    amState.countryCode = PRESETS[0].countryCode;
    amState.ipNote = 'IP geolocation blocked by browser/VPN — using coarse preset (or enter custom LAT/LON).';
    notifyChange({ panToSector: autoCenter });
  }

  if (fetchAfter && amState.active) {
    await fetchAirspaceData();
  }
}

export function activateAirspaceLayer() {
  amState.active = true;
  amState.drawerOpen = true;
  syncAutoTimer();
  if (amState.ipStatus === 'IDLE') {
    detectIpSector({ fetchAfter: true, autoCenter: true });
    return;
  }
  notifyChange({ panToSector: true });
  const stale = !amState.aircraft.length || (Date.now() - amState.lastFetchMs > 15000);
  if (stale && !amState.loading) {
    fetchAirspaceData();
  }
}

export function deactivateAirspaceLayer() {
  amState.active = false;
  clearAutoTimer();
}

function resolveEffectiveProxy() {
  const manual = (amState.proxyUrl || '').trim();
  if (manual) return { url: manual, key: '', source: 'session' };
  const cfgUrl = String(lsGet(STORAGE_KEYS.gasUrl, '') || '').trim();
  if (cfgUrl) {
    const cfgKey = String(lsGet(STORAGE_KEYS.gasKey, '') || '').trim();
    return { url: cfgUrl, key: cfgKey, source: 'cfg' };
  }
  return { url: '', key: '', source: 'none' };
}

export async function fetchAirspaceData() {
  const lat = Number(amState.lat);
  const lon = Number(amState.lon);
  const dist = Math.min(100, Math.max(5, Math.round(Number(amState.dist) || 25)));
  amState.dist = dist;

  if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) {
    amState.error = 'Invalid coordinates: enter latitude (-90 to 90) and longitude (-180 to 180).';
    notifyChange();
    return;
  }

  amState.loading = true;
  amState.error = '';
  notifyChange();

  const proxy = resolveEffectiveProxy();
  const latStr = encodeURIComponent(lat.toFixed(4));
  const lonStr = encodeURIComponent(lon.toFixed(4));
  const distStr = encodeURIComponent(dist);

  const candidates = [];
  if (proxy.url) {
    const sep = proxy.url.includes('?') ? '&' : '?';
    const keyPart = proxy.key && !/[?&]key=/i.test(proxy.url) ? `&key=${encodeURIComponent(proxy.key)}` : '';
    candidates.push({
      label: proxy.source === 'cfg' ? 'GTRAX Cfg Apps Script proxy' : 'Session Apps Script proxy',
      isProxy: true,
      url: `${proxy.url}${sep}action=adsbPoint&lat=${latStr}&lon=${lonStr}&dist=${distStr}${keyPart}`,
    });
  } else {
    candidates.push(
      { label: 'api.adsb.lol', isProxy: false, url: `https://api.adsb.lol/v2/lat/${latStr}/lon/${lonStr}/dist/${distStr}` },
      { label: 'opendata.adsb.fi', isProxy: false, url: `https://opendata.adsb.fi/api/v2/lat/${latStr}/lon/${lonStr}/dist/${distStr}` },
    );
  }

  let succeeded = false;
  let lastErr = '';
  for (const cand of candidates) {
    const ctrl = new AbortController();
    const timeoutMs = cand.isProxy ? 30000 : 10000;
    const timeout = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const resp = await fetch(cand.url, { signal: ctrl.signal, cache: 'no-store' });
      if (!resp.ok) throw new Error(`HTTP ${resp.status} from ${cand.label}`);
      const payload = await resp.json();
      if (payload?.error) throw new Error(String(payload.error));
      const hasAcArray = Array.isArray(payload?.ac) || Array.isArray(payload?.aircraft);
      if (cand.isProxy && !hasAcArray) {
        throw new Error('Apps Script proxy responded without ADS-B data — update Code.gs from repo, set ADSB_PROXY_ENABLED=true in Script Properties, and Deploy -> Manage deployments -> New version.');
      }
      const list = Array.isArray(payload?.ac) ? payload.ac : (Array.isArray(payload?.aircraft) ? payload.aircraft : []);
      amState.aircraft = list.map(normalizeAircraft);
      const provTag = payload?.provider ? ` (${payload.provider}${payload?.cached ? ', cached' : ''})` : '';
      amState.sourceNote = cand.isProxy ? `Via ${cand.label}${provTag}` : `Direct ${cand.label} v2 feed`;
      amState.lastFetchMs = Date.now();
      amState.lastFetchUtc = new Date().toISOString().slice(11, 19) + 'Z';
      succeeded = true;
      setTimeout(() => { enrichTopVisibleBatch().catch(() => {}); }, 80);
      break;
    } catch (err) {
      if (err?.name === 'AbortError') {
        lastErr = cand.isProxy
          ? `${cand.label}: timed out (${Math.round(timeoutMs / 1000)}s) — ensure Code.gs is updated and deployed as a New version with ADSB_PROXY_ENABLED=true so action=adsbPoint skips reading the 13-tab Sheet`
          : `${cand.label}: timed out (${Math.round(timeoutMs / 1000)}s)`;
      } else {
        lastErr = `${cand.label}: ${err?.message || String(err)}`;
      }
    } finally {
      clearTimeout(timeout);
    }
  }

  if (!succeeded) {
    amState.error = proxy.url
      ? `Proxy fetch error (${lastErr}).`
      : `Browser CORS blocked direct ADS-B feeds (${lastErr}). Public ADS-B APIs do not send browser CORS headers to GitHub Pages — paste your GTRAX Apps Script Web App URL above (or save it in Cfg with ADSB_PROXY_ENABLED=true in Script Properties), or use the 1-click adsb.fi / airplanes.live / ADSBexchange viewers above.`;
  }

  amState.loading = false;
  notifyChange();
}

export function renderAirspaceMonitor(opts = {}) {
  if (opts.onCenterMap) _uiHooks.onCenterMap = opts.onCenterMap;
  if (opts.onSelectAircraft) _uiHooks.onSelectAircraft = opts.onSelectAircraft;

  const host = document.getElementById('airspace-monitor-root');
  if (!host) return;

  const viewerLinks = buildExternalViewerLinks();
  const totalCount = amState.aircraft.length;
  const milCount = amState.aircraft.filter(a => a.isMil).length;
  const sqkCount = amState.aircraft.filter(a => a.isSquawkAlert).length;
  const filtered = getFilteredAircraft();
  const sectorLabel = getActiveSectorLabel();
  const showCaSafety = isCaliforniaSector();
  const safetyFeeds = showCaSafety ? CA_PUBLIC_SAFETY_FEEDS : GENERAL_PUBLIC_SAFETY_FEEDS;

  host.innerHTML = `
    <div id="airspace-monitor-panel" class="bg-[#0D0D10]">
      <div class="px-3 py-2 flex flex-wrap items-center justify-between gap-2 bg-[#08080A] border-b border-[#1E1E24]">
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-[10px] font-mono uppercase tracking-[0.12em] text-[#E8E8EC] font-semibold">Airspace Layer // IP-Located ADS-B</span>
          <span class="px-1.5 py-0.5 border ${amState.presetId === 'ip' && amState.ipStatus === 'RESOLVED' ? 'border-[#54A47D]/60 bg-[#102019] text-[#54A47D]' : 'border-[#2A2A32] bg-[#0D0D10] text-[#8E8E98]'} text-[9px] font-mono">${esc(sectorLabel)} · ${amState.lat.toFixed(2)}, ${amState.lon.toFixed(2)} · ${amState.dist} nm</span>
          ${totalCount ? `<span class="px-1.5 py-0.5 border border-[#5D7F9E]/60 bg-[#1B1D29] text-[9px] font-mono text-[#A9B4DF]">${filtered.length}/${totalCount} PLOTTED${milCount ? ` · ${milCount} MIL` : ''}${sqkCount ? ` · ${sqkCount} SQK` : ''}</span>` : ''}
          ${amState.lastFetchUtc ? `<span class="text-[9px] font-mono text-[#5E5E68]">UPD ${esc(amState.lastFetchUtc)}</span>` : ''}
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          <button type="button" id="am-center-map-btn" class="px-2 py-0.5 border border-[#54A47D]/60 bg-[#102019] text-[9px] font-mono uppercase text-[#54A47D] hover:text-[#E8E8EC]">Center Map ⌖</button>
          ${viewerLinks.map(v => `<a href="${esc(v.url)}" target="_blank" rel="noopener noreferrer" class="px-2 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[9px] font-mono text-[#5D7F9E] hover:text-[#E8E8EC] hover:border-[#5D7F9E]">${esc(v.label)}</a>`).join('')}
          <button type="button" id="am-drawer-toggle-btn" class="px-2 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[9px] font-mono uppercase text-[#8E8E98] hover:text-[#E8E8EC]">${amState.drawerOpen ? 'Hide Table' : 'Show Table'}</button>
        </div>
      </div>

      ${!amState.drawerOpen ? `
        <div class="px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[9px] font-mono">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-[#54A47D] uppercase tracking-wider">Public-Safety Advisories:</span>
            ${safetyFeeds.map(f => `<a href="${esc(f.url)}" target="_blank" rel="noopener noreferrer" class="text-[#C7C7CF] hover:text-[#E8E8EC] underline">${esc(f.label)}</a>`).join('')}
          </div>
          <span class="text-[#5E5E68]">Map markers stay live while table is collapsed • Public ADS-B only (not covert/non-public LE ops)</span>
        </div>
      ` : `
        <div class="p-3 space-y-2.5">
          <!-- IP Sector + Presets + Custom Ephemeral Coordinates -->
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-1">
              <button type="button" id="am-ip-btn" class="px-2 py-1 border text-[10px] font-mono transition ${amState.presetId === 'ip' ? 'border-[#54A47D] bg-[#102019] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#08080A] text-[#54A47D] hover:text-[#E8E8EC]'}">${amState.ipStatus === 'DETECTING' ? 'Detecting IP…' : (amState.ipSector ? `My IP (${esc(amState.ipSector.label)})` : 'My IP Sector')}</button>
              ${PRESETS.map(p => `<button type="button" data-am-preset="${p.id}" class="px-2 py-1 border text-[10px] font-mono transition ${amState.presetId === p.id ? 'border-[#5D7F9E] bg-[#1B1D29] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}">${esc(p.label)}</button>`).join('')}
            </div>
            <div class="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
              <label class="text-[#5E5E68]">LAT <input id="am-lat" type="number" step="0.01" min="-90" max="90" value="${amState.lat}" class="w-20 px-1.5 py-0.5 bg-[#08080A] border border-[#2A2A32] text-[#E8E8EC]" /></label>
              <label class="text-[#5E5E68]">LON <input id="am-lon" type="number" step="0.01" min="-180" max="180" value="${amState.lon}" class="w-24 px-1.5 py-0.5 bg-[#08080A] border border-[#2A2A32] text-[#E8E8EC]" /></label>
              <label class="text-[#5E5E68]">NM <input id="am-dist" type="number" min="5" max="100" value="${amState.dist}" class="w-16 px-1.5 py-0.5 bg-[#08080A] border border-[#2A2A32] text-[#E8E8EC]" /></label>
              <button type="button" id="am-refresh-btn" class="px-2.5 py-0.5 border border-[#2F7D57] bg-[#102019] text-[#54A47D] hover:text-[#E8E8EC]" ${amState.loading ? 'disabled' : ''}>${amState.loading ? 'Fetching…' : 'Refresh'}</button>
              <label class="inline-flex items-center gap-1 text-[#8E8E98] cursor-pointer ml-1">
                <input id="am-auto-chk" type="checkbox" ${amState.autoRefresh ? 'checked' : ''} />
                <span>Auto (30s)</span>
              </label>
            </div>
          </div>

          ${amState.ipNote ? `
            <div class="text-[9px] font-mono text-[#8E8E98] flex flex-wrap items-center justify-between gap-2">
              <span>${esc(amState.ipNote)}</span>
              <span class="text-[#5E5E68]">Click any aircraft marker on the map or row below to open its Spot Report</span>
            </div>
          ` : ''}

          <!-- Optional Proxy + FAA Feeds -->
          <div class="flex flex-wrap items-center justify-between gap-2 text-[10px]">
            <div class="flex flex-wrap items-center gap-1.5 flex-1 min-w-[260px]">
              <span class="font-mono text-[#5E5E68]">Proxy URL:</span>
              <input id="am-proxy-input" type="url" value="${esc(amState.proxyUrl)}" placeholder="${resolveEffectiveProxy().source === 'cfg' ? 'Using saved Cfg Apps Script URL (override here if needed)' : 'Paste Apps Script /exec URL (or configure once in Cfg)'}" class="flex-1 max-w-md px-2 py-0.5 bg-[#08080A] border border-[#2A2A32] text-[10px] font-mono text-[#E8E8EC]" />
              <button type="button" id="am-open-cfg-btn" class="px-2 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[9px] font-mono text-[#8E8E98] hover:text-[#E8E8EC]">Cfg →</button>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[9px]">
              <span class="text-[#5E5E68]">FAA Feeds:</span>
              ${FA_FEEDS.map(f => `<a href="${esc(f.url)}" target="_blank" rel="noopener noreferrer" class="text-[#5D7F9E] hover:text-[#E8E8EC] underline">${esc(f.label)}</a>`).join('')}
            </div>
          </div>

          <!-- Official Public-Safety Advisories Quick-Link Row -->
          <div class="flex flex-wrap items-center justify-between gap-2 bg-[#08080A] border border-[#1E1E24] px-2.5 py-1.5 text-[10px] font-mono">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-[9px] uppercase tracking-wider text-[#54A47D] font-semibold">Official Public-Safety Advisories${showCaSafety ? ' (LA / CA)' : ''}:</span>
              ${safetyFeeds.map(f => `<a href="${esc(f.url)}" target="_blank" rel="noopener noreferrer" class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[9px] text-[#C7C7CF] hover:text-[#E8E8EC] hover:border-[#5D7F9E]">${esc(f.label)} ↗</a>`).join('')}
            </div>
            <span class="text-[9px] text-[#8E8E98]">Road closures, perimeters &amp; shelter-in-place orders</span>
          </div>

          <!-- Noise Filters (sync live with GeoMap SVG markers) -->
          <div class="flex flex-wrap items-center justify-between gap-2 border-t border-b border-[#1E1E24] py-2">
            <div class="flex flex-wrap items-center gap-1">
              ${[
                ['all', 'ALL'],
                ['mil', 'MIL / GOV'],
                ['low', 'LOW (<5,000 ft)'],
                ['slow', 'SLOW / ORBIT (<140 kt)'],
                ['squawk', 'SQUAWK ALERT'],
              ].map(([k, lbl]) => `
                <button type="button" data-am-filter="${k}" class="px-2 py-0.5 border text-[9px] font-mono uppercase tracking-wider transition ${amState.filter === k ? 'border-[#5D7F9E] bg-[#1B1D29] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}">${lbl}</button>
              `).join('')}
            </div>
            <label class="inline-flex items-center gap-1.5 text-[10px] font-mono text-[#C7C7CF] cursor-pointer">
              <input id="am-hide-comm-chk" type="checkbox" ${amState.hideCommercial ? 'checked' : ''} />
              <span>Hide Commercial Airliners</span>
            </label>
          </div>

          ${amState.error ? `
            <div class="border border-[#9E7A38]/60 bg-[#221B10] px-2.5 py-2 text-[10px] text-[#E6C987] font-mono">${esc(amState.error)}</div>
          ` : ''}

          <!-- Results Table -->
          <div class="overflow-x-auto max-h-64 overflow-y-auto thin-scroll border border-[#1E1E24]">
            <table class="w-full text-left text-[11px]">
              <thead class="sticky top-0 bg-[#08080A] border-b border-[#1E1E24]">
                <tr class="font-mono text-[9px] uppercase text-[#8E8E98]">
                  <th class="py-1.5 px-2">Callsign / Reg / Hex</th>
                  <th class="py-1.5 px-2">Owner / Operator</th>
                  <th class="py-1.5 px-2">Type</th>
                  <th class="py-1.5 px-2">Route (Orig → Dest)</th>
                  <th class="py-1.5 px-2 text-right">Alt (ft)</th>
                  <th class="py-1.5 px-2 text-right">Spd (kt)</th>
                  <th class="py-1.5 px-2 text-right">Hdg</th>
                  <th class="py-1.5 px-2 text-right">Dist (nm)</th>
                  <th class="py-1.5 px-2">Flags</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#1E1E24]">
                ${filtered.length ? filtered.slice(0, 120).map(ac => {
                  const enr = getAircraftEnrichment(ac.hex);
                  const ownerLabel = ac.ownOp || enr?.owner || (enr?.loading ? 'Lookup…' : '—');
                  const routeLabel = enr?.route || (enr?.loading ? 'Lookup…' : 'Unfiled / Local');
                  const faaHref = faaRegistryUrl(ac.reg);
                  return `
                  <tr data-am-hex="${esc(ac.hex)}" class="am-ac-row cursor-pointer hover:bg-[#121216] ${ac.isSquawkAlert ? 'bg-[#1A0D10]' : (ac.isMil ? 'bg-[#131924]' : '')}">
                    <td class="py-1 px-2 font-mono whitespace-nowrap">
                      <span class="text-[#E8E8EC] font-semibold">${esc(ac.callsign)}</span>
                      <span class="text-[#5E5E68] text-[10px] ml-1">${esc(ac.reg)} · ${esc(ac.hex)}</span>
                    </td>
                    <td class="py-1 px-2 text-[10px] text-[#C7C7CF] max-w-[190px] truncate" title="${esc(ownerLabel)}">
                      ${esc(ownerLabel)}${faaHref ? ` <a href="${esc(faaHref)}" target="_blank" rel="noopener noreferrer" class="text-[#54A47D] hover:text-[#E8E8EC] underline font-mono text-[9px]" onclick="event.stopPropagation()">FAA↗</a>` : ''}
                    </td>
                    <td class="py-1 px-2 font-mono text-[10px] text-[#8E8E98] whitespace-nowrap" title="${esc(ac.desc || ac.type)}">${esc(ac.type)}</td>
                    <td class="py-1 px-2 font-mono text-[10px] ${enr?.route ? 'text-[#A9B4DF]' : 'text-[#5E5E68]'} whitespace-nowrap">${esc(routeLabel)}</td>
                    <td class="py-1 px-2 font-mono tabular-nums text-right text-[#E8E8EC]">${esc(ac.altLabel)}</td>
                    <td class="py-1 px-2 font-mono tabular-nums text-right text-[#C7C7CF]">${ac.gsKt !== null ? ac.gsKt : '—'}</td>
                    <td class="py-1 px-2 font-mono tabular-nums text-right text-[#8E8E98]">${ac.track !== null ? `${ac.track}°` : '—'}</td>
                    <td class="py-1 px-2 font-mono tabular-nums text-right text-[#8E8E98]">${ac.distNm !== null ? ac.distNm.toFixed(1) : '—'}</td>
                    <td class="py-1 px-2 whitespace-nowrap">
                      ${ac.isSquawkAlert ? `<span class="px-1 py-0.2 border border-[#9E3A41] bg-[#1A0D10] text-[9px] font-mono text-[#E37A80] mr-1">SQK ${esc(ac.squawk)}</span>` : ''}
                      ${ac.isMil ? '<span class="px-1 py-0.2 border border-[#5D7F9E] bg-[#1B1D29] text-[9px] font-mono text-[#A9B4DF] mr-1">MIL</span>' : ''}
                      ${ac.isLow ? '<span class="px-1 py-0.2 border border-[#9E7A38] bg-[#221B10] text-[9px] font-mono text-[#C2994A] mr-1">LOW</span>' : ''}
                      ${ac.isSlow ? '<span class="px-1 py-0.2 border border-[#2A2A32] bg-[#0D0D10] text-[9px] font-mono text-[#8E8E98]">SLOW</span>' : ''}
                    </td>
                  </tr>`;
                }).join('') : `
                  <tr><td colspan="9" class="py-4 px-3 text-center text-[10px] font-mono text-[#5E5E68]">${amState.loading || amState.ipStatus === 'DETECTING' ? 'Resolving IP sector &amp; querying public ADS-B feed…' : (totalCount ? 'No aircraft match current filters. Uncheck Hide Commercial Airliners or pick ALL.' : 'Configure your GTRAX Apps Script proxy (with ADSB_PROXY_ENABLED=true) and click Refresh to plot live public ADS-B tracks on the map.')}</td></tr>
                `}
              </tbody>
            </table>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 text-[9px] font-mono text-[#5E5E68]">
            <span>Showing ${Math.min(filtered.length, 120)} of ${filtered.length} filtered (${totalCount} total)${amState.sourceNote ? ` • ${esc(amState.sourceNote)}` : ''}</span>
            <span>CAVEAT: Public ADS-B shows only aircraft choosing to broadcast publicly — cannot identify active, covert, or non-public law enforcement operations or distinguish routine patrols from LADD/non-transponder aircraft. Use official agency advisories above for local safety. Ephemeral session state only (never saved).</span>
          </div>
        </div>
      `}
      ${renderDcNightOpsStrip()}
    </div>
  `;

  // Wire controls
  document.getElementById('am-drawer-toggle-btn')?.addEventListener('click', () => {
    amState.drawerOpen = !amState.drawerOpen;
    renderAirspaceMonitor();
  });

  document.getElementById('am-center-map-btn')?.addEventListener('click', () => {
    if (_uiHooks.onCenterMap) _uiHooks.onCenterMap(amState.lon, amState.lat, amState.dist);
  });

  document.getElementById('am-ip-btn')?.addEventListener('click', () => {
    detectIpSector({ fetchAfter: true, autoCenter: true });
  });

  host.querySelectorAll('[data-am-preset]').forEach(btn => btn.addEventListener('click', () => {
    const p = PRESETS.find(x => x.id === btn.dataset.amPreset);
    if (!p) return;
    amState.presetId = p.id;
    amState.lat = p.lat;
    amState.lon = p.lon;
    amState.dist = p.dist;
    amState.regionCode = p.regionCode || '';
    amState.countryCode = p.countryCode || '';
    amState.ipNote = `Preset sector: ${p.label} (${p.sub})`;
    notifyChange({ panToSector: true });
    fetchAirspaceData();
  }));

  document.getElementById('am-lat')?.addEventListener('change', e => {
    const v = Number(e.target.value);
    if (Number.isFinite(v)) { amState.lat = v; amState.presetId = 'custom'; amState.regionCode = ''; }
  });
  document.getElementById('am-lon')?.addEventListener('change', e => {
    const v = Number(e.target.value);
    if (Number.isFinite(v)) { amState.lon = v; amState.presetId = 'custom'; amState.regionCode = ''; }
  });
  document.getElementById('am-dist')?.addEventListener('change', e => {
    const v = Math.min(100, Math.max(5, Math.round(Number(e.target.value) || 25)));
    amState.dist = v;
  });
  document.getElementById('am-proxy-input')?.addEventListener('input', e => {
    amState.proxyUrl = e.target.value;
  });
  document.getElementById('am-open-cfg-btn')?.addEventListener('click', () => {
    document.getElementById('btn-sync-settings')?.click();
  });
  document.getElementById('am-refresh-btn')?.addEventListener('click', () => {
    const latInp = document.getElementById('am-lat');
    const lonInp = document.getElementById('am-lon');
    const distInp = document.getElementById('am-dist');
    const proxyInp = document.getElementById('am-proxy-input');
    if (latInp) amState.lat = Number(latInp.value);
    if (lonInp) amState.lon = Number(lonInp.value);
    if (distInp) amState.dist = Number(distInp.value);
    if (proxyInp) amState.proxyUrl = proxyInp.value;
    notifyChange({ panToSector: true });
    fetchAirspaceData();
  });
  document.getElementById('am-auto-chk')?.addEventListener('change', e => {
    amState.autoRefresh = Boolean(e.target.checked);
    syncAutoTimer();
  });
  document.getElementById('am-hide-comm-chk')?.addEventListener('change', e => {
    amState.hideCommercial = Boolean(e.target.checked);
    notifyChange();
  });
  host.querySelectorAll('[data-am-filter]').forEach(btn => btn.addEventListener('click', () => {
    amState.filter = btn.dataset.amFilter || 'all';
    notifyChange();
  }));
  host.querySelectorAll('.am-ac-row').forEach(row => row.addEventListener('click', async () => {
    const hex = row.dataset.amHex;
    if (hex) {
      if (_uiHooks.onSelectAircraft) _uiHooks.onSelectAircraft(hex);
      await enrichAircraftDetails(hex);
      renderAirspaceMonitor();
    }
  }));
}
