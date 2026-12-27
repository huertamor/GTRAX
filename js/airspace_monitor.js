// GTRAX v2.43 — Overhead Airspace Monitor (Strictly Unclassified, Ephemeral, OPSEC-Safe)
// Zero localStorage, zero sessionStorage, zero cookies, zero writes to snapshot.json or GitHub.
import { esc } from './utils.js?v=2.43';

const PRESETS = [
  { id: 'la_basin', label: 'LA Basin / South Bay', sub: 'LAX–KHHR Sector', lat: 33.92, lon: -118.35, dist: 25 },
  { id: 'dc', label: 'Washington DC', sub: 'NCR / DCA–IAD Sector', lat: 38.90, lon: -77.04, dist: 30 },
  { id: 'norfolk', label: 'Norfolk / Hampton Roads', sub: 'NGU–ORF Sector', lat: 36.94, lon: -76.30, dist: 35 },
  { id: 'san_diego', label: 'San Diego', sub: 'SAN–NZY Sector', lat: 32.72, lon: -117.16, dist: 30 },
];

const COMMERCIAL_PREFIX_RE = /^(AAL|UAL|DAL|SWA|ASA|JBU|FFT|NKS|SKW|FDX|UPS|VRD|AFR|BAW|DLH|QFA|ANA|JAL|CAL|EVA|ACA|AMX|ASH|AWI|CPA|CSN|ENY|HAL|JIA|KAL|KLM|MXA|QTR|RPA|SCX|SIA|UAE|VOI|WJA)\d/i;
const MIL_GOV_PREFIX_RE = /^(RCH|REACH|SAM|EXEC|AF1|AF2|NAVY|ARMY|USAF|USMC|CG\d|USCG|PAT|BOXER|SPAR|KNIFE|VIPER|DUKE|TOPCAT|KING|JOLLY|DOOM|TEAL|MOOSE|SHELL|GOLD|BLUE|BISON|HAVOC|REAPER|GHOST|VENUS|IRON|STEEL|HAWK|EAGLE|FALCON|VALOR|TITAN|HOMER|FORTE|NOBLE|SENTRY|MAGMA|ROCCO|PACK|SNOOP|SHARK|COBRA|BOLT|SABER|BAMA|CONVOY|JANET)/i;
const EMERGENCY_SQUAWKS = new Set(['7500', '7600', '7700']);

const FA_FEEDS = [
  { label: 'FAA NAS Status', url: 'https://nasstatus.faa.gov/' },
  { label: 'FAA TFR Map', url: 'https://tfr.faa.gov/' },
  { label: 'FAA NOTAMs', url: 'https://notams.aim.faa.gov/' },
];

const PUBLIC_SAFETY_FEEDS = [
  { label: 'CHP Incidents', url: 'https://cad.chp.ca.gov/' },
  { label: 'Caltrans QuickMap', url: 'https://quickmap.dot.ca.gov/' },
  { label: 'Hawthorne PD', url: 'https://www.hawthornepd.org/' },
  { label: 'LASD Nixle', url: 'https://local.nixle.com/lasd----hq-newsroom-shb-los-angeles-county-sheriff/' },
  { label: 'NotifyLA', url: 'https://emergency.lacity.gov/notifyla' },
  { label: 'Alert LA County', url: 'https://alert.lacounty.gov/' },
];

