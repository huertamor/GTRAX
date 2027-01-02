// GTRAX v2.54 — Live Maritime (AIS) Monitor (Open Waters AIS API, Strictly Unclassified, Ephemeral, OPSEC-Safe)
// Endpoint: https://ais.openwaters.io/v1/vessels (GeoJSON FeatureCollection of Point features; NO token required for personal read)
// NOTE: Do NOT use aisstream.io (shuts down Dec 31, 2026). Zero secrets, zero private pins, zero localStorage tracking.
import { esc, STORAGE_KEYS, lsGet, showToast } from './utils.js?v=3.0b11';

export const OPEN_WATERS_VESSELS_URL = 'https://ais.openwaters.io/v1/vessels';
const MAX_ANON_AREA_SQ_DEG = 64; // Stay comfortably under Open Waters anonymous 100 sq deg cap
const DEFAULT_MAX_AGE = '30m';

export const MARITIME_PRESETS = [
  {
    id: 'la_ports',
    label: 'LA Basin / San Pedro Ports',
    sub: 'POLA–POLB–Santa Monica (Coarse)',
    lat: 33.72,
    lon: -118.24,
    zoom: 9,
    bbox: [33.25, -118.85, 34.05, -117.65],
  },
  {
    id: 'florida_cuba',
    label: 'Florida Straits / Cuba',
    sub: 'SC-23 Maritime Approach',
    lat: 23.60,
    lon: -81.80,
    zoom: 7,
    bbox: [21.80, -84.20, 25.40, -79.40],
  },
  {
    id: 'hormuz',
    label: 'Strait of Hormuz',
    sub: 'Persian Gulf Chokepoint',
    lat: 26.56,
    lon: 56.25,
    zoom: 8,
    bbox: [24.80, 54.00, 27.90, 58.60],
  },
  {
    id: 'red_sea',
    label: 'Red Sea / Bab el-Mandeb',
    sub: 'Gulf of Aden Transit Corridor',
    lat: 12.60,
    lon: 43.35,
    zoom: 8,
    bbox: [10.80, 41.20, 14.80, 45.80],
  },
];

// Heuristic name patterns (conservative, OSINT-only)
const MIL_GOV_NAME_RE = /\b(USCGC|USNS|USS|USAV|USN|HMS|HMCS|HMAS|FS|FGS|RFS|INS|JS|ROKS|PLAN|COAST\s*GUARD|NAVY|NAVAL|WARSHIP|PATROL|POLIZEI|POLICE|GUARDIA|ARMADA|GENDARMERIE|CUSTOMS|BORDER|FISHERIES\s*PROT|SAR\s*UNIT|LIFEBOAT|CG\s*\d+)\b/i;
const PRIVATE_RESEARCH_NAME_RE = /\b(R\/V|RV\s|RESEARCH|SURVEY|OCEANOGRAPH|EXPLORER|S\/V|M\/Y|YACHT|SAILBOAT|CATAMARAN)\b/i;

export const VESSEL_CLASSES = {
  all: { key: 'all', label: 'All', color: '#E8E8EC' },
  commercial: { key: 'commercial', label: 'Commercial', color: '#43d98a' },
  private: { key: 'private', label: 'Private / Research', color: '#38bdf8' },
  mil_gov: { key: 'mil_gov', label: 'Mil / Gov / CG', color: '#4aa3ff' },
  unknown: { key: 'unknown', label: 'Unknown', color: '#f5c542' },
};

const mmState = {
  active: false,
  presetId: 'la_ports',
  sectorLabel: MARITIME_PRESETS[0].label,
  lat: 33.92,
  lon: -118.35,
  bbox: [...MARITIME_PRESETS[0].bbox],
  filterClass: 'all', // 'all' | 'commercial' | 'private' | 'mil_gov' | 'unknown'
  proxyUrl: '',       // Optional session-only CORS/User-Agent proxy URL
  vessels: [],
  truncated: false,
  attribution: '',
  sourceLabel: '',
  loading: false,
  error: '',
  errorKind: '',      // '' | 'cors_needs_proxy' | 'rate_limited' | 'proxy_error' | 'invalid_bbox'
  retryAfterSec: 0,
  lastFetchUtc: '',
  lastFetchMs: 0,
  lastQueryKey: '',
  abortCtrl: null,
  changeListeners: [],
};

function notifyChange(meta = {}) {
  mmState.changeListeners.forEach(fn => {
    try { fn(meta); } catch (_) {}
  });
}

export function registerMaritimeChangeListener(fn) {
  if (typeof fn === 'function' && !mmState.changeListeners.includes(fn)) {
    mmState.changeListeners.push(fn);
  }
}

export function clampBbox(minLat, minLon, maxLat, maxLon, maxSqDeg = MAX_ANON_AREA_SQ_DEG) {
  let s = Math.max(-85, Math.min(85, Number(minLat)));
  let n = Math.max(-85, Math.min(85, Number(maxLat)));
  let w = Math.max(-180, Math.min(180, Number(minLon)));
  let e = Math.max(-180, Math.min(180, Number(maxLon)));
  if (![s, w, n, e].every(Number.isFinite)) return [...MARITIME_PRESETS[0].bbox];
  if (s > n) [s, n] = [n, s];
  if (w > e) [w, e] = [e, w];
  const dLat = Math.max(0.05, n - s);
  const dLon = Math.max(0.05, e - w);
  const area = dLat * dLon;
  if (area > maxSqDeg) {
    const scale = Math.sqrt(maxSqDeg / area);
    const cLat = (s + n) / 2;
    const cLon = (w + e) / 2;
    const halfLat = (dLat * scale) / 2;
    const halfLon = (dLon * scale) / 2;
    s = Math.max(-85, cLat - halfLat);
    n = Math.min(85, cLat + halfLat);
    w = Math.max(-180, cLon - halfLon);
    e = Math.min(180, cLon + halfLon);
  }
  return [
    Number(s.toFixed(4)),
    Number(w.toFixed(4)),
    Number(n.toFixed(4)),
    Number(e.toFixed(4)),
  ];
}

export function classifyVessel(props = {}) {
  const code = Number(props.type);
  const hasCode = Number.isFinite(code) && code > 0;
  const name = String(props.name || '').trim();
  const mmsi = String(props.mmsi || '').trim();
  const kind = String(props.kind || 'vessel').toLowerCase();

  // SAR aircraft/beacons or explicit military/gov/law-enforcement AIS ship type codes
  if (kind === 'sar' || code === 35 || code === 51 || code === 55 || code === 58) {
    return { vesselClass: 'mil_gov', heuristic: false, label: code === 35 ? 'Military Ops' : code === 55 ? 'Law Enforcement' : code === 51 ? 'SAR' : code === 58 ? 'Medical Transport' : 'Gov / SAR' };
  }
  if (name && MIL_GOV_NAME_RE.test(name)) {
    return { vesselClass: 'mil_gov', heuristic: true, label: 'Mil / Gov / CG (Name)' };
  }
  // Known USCG/USN coastal station / auxiliary MMSI prefixes (marked conservatively as heuristic)
  if (/^(366999|369970)/.test(mmsi)) {
    return { vesselClass: 'mil_gov', heuristic: true, label: 'US Gov / CG (MMSI)' };
  }

  // Private / Pleasure / Sailing / Research / Fishing
  if (code === 36 || code === 37) {
    return { vesselClass: 'private', heuristic: false, label: code === 36 ? 'Sailing' : 'Pleasure Craft' };
  }
  if (code === 30) {
    return { vesselClass: 'private', heuristic: false, label: 'Fishing' };
  }
  if (code === 34) {
    return { vesselClass: 'private', heuristic: false, label: 'Diving Ops' };
  }
  if (name && PRIVATE_RESEARCH_NAME_RE.test(name)) {
    return { vesselClass: 'private', heuristic: true, label: 'Research / Private (Name)' };
  }

  // Commercial (SOLAS ≥300 GT mandated: cargo 70-79, tanker 80-89, passenger 60-69, HSC 40-49, WIG 20-29, tug/pilot/dredge/work)
  if (hasCode) {
    if (code >= 70 && code <= 79) return { vesselClass: 'commercial', heuristic: false, label: 'Cargo / Container' };
    if (code >= 80 && code <= 89) return { vesselClass: 'commercial', heuristic: false, label: 'Tanker' };
    if (code >= 60 && code <= 69) return { vesselClass: 'commercial', heuristic: false, label: 'Passenger / Ferry' };
    if (code >= 40 && code <= 49) return { vesselClass: 'commercial', heuristic: false, label: 'High-Speed Craft' };
    if (code >= 20 && code <= 29) return { vesselClass: 'commercial', heuristic: false, label: 'WIG / Commercial' };
    if ([31, 32, 33, 50, 52, 53, 54, 59].includes(code)) {
      const workMap = { 31: 'Towing', 32: 'Towing (Large)', 33: 'Dredging', 50: 'Pilot Vessel', 52: 'Tug', 53: 'Port Tender', 54: 'Anti-Pollution', 59: 'Special Craft' };
      return { vesselClass: 'commercial', heuristic: false, label: workMap[code] || 'Commercial' };
    }
    if (code >= 90 && code <= 99) return { vesselClass: 'commercial', heuristic: false, label: 'Other Commercial' };
  }

  return { vesselClass: 'unknown', heuristic: false, label: 'Unclassified' };
}