// Strictly in-memory session state (cleared on page refresh)
const amState = {
  expanded: false,
  presetId: 'la_basin',
  lat: 33.92,
  lon: -118.35,
  dist: 25,
  proxyUrl: '',
  filter: 'all', // 'all' | 'mil' | 'low' | 'slow' | 'squawk'
  hideCommercial: true,
  autoRefresh: false,
  timerId: null,
  loading: false,
  error: '',
  sourceNote: '',
  lastFetchUtc: '',
  aircraft: [],
};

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
  const distNm = haversineNm(amState.lat, amState.lon, Number(raw.lat), Number(raw.lon));
  return {
    hex,
    callsign: callsign || hex || 'UNKN',
    reg: reg || '—',
    type,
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

function getFilteredAircraft() {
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

function clearAutoTimer() {
  if (amState.timerId) {
    clearInterval(amState.timerId);
    amState.timerId = null;
  }
}

function syncAutoTimer() {
  clearAutoTimer();
  if (amState.autoRefresh && amState.expanded) {
    amState.timerId = setInterval(() => {
      if (!document.hidden) fetchAirspaceData();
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

export async function fetchAirspaceData() {
  const lat = Number(amState.lat);
  const lon = Number(amState.lon);
  const dist = Math.min(100, Math.max(5, Math.round(Number(amState.dist) || 25)));
  amState.dist = dist;

  if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) {
    amState.error = 'Invalid coordinates: enter latitude (-90 to 90) and longitude (-180 to 180).';
    renderAirspaceMonitor();
    return;
  }

  amState.loading = true;
  amState.error = '';
  renderAirspaceMonitor();

  const proxyBase = (amState.proxyUrl || '').trim();
  const targetUrl = proxyBase
    ? `${proxyBase}${proxyBase.includes('?') ? '&' : '?'}action=adsbPoint&lat=${encodeURIComponent(lat.toFixed(4))}&lon=${encodeURIComponent(lon.toFixed(4))}&dist=${encodeURIComponent(dist)}`
    : `https://api.adsb.fi/v2/point/${encodeURIComponent(lat.toFixed(4))}/${encodeURIComponent(lon.toFixed(4))}/${encodeURIComponent(dist)}`;

  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), 12000);
  try {
    const resp = await fetch(targetUrl, { signal: ctrl.signal, cache: 'no-store' });
    if (!resp.ok) throw new Error(`HTTP ${resp.status} from ${proxyBase ? 'proxy' : 'api.adsb.fi'}`);
    const payload = await resp.json();
    if (payload?.error) throw new Error(String(payload.error));
    const list = Array.isArray(payload?.ac) ? payload.ac : (Array.isArray(payload?.aircraft) ? payload.aircraft : []);
    amState.aircraft = list.map(normalizeAircraft);
    amState.sourceNote = proxyBase ? 'Via user Apps Script proxy' : 'Direct api.adsb.fi v2 feed';
    amState.lastFetchUtc = new Date().toISOString().slice(11, 19) + 'Z';
  } catch (err) {
    const msg = err?.name === 'AbortError' ? 'Request timed out (12s).' : (err?.message || String(err));
    amState.error = `Live fetch unavailable (${msg}). Public browsers can hit CORS or rate limits — use the optional Apps Script proxy URL or 1-click external viewers below.`;
  } finally {
    clearTimeout(timeout);
    amState.loading = false;
    renderAirspaceMonitor();
  }
}

export function renderAirspaceMonitor() {
  const host = document.getElementById('airspace-monitor-root');
  if (!host) return;

  const activePreset = PRESETS.find(p => p.id === amState.presetId);
  const viewerLinks = buildExternalViewerLinks();
  const totalCount = amState.aircraft.length;
  const milCount = amState.aircraft.filter(a => a.isMil).length;
  const sqkCount = amState.aircraft.filter(a => a.isSquawkAlert).length;
  const filtered = getFilteredAircraft();

  host.innerHTML = `
    <div id="airspace-monitor-panel" class="bg-[#0D0D10] border border-[#1E1E24]">
      <div class="px-3 py-2 flex flex-wrap items-center justify-between gap-2 bg-[#08080A] border-b border-[#1E1E24]">
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-[10px] font-mono uppercase tracking-[0.12em] text-[#E8E8EC] font-semibold">Overhead Airspace Monitor</span>
          <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[9px] font-mono text-[#8E8E98]">${esc(activePreset ? activePreset.label : 'Custom Sector')} · ${amState.lat.toFixed(2)}, ${amState.lon.toFixed(2)} · ${amState.dist} nm</span>
          ${totalCount ? `<span class="px-1.5 py-0.5 border border-[#2F7D57]/60 bg-[#102019] text-[9px] font-mono text-[#54A47D]">${totalCount} AC${milCount ? ` · ${milCount} MIL` : ''}${sqkCount ? ` · ${sqkCount} SQK` : ''}</span>` : ''}
          ${amState.lastFetchUtc ? `<span class="text-[9px] font-mono text-[#5E5E68]">UPD ${esc(amState.lastFetchUtc)}</span>` : ''}
        </div>
        <div class="flex items-center gap-1.5">
          ${viewerLinks.map(v => `<a href="${esc(v.url)}" target="_blank" rel="noopener noreferrer" class="px-2 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[9px] font-mono text-[#5D7F9E] hover:text-[#E8E8EC] hover:border-[#5D7F9E]">${esc(v.label)}</a>`).join('')}
          <button type="button" id="am-toggle-btn" class="px-2.5 py-0.5 border border-[#5D7F9E]/60 bg-[#1B1D29] text-[9px] font-mono uppercase tracking-wider text-[#A9B4DF] hover:text-[#E8E8EC]">${amState.expanded ? 'Collapse' : 'Expand Live ADS-B'}</button>
        </div>
      </div>

      ${!amState.expanded ? `
        <div class="px-3 py-1.5 space-y-1.5 text-[10px]">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-1">
              ${PRESETS.map(p => `<button type="button" data-am-preset="${p.id}" class="px-2 py-0.5 border text-[9px] font-mono transition ${amState.presetId === p.id ? 'border-[#5D7F9E] bg-[#1B1D29] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}">${esc(p.label)}</button>`).join('')}
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[9px] text-[#5E5E68]">
              <span>FAA Primary:</span>
              ${FA_FEEDS.map(f => `<a href="${esc(f.url)}" target="_blank" rel="noopener noreferrer" class="text-[#8E8E98] hover:text-[#E8E8EC] underline">${esc(f.label)}</a>`).join('')}
            </div>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#1E1E24] font-mono text-[9px]">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-[#54A47D] uppercase tracking-wider">Public-Safety Advisories:</span>
              ${PUBLIC_SAFETY_FEEDS.map(f => `<a href="${esc(f.url)}" target="_blank" rel="noopener noreferrer" class="text-[#C7C7CF] hover:text-[#E8E8EC] underline">${esc(f.label)}</a>`).join('')}
            </div>
            <span class="text-[#5E5E68]">Official agency alerts only — ADS-B shows public transponders only, not non-public LE ops</span>
          </div>
        </div>
      ` : `
        <div class="p-3 space-y-2.5">
          <!-- Presets + Custom Ephemeral Coordinates -->
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-1">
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

          <!-- Optional Proxy + FAA Feeds -->
          <div class="flex flex-wrap items-center justify-between gap-2 text-[10px]">
            <div class="flex flex-wrap items-center gap-1.5 flex-1 min-w-[260px]">
              <span class="font-mono text-[#5E5E68]">Proxy URL (opt):</span>
              <input id="am-proxy-input" type="url" value="${esc(amState.proxyUrl)}" placeholder="Apps Script Web App URL (session-only, never saved)" class="flex-1 max-w-md px-2 py-0.5 bg-[#08080A] border border-[#2A2A32] text-[10px] font-mono text-[#E8E8EC]" />
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[9px]">
              <span class="text-[#5E5E68]">FAA Feeds:</span>
              ${FA_FEEDS.map(f => `<a href="${esc(f.url)}" target="_blank" rel="noopener noreferrer" class="text-[#5D7F9E] hover:text-[#E8E8EC] underline">${esc(f.label)}</a>`).join('')}
            </div>
          </div>

          <!-- Official Public-Safety Advisories Quick-Link Row -->
          <div class="flex flex-wrap items-center justify-between gap-2 bg-[#08080A] border border-[#1E1E24] px-2.5 py-1.5 text-[10px] font-mono">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-[9px] uppercase tracking-wider text-[#54A47D] font-semibold">Official Public-Safety Advisories:</span>
              ${PUBLIC_SAFETY_FEEDS.map(f => `<a href="${esc(f.url)}" target="_blank" rel="noopener noreferrer" class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[9px] text-[#C7C7CF] hover:text-[#E8E8EC] hover:border-[#5D7F9E]">${esc(f.label)} ↗</a>`).join('')}
            </div>
            <span class="text-[9px] text-[#8E8E98]">Road closures, perimeters &amp; shelter-in-place orders</span>
          </div>

          <!-- Noise Filters -->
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
          <div class="overflow-x-auto max-h-72 overflow-y-auto thin-scroll border border-[#1E1E24]">
            <table class="w-full text-left text-[11px]">
              <thead class="sticky top-0 bg-[#08080A] border-b border-[#1E1E24]">
                <tr class="font-mono text-[9px] uppercase text-[#8E8E98]">
                  <th class="py-1.5 px-2">Callsign / Reg / Hex</th>
                  <th class="py-1.5 px-2">Type</th>
                  <th class="py-1.5 px-2 text-right">Alt (ft)</th>
                  <th class="py-1.5 px-2 text-right">Spd (kt)</th>
                  <th class="py-1.5 px-2 text-right">Hdg</th>
                  <th class="py-1.5 px-2">Squawk</th>
                  <th class="py-1.5 px-2 text-right">Dist (nm)</th>
                  <th class="py-1.5 px-2">Flags</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#1E1E24]">
                ${filtered.length ? filtered.slice(0, 120).map(ac => `
                  <tr class="hover:bg-[#121216] ${ac.isSquawkAlert ? 'bg-[#1A0D10]' : (ac.isMil ? 'bg-[#131924]' : '')}">
                    <td class="py-1 px-2 font-mono whitespace-nowrap">
                      <span class="text-[#E8E8EC] font-semibold">${esc(ac.callsign)}</span>
                      <span class="text-[#5E5E68] text-[10px] ml-1">${esc(ac.reg)} · ${esc(ac.hex)}</span>
                    </td>
                    <td class="py-1 px-2 font-mono text-[10px] text-[#8E8E98] whitespace-nowrap">${esc(ac.type)}</td>
                    <td class="py-1 px-2 font-mono tabular-nums text-right text-[#E8E8EC]">${esc(ac.altLabel)}</td>
                    <td class="py-1 px-2 font-mono tabular-nums text-right text-[#C7C7CF]">${ac.gsKt !== null ? ac.gsKt : '—'}</td>
                    <td class="py-1 px-2 font-mono tabular-nums text-right text-[#8E8E98]">${ac.track !== null ? `${ac.track}°` : '—'}</td>
                    <td class="py-1 px-2 font-mono tabular-nums ${ac.isSquawkAlert ? 'text-[#E37A80] font-semibold' : 'text-[#8E8E98]'}">${esc(ac.squawk)}</td>
                    <td class="py-1 px-2 font-mono tabular-nums text-right text-[#8E8E98]">${ac.distNm !== null ? ac.distNm.toFixed(1) : '—'}</td>
                    <td class="py-1 px-2 whitespace-nowrap">
                      ${ac.isSquawkAlert ? '<span class="px-1 py-0.2 border border-[#9E3A41] bg-[#1A0D10] text-[9px] font-mono text-[#E37A80] mr-1">SQK</span>' : ''}
                      ${ac.isMil ? '<span class="px-1 py-0.2 border border-[#5D7F9E] bg-[#1B1D29] text-[9px] font-mono text-[#A9B4DF] mr-1">MIL</span>' : ''}
                      ${ac.isLow ? '<span class="px-1 py-0.2 border border-[#9E7A38] bg-[#221B10] text-[9px] font-mono text-[#C2994A] mr-1">LOW</span>' : ''}
                      ${ac.isSlow ? '<span class="px-1 py-0.2 border border-[#2A2A32] bg-[#0D0D10] text-[9px] font-mono text-[#8E8E98]">SLOW</span>' : ''}
                    </td>
                  </tr>
                `).join('') : `
                  <tr><td colspan="8" class="py-4 px-3 text-center text-[10px] font-mono text-[#5E5E68]">${amState.loading ? 'Querying public ADS-B feed…' : (totalCount ? 'No aircraft match current filters. Uncheck Hide Commercial Airliners or pick ALL.' : 'Click Refresh to query public ADS-B (api.adsb.fi) for this coarse sector — zero automatic background polling on load.')}</td></tr>
                `}
              </tbody>
            </table>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 text-[9px] font-mono text-[#5E5E68]">
            <span>Showing ${Math.min(filtered.length, 120)} of ${filtered.length} filtered (${totalCount} total)${amState.sourceNote ? ` • ${esc(amState.sourceNote)}` : ''}</span>
            <span>CAVEAT: Public ADS-B shows only aircraft choosing to broadcast publicly — cannot identify covert/non-public law enforcement operations or distinguish routine patrols from LADD/non-transponder aircraft. Use official agency advisories above for local safety. Ephemeral session state only (never saved).</span>
          </div>
        </div>
      `}
    </div>
  `;

  // Wire controls
  document.getElementById('am-toggle-btn')?.addEventListener('click', () => {
    amState.expanded = !amState.expanded;
    syncAutoTimer();
    renderAirspaceMonitor();
  });

  host.querySelectorAll('[data-am-preset]').forEach(btn => btn.addEventListener('click', () => {
    const p = PRESETS.find(x => x.id === btn.dataset.amPreset);
    if (!p) return;
    amState.presetId = p.id;
    amState.lat = p.lat;
    amState.lon = p.lon;
    amState.dist = p.dist;
    if (amState.expanded) {
      fetchAirspaceData();
    } else {
      renderAirspaceMonitor();
    }
  }));

  document.getElementById('am-lat')?.addEventListener('change', e => {
    const v = Number(e.target.value);
    if (Number.isFinite(v)) { amState.lat = v; amState.presetId = 'custom'; }
  });
  document.getElementById('am-lon')?.addEventListener('change', e => {
    const v = Number(e.target.value);
    if (Number.isFinite(v)) { amState.lon = v; amState.presetId = 'custom'; }
  });
  document.getElementById('am-dist')?.addEventListener('change', e => {
    const v = Math.min(100, Math.max(5, Math.round(Number(e.target.value) || 25)));
    amState.dist = v;
  });
  document.getElementById('am-proxy-input')?.addEventListener('input', e => {
    amState.proxyUrl = e.target.value;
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
    fetchAirspaceData();
  });
  document.getElementById('am-auto-chk')?.addEventListener('change', e => {
    amState.autoRefresh = Boolean(e.target.checked);
    syncAutoTimer();
  });
  document.getElementById('am-hide-comm-chk')?.addEventListener('change', e => {
    amState.hideCommercial = Boolean(e.target.checked);
    renderAirspaceMonitor();
  });
  host.querySelectorAll('[data-am-filter]').forEach(btn => btn.addEventListener('click', () => {
    amState.filter = btn.dataset.amFilter || 'all';
    renderAirspaceMonitor();
  }));
}