export function echelonTagForVessel(v) {
  if (v.vesselClass === 'mil_gov') return 'OPS';
  if (v.vesselClass === 'commercial') return 'STRAT';
  return 'GND';
}

export function formatSeenAge(seenIso, nowMs = Date.now()) {
  if (!seenIso) return '—';
  const ts = Date.parse(seenIso);
  if (!Number.isFinite(ts)) return String(seenIso);
  const sec = Math.max(0, Math.round((nowMs - ts) / 1000));
  if (sec < 60) return `${sec}s ago`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 48) return `${hr}h ago`;
  return `${Math.round(hr / 24)}d ago`;
}

export function parseOpenWatersGeoJson(data) {
  if (!data || typeof data !== 'object') {
    return { vessels: [], truncated: false, attribution: '' };
  }
  const features = Array.isArray(data.features) ? data.features : [];
  const vessels = [];
  for (const f of features) {
    if (!f || f.type !== 'Feature') continue;
    const geom = f.geometry;
    if (!geom || geom.type !== 'Point' || !Array.isArray(geom.coordinates) || geom.coordinates.length < 2) continue;
    const lon = Number(geom.coordinates[0]);
    const lat = Number(geom.coordinates[1]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const p = f.properties && typeof f.properties === 'object' ? f.properties : {};
    const mmsi = String(p.mmsi ?? f.id ?? '').trim();
    const name = String(p.name || '').trim() || (mmsi ? `MMSI ${mmsi}` : 'UNKNOWN VESSEL');
    const cls = classifyVessel({ ...p, mmsi, name });
    const cog = Number.isFinite(Number(p.cog)) && Number(p.cog) < 360 ? Number(p.cog) : null;
    const heading = Number.isFinite(Number(p.heading)) && Number(p.heading) < 360 ? Number(p.heading) : null;
    const sog = Number.isFinite(Number(p.sog)) && Number(p.sog) < 102 ? Number(p.sog) : null;
    vessels.push({
      mmsi,
      imo: p.imo ? String(p.imo).trim() : '',
      callsign: p.callsign ? String(p.callsign).trim() : '',
      name,
      lat,
      lon,
      sog,
      cog,
      heading,
      rotCourse: heading !== null ? heading : (cog !== null ? cog : null),
      typeCode: Number.isFinite(Number(p.type)) ? Number(p.type) : null,
      typeLabel: cls.label,
      vesselClass: cls.vesselClass,
      heuristic: cls.heuristic,
      flag: p.flag ? String(p.flag).trim() : (p.country ? String(p.country).trim() : ''),
      destination: p.destination ? String(p.destination).trim() : '',
      eta: p.eta ? String(p.eta).trim() : '',
      navStatus: p.nav_status !== undefined && p.nav_status !== null ? String(p.nav_status) : '',
      seen: p.seen ? String(p.seen) : (p.time ? String(p.time) : ''),
      source: p.source ? String(p.source) : 'openwaters.io',
      echelonBadge: echelonTagForVessel({ vesselClass: cls.vesselClass }),
    });
  }
  const attr = data.attribution && typeof data.attribution === 'object'
    ? Object.values(data.attribution).join(' · ')
    : (typeof data.attribution === 'string' ? data.attribution : 'Open Waters AIS (openwaters.io)');
  return {
    vessels,
    truncated: Boolean(data.truncated),
    attribution: attr,
  };
}

function resolveEffectiveProxy() {
  const manual = (mmState.proxyUrl || '').trim();
  if (manual) return { url: manual, key: '', source: 'session' };
  const cfgUrl = String(lsGet(STORAGE_KEYS.gasUrl, '') || '').trim();
  if (cfgUrl) {
    const cfgKey = String(lsGet(STORAGE_KEYS.gasKey, '') || '').trim();
    return { url: cfgUrl, key: cfgKey, source: 'cfg' };
  }
  return { url: '', key: '', source: 'none' };
}

function buildOpenWatersUrl(bbox) {
  const bboxParam = bbox.map(v => v.toFixed(4)).join(',');
  return `${OPEN_WATERS_VESSELS_URL}?bbox=${encodeURIComponent(bboxParam)}&max_age=${encodeURIComponent(DEFAULT_MAX_AGE)}&kind=vessel`;
}

function buildProxyRequestUrl(proxy, bbox) {
  const rawUrl = proxy.url.trim();
  const bboxStr = bbox.map(v => v.toFixed(4)).join(',');
  if (rawUrl.includes('{bbox}')) {
    return rawUrl.replace(/\{bbox\}/g, encodeURIComponent(bboxStr));
  }
  const sep = rawUrl.includes('?') ? '&' : '?';
  const keyPart = proxy.key && !/[?&]key=/i.test(rawUrl) ? `&key=${encodeURIComponent(proxy.key)}` : '';
  const isAppsScript = /script\.google\.com|script\.googleusercontent\.com/i.test(rawUrl) || /[?&]action=/i.test(rawUrl);
  if (isAppsScript) {
    const actionPart = /[?&]action=/i.test(rawUrl) ? '' : 'action=aisVessels&';
    return `${rawUrl}${sep}${actionPart}bbox=${encodeURIComponent(bboxStr)}&max_age=${encodeURIComponent(DEFAULT_MAX_AGE)}${keyPart}`;
  }
  return `${rawUrl}${sep}bbox=${encodeURIComponent(bboxStr)}&max_age=${encodeURIComponent(DEFAULT_MAX_AGE)}${keyPart}`;
}

export function getFilteredVessels() {
  if (mmState.filterClass === 'all') return mmState.vessels;
  return mmState.vessels.filter(v => v.vesselClass === mmState.filterClass);
}

export function getMaritimeCounts() {
  const counts = { all: mmState.vessels.length, commercial: 0, private: 0, mil_gov: 0, unknown: 0 };
  for (const v of mmState.vessels) {
    if (counts[v.vesselClass] !== undefined) counts[v.vesselClass] += 1;
    else counts.unknown += 1;
  }
  return counts;
}

export function getMaritimeLayerSnapshot() {
  const proxy = resolveEffectiveProxy();
  return {
    active: mmState.active,
    presetId: mmState.presetId,
    sectorLabel: mmState.sectorLabel,
    lat: mmState.lat,
    lon: mmState.lon,
    bbox: [...mmState.bbox],
    filterClass: mmState.filterClass,
    vessels: mmState.vessels,
    filtered: getFilteredVessels(),
    counts: getMaritimeCounts(),
    truncated: mmState.truncated,
    attribution: mmState.attribution,
    sourceLabel: mmState.sourceLabel,
    loading: mmState.loading,
    error: mmState.error,
    errorKind: mmState.errorKind,
    retryAfterSec: mmState.retryAfterSec,
    lastFetchUtc: mmState.lastFetchUtc,
    hasProxy: Boolean(proxy.url),
    proxySource: proxy.source,
  };
}

export function setMaritimeFilter(cls) {
  const valid = ['all', 'commercial', 'private', 'mil_gov', 'unknown'];
  if (!valid.includes(cls)) return;
  mmState.filterClass = cls;
  notifyChange({ fromFilter: true });
}

export function stopMaritimeMonitor() {
  mmState.active = false;
  if (mmState.abortCtrl) {
    try { mmState.abortCtrl.abort(); } catch (_) {}
    mmState.abortCtrl = null;
  }
}

export async function fetchMaritimeData({ bbox = null, label = '', force = false } = {}) {
  const targetBbox = bbox
    ? clampBbox(bbox[0], bbox[1], bbox[2], bbox[3])
    : clampBbox(mmState.bbox[0], mmState.bbox[1], mmState.bbox[2], mmState.bbox[3]);
  mmState.bbox = targetBbox;
  mmState.lat = Number(((targetBbox[0] + targetBbox[2]) / 2).toFixed(4));
  mmState.lon = Number(((targetBbox[1] + targetBbox[3]) / 2).toFixed(4));
  if (label) mmState.sectorLabel = label;

  const qKey = targetBbox.map(n => n.toFixed(2)).join(',');
  if (!force && mmState.lastQueryKey === qKey && mmState.lastFetchMs && (Date.now() - mmState.lastFetchMs < 20000)) {
    return;
  }

  if (mmState.abortCtrl) {
    try { mmState.abortCtrl.abort(); } catch (_) {}
  }
  const runCtrl = new AbortController();
  mmState.abortCtrl = runCtrl;

  mmState.active = true;
  mmState.loading = true;
  mmState.error = '';
  mmState.errorKind = '';
  mmState.retryAfterSec = 0;
  mmState.lastQueryKey = qKey;
  notifyChange({ fromFetchStart: true });

  const proxy = resolveEffectiveProxy();
  const candidates = [];
  if (proxy.source === 'session' && proxy.url) {
    candidates.push({
      url: buildProxyRequestUrl(proxy, targetBbox),
      label: 'Session proxy → Open Waters',
      isProxy: true,
    });
    candidates.push({
      url: buildOpenWatersUrl(targetBbox),
      label: 'ais.openwaters.io (direct)',
      isProxy: false,
    });
  } else {
    // Open Waters supports browser CORS directly; fall back to Cfg Apps Script proxy if direct fails
    candidates.push({
      url: buildOpenWatersUrl(targetBbox),
      label: 'ais.openwaters.io (direct)',
      isProxy: false,
    });
    if (proxy.url) {
      candidates.push({
        url: buildProxyRequestUrl(proxy, targetBbox),
        label: 'GTRAX Cfg proxy → Open Waters',
        isProxy: true,
      });
    }
  }

  let succeeded = false;
  let lastErrKind = '';
  let lastErrMsg = '';

  try {
    for (const cand of candidates) {
      const candCtrl = new AbortController();
      const onRunAbort = () => candCtrl.abort();
      runCtrl.signal.addEventListener('abort', onRunAbort, { once: true });
      const timeoutId = setTimeout(() => { try { candCtrl.abort(); } catch (_) {} }, cand.isProxy ? 20000 : 12000);
      try {
        const resp = await fetch(cand.url, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: candCtrl.signal,
        });
        if (resp.status === 429) {
          const ra = parseInt(resp.headers.get('Retry-After') || '30', 10);
          mmState.retryAfterSec = Number.isFinite(ra) && ra > 0 ? ra : 30;
          lastErrKind = 'rate_limited';
          lastErrMsg = `Open Waters AIS rate limit reached (429). Wait ~${mmState.retryAfterSec}s before retrying.`;
          continue;
        }
        if (!resp.ok) {
          if (!cand.isProxy && (resp.status === 403 || resp.status === 401)) {
            lastErrKind = 'cors_needs_proxy';
            lastErrMsg = `Direct browser fetch refused (HTTP ${resp.status}). Connect an optional AIS/Apps Script proxy URL below or use the live reference links.`;
          } else {
            lastErrKind = cand.isProxy ? 'proxy_error' : 'cors_needs_proxy';
            lastErrMsg = `AIS feed (${cand.label}) returned HTTP ${resp.status}.`;
          }
          continue;
        }
        const payload = await resp.json();
        if (payload && payload.error && !Array.isArray(payload.features)) {
          lastErrKind = 'proxy_error';
          lastErrMsg = `Proxy reported: ${String(payload.error).slice(0, 140)}`;
          continue;
        }
        if (runCtrl.signal.aborted) return;
        const parsed = parseOpenWatersGeoJson(payload);
        mmState.vessels = parsed.vessels;
        mmState.truncated = parsed.truncated;
        mmState.attribution = parsed.attribution || 'Open Waters AIS (https://openwaters.io/ais/)';
        mmState.sourceLabel = cand.label;
        const now = new Date();
        mmState.lastFetchMs = now.getTime();
        mmState.lastFetchUtc = `${String(now.getUTCHours()).padStart(2, '0')}:${String(now.getUTCMinutes()).padStart(2, '0')}:${String(now.getUTCSeconds()).padStart(2, '0')}Z`;
        succeeded = true;
        break;
      } catch (err) {
        if (runCtrl.signal.aborted) return; // Superseded by a newer pan/zoom fetch
        if (cand.isProxy) {
          lastErrKind = 'proxy_error';
          lastErrMsg = `Proxy AIS fetch failed (${err?.message || 'network error'}). Confirm your proxy supports action=aisVessels&bbox=...`;
        } else {
          lastErrKind = 'cors_needs_proxy';
          lastErrMsg = `Direct AIS fetch failed (${err?.message || 'CORS/network'}). Paste an optional proxy URL below, or open MarineTraffic / VesselFinder directly.`;
        }
      } finally {
        clearTimeout(timeoutId);
        runCtrl.signal.removeEventListener('abort', onRunAbort);
      }
    }
    if (!succeeded && !runCtrl.signal.aborted) {
      mmState.errorKind = lastErrKind || 'cors_needs_proxy';
      mmState.error = lastErrMsg || 'Unable to load Open Waters AIS vessels.';
    }
  } finally {
    if (mmState.abortCtrl === runCtrl) {
      mmState.abortCtrl = null;
      mmState.loading = false;
      notifyChange({ fromFetchEnd: true });
    }
  }
}

export function syncMaritimeToViewport(bounds, { label = 'Observed Map Area', force = false } = {}) {
  if (!bounds || typeof bounds.getSouth !== 'function') return;
  const clamped = clampBbox(bounds.getSouth(), bounds.getWest(), bounds.getNorth(), bounds.getEast());
  mmState.presetId = 'custom_view';
  fetchMaritimeData({ bbox: clamped, label, force });
}

export function renderMaritimeMonitor({ hostId = 'maritime-monitor-root', onSelectPreset = null, onUseCurrentView = null } = {}) {
  const host = document.getElementById(hostId);
  if (!host) return;
  const snap = getMaritimeLayerSnapshot();
  const counts = snap.counts;
  const latStr = snap.lat.toFixed(2);
  const lonStr = snap.lon.toFixed(2);
  const mtUrl = `https://www.marinetraffic.com/en/ais/home/centerx:${lonStr}/centery:${latStr}/zoom:9`;
  const vfUrl = `https://www.vesselfinder.com/?lat=${latStr}&lon=${lonStr}&zoom=9`;

  const filterBtn = (key, label, dotCol, cnt) => {
    const active = snap.filterClass === key;
    return `<button type="button" data-mm-filter="${key}" class="px-2 py-0.5 border text-[9px] font-mono uppercase transition ${active ? 'border-[#5D7F9E] bg-[#161E29] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}"><span class="inline-block w-1.5 h-1.5 rounded-full mr-1 align-middle" style="background:${dotCol};"></span>${esc(label)} (${cnt})</button>`;
  };

  host.innerHTML = `
    <div id="maritime-monitor-panel" class="bg-[#0A0B0F] border-t border-[#1E1E24] p-3 space-y-2.5">
      <!-- Header & Honest AIS Caveat Banner -->
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-[10px] font-mono font-semibold uppercase tracking-wider text-[#4aa3ff]">Maritime (AIS) Monitor</span>
          <span class="px-1.5 py-0.5 border border-[#C2994A]/70 bg-[#1B1508] text-[9px] font-mono uppercase text-[#E6C987]">AIS-REPORTED ONLY · ABSENCE ≠ CLEAR</span>
          <span class="text-[9px] font-mono text-[#5E5E68]">Open Waters AIS (<code>ais.openwaters.io/v1/vessels</code> · no token required)</span>
        </div>
        <div class="flex flex-wrap items-center gap-1.5 text-[9px] font-mono">
          <span class="text-[#8E8E98]">${snap.loading ? 'SYNCING…' : (snap.lastFetchUtc ? `${snap.filtered.length}/${snap.vessels.length} vessels · ${esc(snap.lastFetchUtc)}` : 'READY')}</span>
          <button type="button" id="mm-refresh-btn" class="px-2 py-0.5 border border-[#5D7F9E] bg-[#101822] text-[#A9B4DF] hover:text-[#E8E8EC]">Refresh AIS</button>
          <a href="${esc(mtUrl)}" target="_blank" rel="noopener noreferrer" class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[#5D7F9E] hover:text-[#E8E8EC]">MarineTraffic ↗</a>
          <a href="${esc(vfUrl)}" target="_blank" rel="noopener noreferrer" class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[#5D7F9E] hover:text-[#E8E8EC]">VesselFinder ↗</a>
        </div>
      </div>

      <!-- Caveat Notice -->
      <div class="px-2.5 py-1.5 border border-[#2A2A32] bg-[#08080A] text-[9px] font-mono text-[#8E8E98] leading-relaxed">
        <strong class="text-[#E6C987]">Coverage &amp; Integrity Caveat:</strong> Free AIS feeds are primarily <strong>terrestrial (~20–40 nm offshore)</strong>; open-ocean satellite AIS is paid. Naval, coast-guard, and sanctioned/illicit vessels frequently operate <strong>AIS-dark</strong> or spoof positions. Always treat empty ocean cells as unverified, never clear.
      </div>

      <!-- Theater Presets & Class Filters -->
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-1">
          <span class="text-[9px] font-mono uppercase text-[#5E5E68] mr-1">Theaters:</span>
          ${MARITIME_PRESETS.map(p => `<button type="button" data-mm-preset="${p.id}" class="px-2 py-0.5 border text-[9px] font-mono transition ${snap.presetId === p.id ? 'border-[#4aa3ff] bg-[#0E1824] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}">${esc(p.label)}</button>`).join('')}
          <button type="button" id="mm-current-view-btn" class="px-2 py-0.5 border border-[#2F7D57] bg-[#102019] text-[9px] font-mono text-[#54A47D] hover:text-[#E8E8EC]">Current Map View</button>
        </div>
        <div class="flex flex-wrap items-center gap-1">
          ${filterBtn('all', 'All', '#E8E8EC', counts.all)}
          ${filterBtn('commercial', 'Commercial', '#43d98a', counts.commercial)}
          ${filterBtn('private', 'Private / Research', '#38bdf8', counts.private)}
          ${filterBtn('mil_gov', 'Mil / Gov / CG', '#4aa3ff', counts.mil_gov)}
          ${counts.unknown > 0 ? filterBtn('unknown', 'Unknown', '#f5c542', counts.unknown) : ''}
        </div>
      </div>

      <!-- Optional Proxy Input -->
      <div class="flex flex-wrap items-center gap-2 text-[9px] font-mono">
        <span class="text-[#5E5E68] uppercase">Optional AIS Proxy:</span>
        <input id="mm-proxy-input" type="url" value="${esc(mmState.proxyUrl)}" placeholder="${snap.proxySource === 'cfg' ? 'Using GTRAX Cfg proxy (action=aisVessels) — override here if needed' : 'Optional: paste Apps Script /exec or CORS proxy URL if browser blocks Open Waters'}" class="flex-1 min-w-[220px] max-w-lg px-2 py-0.5 bg-[#08080A] border border-[#2A2A32] text-[10px] font-mono text-[#E8E8EC]" />
        <button type="button" id="mm-apply-proxy-btn" class="px-2 py-0.5 border border-[#5D7F9E] bg-[#101822] text-[#A9B4DF] hover:text-[#E8E8EC]">Apply &amp; Fetch</button>
        ${snap.truncated ? `<span class="text-[#E6C987]">Truncated at API cap — zoom in for full list</span>` : ''}
      </div>

      <!-- Status / Error -->
      ${snap.error ? `
        <div class="px-2.5 py-1.5 border ${snap.errorKind === 'rate_limited' ? 'border-[#9E7A38] bg-[#1F170A] text-[#E6C987]' : 'border-[#5D7F9E] bg-[#0D131B] text-[#C7D4E5]'} text-[10px] font-mono flex flex-wrap items-center justify-between gap-2">
          <span>${esc(snap.error)}</span>
          <button type="button" id="mm-err-retry-btn" class="px-2 py-0.5 border border-[#5D7F9E] bg-[#101822] text-[#E8E8EC] text-[9px]">Retry ↻</button>
        </div>
      ` : ''}

      <!-- Attribution -->
      <div class="flex flex-wrap items-center justify-between gap-2 text-[9px] font-mono text-[#5E5E68]">
        <span>BBox: ${snap.bbox.map(n => n.toFixed(2)).join(', ')} (${esc(snap.sectorLabel)}) · Source: ${esc(snap.sourceLabel || 'Open Waters AIS')}</span>
        <span>${esc(snap.attribution || 'Data: Open Waters AIS (openwaters.io/ais/)')}</span>
      </div>
    </div>
  `;

  host.querySelectorAll('[data-mm-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      const p = MARITIME_PRESETS.find(x => x.id === btn.dataset.mmPreset);
      if (!p) return;
      mmState.presetId = p.id;
      mmState.sectorLabel = p.label;
      if (typeof onSelectPreset === 'function') onSelectPreset(p);
      fetchMaritimeData({ bbox: p.bbox, label: p.label, force: true });
    });
  });

  host.querySelectorAll('[data-mm-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      setMaritimeFilter(btn.dataset.mmFilter);
    });
  });

  document.getElementById('mm-current-view-btn')?.addEventListener('click', () => {
    if (typeof onUseCurrentView === 'function') onUseCurrentView();
    else fetchMaritimeData({ force: true });
  });

  document.getElementById('mm-refresh-btn')?.addEventListener('click', () => {
    fetchMaritimeData({ force: true });
  });

  document.getElementById('mm-err-retry-btn')?.addEventListener('click', () => {
    fetchMaritimeData({ force: true });
  });

  document.getElementById('mm-proxy-input')?.addEventListener('input', e => {
    mmState.proxyUrl = e.target.value;
  });

  document.getElementById('mm-apply-proxy-btn')?.addEventListener('click', () => {
    const inp = document.getElementById('mm-proxy-input');
    mmState.proxyUrl = String(inp?.value || mmState.proxyUrl || '').trim();
    if (mmState.proxyUrl) showToast('Session AIS proxy set — querying Open Waters…', 'info');
    fetchMaritimeData({ force: true });
  });
}
