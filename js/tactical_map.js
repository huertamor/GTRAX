// GTRAX v2.53 — Zoomable Interactive Tactical Map (Leaflet + OpenStreetMap Dark Filter, maxZoom: 19, Zero API Keys)
// Strictly unclassified, ephemeral session state (zero localStorage/sessionStorage/cookies, zero street/home pins).
import { esc, state, safeUrl } from './utils.js?v=2.53';
import {
  getAirspaceLayerSnapshot,
  fetchAirspaceData,
  enrichAircraftDetails,
  getAircraftEnrichment,
  faaRegistryUrl,
  registerAirspaceChangeListener,
  isDcSectorPublic,
  syncAirspaceToViewport,
  getFollowMapView,
  setFollowMapView,
  activateAirspaceLayer,
} from './airspace_monitor.js?v=2.53';
import { parseEventSymbols, deriveFlowCompromiseAlerts } from './geomap_intel.js?v=2.53';
import { INTEL_HQ_NODES } from './intel_hqs.js?v=2.53';
import { fetchDossier, openScenarioDossier } from './dossiers.js?v=2.53';

const tmState = {
  map: null,
  containerEl: null,
  layers: {
    air: true,
    ground: true,
    hqs: false,
    maritime: false,
    scenario: true,
    showLegend: false,
  },
  activeScenarioId: 'SC-23',
  activeDossier: null,
  airGroup: null,
  airMarkers: new Map(),
  groundGroup: null,
  hqGroup: null,
  scenarioGroup: null,
  sectorCircle: null,
  lastCenterKey: '',
  listenerBound: false,
  moveDebounceId: null,
  suppressMoveSyncUntil: 0,
  viewportLabel: '',
};

function computeViewportSyncParams(map) {
  if (!map) return null;
  const center = map.getCenter();
  const bounds = map.getBounds();
  if (!center || !bounds) return null;
  const ne = bounds.getNorthEast();
  const meters = map.distance(center, ne);
  const rawNm = Number.isFinite(meters) ? meters / 1852 : 35;
  const distNm = Math.min(250, Math.max(10, Math.round(rawNm / 5) * 5));
  return { lat: center.lat, lon: center.lng, distNm };
}

function scheduleViewportAirSync({ label = '', force = false, delayMs = 600 } = {}) {
  if (!tmState.map || !tmState.layers.air) return;
  if (!force && !getFollowMapView()) return;
  if (!force && Date.now() < tmState.suppressMoveSyncUntil) return;
  if (tmState.moveDebounceId) clearTimeout(tmState.moveDebounceId);
  const run = () => {
    tmState.moveDebounceId = null;
    if (!tmState.map || !tmState.layers.air) return;
    const p = computeViewportSyncParams(tmState.map);
    if (!p) return;
    if (label) tmState.viewportLabel = label;
    syncAirspaceToViewport(p.lat, p.lon, p.distNm, {
      label: label || tmState.viewportLabel || 'Observed Map Area',
      force,
    });
  };
  if (delayMs <= 0) run();
  else tmState.moveDebounceId = setTimeout(run, delayMs);
}

function updateAirHudOverlay() {
  const snap = getAirspaceLayerSnapshot();
  const countEl = document.getElementById('tm-air-count');
  if (countEl) countEl.textContent = String(snap.filtered.length);

  const followBtn = document.getElementById('tm-follow-btn');
  if (followBtn) {
    followBtn.textContent = snap.followMapView ? 'FOLLOW VIEW: ON' : 'FOLLOW VIEW: OFF';
    followBtn.className = `px-2 py-0.5 border text-[9px] font-mono uppercase transition ${snap.followMapView ? 'border-[#54A47D] bg-[#102019] text-[#54A47D]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}`;
  }

  const hud = document.getElementById('tm-air-hud');
  if (!hud) return;
  if (!tmState.layers.air) {
    hud.innerHTML = '';
    return;
  }
  if (snap.loading) {
    hud.innerHTML = `<div class="px-2 py-1 border border-[#5D7F9E]/70 bg-[#08080A]/90 text-[9px] font-mono text-[#A9B4DF]">SYNCING LIVE ADS-B · ${snap.dist} NM…</div>`;
  } else if (snap.errorKind === 'cors_needs_proxy') {
    hud.innerHTML = `<button type="button" id="tm-hud-connect-btn" class="px-2 py-1 border border-[#5D7F9E] bg-[#0D131B]/95 text-[9px] font-mono text-[#E8E8EC] hover:border-[#54A47D] cursor-pointer">ADS-B PROXY REQUIRED · <span class="text-[#54A47D] underline">Connect →</span></button>`;
    document.getElementById('tm-hud-connect-btn')?.addEventListener('click', () => {
      const inp = document.getElementById('am-proxy-input');
      if (inp) { inp.focus(); inp.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      else document.getElementById('btn-sync-settings')?.click();
    });
  } else if (snap.error) {
    hud.innerHTML = `<button type="button" id="tm-hud-retry-btn" class="px-2 py-1 border border-[#9E7A38] bg-[#221B10]/95 text-[9px] font-mono text-[#E6C987] hover:text-[#FFFFFF] cursor-pointer">ADS-B FEED ISSUE · Retry ↻</button>`;
    document.getElementById('tm-hud-retry-btn')?.addEventListener('click', () => fetchAirspaceData());
  } else if (snap.lastFetchUtc) {
    hud.innerHTML = `<div class="px-2 py-1 border border-[#2F7D57]/80 bg-[#08080A]/90 text-[9px] font-mono text-[#E8E8EC] flex items-center gap-1.5"><span class="inline-block w-1.5 h-1.5 rounded-full bg-[#54A47D]"></span><span>LIVE ADS-B · <strong class="text-[#54A47D]">${snap.filtered.length}</strong> AC · ${snap.dist} NM · ${esc(snap.lastFetchUtc)}</span></div>`;
  } else {
    hud.innerHTML = `<div class="px-2 py-1 border border-[#2A2A32] bg-[#08080A]/90 text-[9px] font-mono text-[#8E8E98]">ADS-B READY · ${snap.dist} NM</div>`;
  }
}

function aircraftColor(ac) {
  if (ac.isSquawkAlert) return '#E37A80';
  if (ac.isMil) return '#A9B4DF';
  if (ac.isSlow) return '#C2994A';
  if (ac.isLow) return '#54A47D';
  return '#8E8E98';
}

function planeSizeForZoom(z) {
  if (z <= 7) return 10;
  if (z <= 10) return 14;
  return 18;
}

function buildPlaneIcon(ac, zoom) {
  const col = aircraftColor(ac);
  const rot = Number.isFinite(ac.track) ? ac.track : 0;
  const sz = planeSizeForZoom(zoom);
  const box = sz + 4;
  const half = Math.round(box / 2);
  const showLabel = zoom >= 11;
  const labelHtml = showLabel
    ? `<div style="position:absolute;left:${sz + 2}px;top:-4px;white-space:nowrap;background:rgba(8,8,10,0.88);border:1px solid ${col};color:#E8E8EC;font:10px/1.2 'JetBrains Mono',monospace;padding:1px 4px;pointer-events:none;">${esc(ac.callsign)} · ${esc(ac.altLabel)}</div>`
    : '';
  return window.L.divIcon({
    className: 'gtrax-tm-plane-icon',
    html: `<div style="position:relative;width:${box}px;height:${box}px;display:flex;align-items:center;justify-content:center;">
      <svg width="${sz}" height="${sz}" viewBox="0 0 24 24" style="transform:rotate(${rot}deg);filter:drop-shadow(0 0 2px #000);">
        <path d="M12 2L14.5 9.5L21 13V15L14.2 13L13.5 18.5L16 20.5V22L12 21L8 22V20.5L10.5 18.5L9.8 13L3 15V13L9.5 9.5L12 2Z" fill="${col}" stroke="#050507" stroke-width="1"/>
      </svg>${labelHtml}
    </div>`,
    iconSize: [box, box],
    iconAnchor: [half, half],
    popupAnchor: [0, -half],
  });
}

function buildAircraftPopupHtml(ac) {
  const enr = getAircraftEnrichment(ac.hex);
  const owner = ac.ownOp || enr?.owner || (enr?.loading ? 'Looking up…' : '—');
  const desc = ac.desc || enr?.typeDesc || ac.type || '—';
  const route = enr?.route || (enr?.loading ? 'Looking up…' : 'Unfiled / Local');
  const faaUrl = faaRegistryUrl(ac.reg);
  const faUrl = ac.callsign && ac.callsign !== ac.hex ? `https://www.flightaware.com/live/flight/${encodeURIComponent(ac.callsign)}` : '';
  const adsbxUrl = ac.hex ? `https://globe.adsbexchange.com/?icao=${encodeURIComponent(ac.hex.toLowerCase())}` : '';
  return `
    <div style="font-family:'JetBrains Mono',monospace;font-size:10px;color:#E8E8EC;min-width:230px;line-height:1.45;">
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #2A2A32;padding-bottom:3px;margin-bottom:4px;">
        <strong style="font-size:12px;color:${aircraftColor(ac)};">${esc(ac.callsign)}</strong>
        <span style="color:#8E8E98;">${esc(ac.reg)} · ${esc(ac.hex)}</span>
      </div>
      ${ac.isSquawkAlert ? `<div style="margin-bottom:4px;padding:1px 4px;border:1px solid #9E3A41;background:#1A0D10;color:#E37A80;font-weight:700;">SQK ${esc(ac.squawk)} ALERT</div>` : ''}
      <div><span style="color:#5E5E68;">Owner/Op:</span> <span>${esc(owner)}</span></div>
      <div><span style="color:#5E5E68;">Type:</span> <span>${esc(desc)}</span></div>
      <div><span style="color:#5E5E68;">Route:</span> <span style="color:#A9B4DF;">${esc(route)}</span></div>
      <div><span style="color:#5E5E68;">Alt/Spd/Hdg:</span> <span>${esc(ac.altLabel)} ft · ${ac.gsKt ?? '—'} kt · ${ac.track !== null ? ac.track + '°' : '—'}</span></div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;padding-top:4px;border-top:1px solid #1E1E24;">
        ${faaUrl ? `<a href="${esc(faaUrl)}" target="_blank" rel="noopener noreferrer" style="color:#54A47D;text-decoration:underline;">FAA Registry ↗</a>` : ''}
        ${faUrl ? `<a href="${esc(faUrl)}" target="_blank" rel="noopener noreferrer" style="color:#5D7F9E;text-decoration:underline;">FlightAware ↗</a>` : ''}
        ${adsbxUrl ? `<a href="${esc(adsbxUrl)}" target="_blank" rel="noopener noreferrer" style="color:#C2994A;text-decoration:underline;">ADSBx ↗</a>` : ''}
      </div>
    </div>
  `;
}

function getGroundAdvisoryLinks(isDc) {
  const links = [
    { label: 'CHP Traffic ↗', url: 'https://cad.chp.ca.gov/' },
    { label: 'Caltrans QuickMap ↗', url: 'https://quickmap.dot.ca.gov/' },
  ];
  if (isDc) {
    links.push({ label: 'VDOT 511 ↗', url: 'https://511virginia.org/' });
  }
  links.push(
    { label: 'NotifyLA / Nixle ↗', url: 'https://www.nixle.com/' },
    { label: 'FAA TFRs ↗', url: 'https://tfr.faa.gov/' },
    { label: 'FAA NAS Status ↗', url: 'https://nasstatus.faa.gov/' },
  );
  return links;
}

function renderAirLayer() {
  updateAirHudOverlay();
  if (!tmState.map || !tmState.airGroup) return;
  tmState.airGroup.clearLayers();
  tmState.airMarkers.clear();
  if (!tmState.layers.air) return;

  const snap = getAirspaceLayerSnapshot();
  const curZoom = tmState.map.getZoom();

  // Coarse sector radius ring
  if (Number.isFinite(snap.lat) && Number.isFinite(snap.lon)) {
    window.L.circle([snap.lat, snap.lon], {
      radius: (Number(snap.dist) || 35) * 1852,
      color: '#54A47D',
      weight: 1,
      opacity: 0.38,
      fillColor: '#54A47D',
      fillOpacity: 0.03,
      dashArray: '4 4',
      interactive: false,
    }).addTo(tmState.airGroup);
  }

  snap.filtered.forEach(ac => {
    if (!Number.isFinite(ac.lat) || !Number.isFinite(ac.lon)) return;
    const marker = window.L.marker([ac.lat, ac.lon], {
      icon: buildPlaneIcon(ac, curZoom),
      zIndexOffset: ac.isSquawkAlert ? 1000 : (ac.isMil ? 600 : 100),
    });
    marker.bindPopup(() => buildAircraftPopupHtml(ac), { className: 'gtrax-tm-popup', maxWidth: 300 });
    marker.on('popupopen', async () => {
      await enrichAircraftDetails(ac.hex);
      if (marker.isPopupOpen()) {
        marker.setPopupContent(buildAircraftPopupHtml(ac));
      }
    });
    marker.addTo(tmState.airGroup);
    if (ac.hex) tmState.airMarkers.set(ac.hex, marker);
  });
}

export function focusAircraftOnTacticalMap(hex) {
  if (!tmState.map || !hex) return false;
  const key = String(hex).toUpperCase();
  const marker = tmState.airMarkers.get(key);
  if (!marker) return false;
  const ll = marker.getLatLng();
  tmState.suppressMoveSyncUntil = Date.now() + 900;
  tmState.map.setView(ll, Math.max(tmState.map.getZoom(), 11), { animate: true });
  setTimeout(() => { try { marker.openPopup(); } catch (_) {} }, 250);
  return true;
}

function renderGroundLayer() {
  if (!tmState.map || !tmState.groundGroup) return;
  tmState.groundGroup.clearLayers();
  if (!tmState.layers.ground) return;

  const events = parseEventSymbols(state.data || {});
  events.forEach(ev => {
    if (!Number.isFinite(ev.lat) || !Number.isFinite(ev.lon)) return;
    const col = ev.color || '#E09F3E';
    const url = safeUrl(ev.source || '');
    const m = window.L.circleMarker([ev.lat, ev.lon], {
      radius: 6,
      color: col,
      weight: 1.5,
      fillColor: col,
      fillOpacity: 0.35,
    });
    m.bindPopup(`
      <div style="font-family:'JetBrains Mono',monospace;font-size:10px;color:#E8E8EC;max-width:260px;line-height:1.4;">
        <div style="color:${col};font-weight:700;">${esc(ev.label || ev.id)}</div>
        <div style="font-weight:600;margin:2px 0;">${esc(ev.name || '')}</div>
        <div style="color:#8E8E98;">${esc(ev.domain || '')} · ${esc(ev.dtg || '')}</div>
        ${ev.impact ? `<div style="margin-top:3px;color:#C7C7CF;">${esc(ev.impact)}</div>` : ''}
        ${url ? `<div style="margin-top:4px;"><a href="${esc(url)}" target="_blank" rel="noopener noreferrer" style="color:#5D7F9E;text-decoration:underline;">Source ↗</a></div>` : ''}
      </div>
    `, { className: 'gtrax-tm-popup' });
    m.addTo(tmState.groundGroup);
  });

  const flows = deriveFlowCompromiseAlerts(state.data || {});
  flows.forEach(fl => {
    const pts = [];
    if (Array.isArray(fl.from) && fl.from.length === 2) pts.push([fl.from[1], fl.from[0]]);
    if (Array.isArray(fl.to) && fl.to.length === 2) pts.push([fl.to[1], fl.to[0]]);
    if (pts.length === 2) {
      const col = fl.color || '#D64550';
      const line = window.L.polyline(pts, {
        color: col,
        weight: 2,
        opacity: 0.75,
        dashArray: '5 5',
      });
      line.bindPopup(`
        <div style="font-family:'JetBrains Mono',monospace;font-size:10px;color:#E8E8EC;max-width:240px;">
          <div style="color:${col};font-weight:700;">FLOW ALERT // ${esc(fl.flowType || '')}</div>
          <div style="margin:2px 0;">${esc(fl.label || fl.name || '')}</div>
          <div style="color:#8E8E98;">${esc(fl.status || '')}</div>
        </div>
      `, { className: 'gtrax-tm-popup' });
      line.addTo(tmState.groundGroup);
    }
  });
}

// MIL-STD-2525D/E-inspired inline SVG frames (UNCLASSIFIED // OSINT)
function build2525Icon(node) {
  const aff = String(node.affiliation || 'unknown').toLowerCase();
  let svg = '';
  if (aff === 'friendly') {
    svg = `<svg width="20" height="16" viewBox="0 0 24 18" style="filter:drop-shadow(0 0 2px #000);"><rect x="2" y="2" width="20" height="14" rx="2" fill="#4aa3ff" fill-opacity="0.26" stroke="#4aa3ff" stroke-width="2"/><circle cx="12" cy="9" r="2.2" fill="#4aa3ff"/></svg>`;
  } else if (aff === 'hostile') {
    svg = `<svg width="20" height="20" viewBox="0 0 24 24" style="filter:drop-shadow(0 0 2px #000);"><polygon points="12,2 22,12 12,22 2,12" fill="#ff5a5f" fill-opacity="0.26" stroke="#ff5a5f" stroke-width="2"/><circle cx="12" cy="12" r="2" fill="#ff5a5f"/></svg>`;
  } else if (aff === 'neutral') {
    svg = `<svg width="18" height="18" viewBox="0 0 24 24" style="filter:drop-shadow(0 0 2px #000);"><rect x="4" y="4" width="16" height="16" fill="#43d98a" fill-opacity="0.22" stroke="#43d98a" stroke-width="1.8" stroke-dasharray="${node.kind === 'chokepoint' ? '3 2' : 'none'}"/><circle cx="12" cy="12" r="1.8" fill="#43d98a"/></svg>`;
  } else {
    svg = `<svg width="20" height="20" viewBox="0 0 24 24" style="filter:drop-shadow(0 0 2px #000);"><circle cx="12" cy="12" r="8" fill="#f5c542" fill-opacity="0.20" stroke="#f5c542" stroke-width="1.8" stroke-dasharray="3 2"/><circle cx="12" cy="12" r="2" fill="#f5c542"/></svg>`;
  }
  return window.L.divIcon({
    className: 'gtrax-tm-plane-icon',
    html: `<div style="display:flex;align-items:center;justify-content:center;">${svg}</div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
    popupAnchor: [0, -10],
  });
}

function renderScenarioNodesLayer() {
  if (!tmState.map || !tmState.scenarioGroup) return;
  tmState.scenarioGroup.clearLayers();
  if (!tmState.layers.scenario || !tmState.activeDossier) return;
  const d = tmState.activeDossier;

  // Dashed Area of Interest (AI) boundary per JP 2-01.3
  if (Array.isArray(d.aoBounds) && d.aoBounds.length === 2) {
    window.L.rectangle(d.aoBounds, {
      color: '#4aa3ff',
      weight: 1.2,
      opacity: 0.65,
      fillColor: '#4aa3ff',
      fillOpacity: 0.03,
      dashArray: '6 5',
      interactive: false,
    }).addTo(tmState.scenarioGroup);
  }

  // Dynamic Flow-Compromise Alerts (zero static decorative shipping lanes)
  (d.flowAlerts || []).forEach(fl => {
    if (!Array.isArray(fl.from) || !Array.isArray(fl.to)) return;
    const col = fl.color || '#D64550';
    const line = window.L.polyline([[fl.from[1], fl.from[0]], [fl.to[1], fl.to[0]]], {
      color: col,
      weight: 2.2,
      opacity: 0.85,
      dashArray: '5 4',
    });
    line.bindPopup(`<div style="font-family:'JetBrains Mono',monospace;font-size:10px;color:#E8E8EC;max-width:250px;line-height:1.4;">
      <div style="color:${col};font-weight:700;">SLOC FLOW ALERT // ${esc(fl.status)}</div>
      <div style="font-weight:600;margin:2px 0;">${esc(fl.label)}</div>
      <div style="color:#8E8E98;">${esc(fl.flowType)} · ${esc(fl.grade)}</div>
      <button type="button" onclick="window.__gtraxOpenDossier && window.__gtraxOpenDossier('${esc(d.id)}','${esc(fl.tab || 'marketsTickers')}')" style="margin-top:5px;color:#4aa3ff;text-decoration:underline;background:none;border:none;padding:0;cursor:pointer;font-family:inherit;font-size:10px;">Jump to Dossier →</button>
    </div>`, { className: 'gtrax-tm-popup' });
    line.addTo(tmState.scenarioGroup);
  });

  // MIL-STD-2525D/E-inspired nodes
  (d.nodes || []).forEach(n => {
    if (!Number.isFinite(n.lat) || !Number.isFinite(n.lon)) return;
    const marker = window.L.marker([n.lat, n.lon], { icon: build2525Icon(n) });
    marker.bindPopup(`<div style="font-family:'JetBrains Mono',monospace;font-size:10px;color:#E8E8EC;min-width:225px;line-height:1.45;">
      <div style="display:flex;justify-content:space-between;gap:6px;border-bottom:1px solid #2A2A32;padding-bottom:3px;margin-bottom:3px;">
        <strong style="color:#E8E8EC;">${esc(n.name)}</strong>
        <span style="display:flex;gap:4px;align-items:center;"><span style="color:#C2994A;border:1px solid rgba(194,153,74,0.5);padding:0 3px;font-size:8px;">${esc(n.echelonBadge || 'OPS')}</span><span style="color:#43d98a;font-size:9px;">${esc(n.jpTag || 'NAI')}</span></span>
      </div>
      <div style="color:#C7C7CF;margin-bottom:3px;">${esc(n.role || '')}</div>
      <div><span style="color:#5E5E68;">Status:</span> <span>${esc(n.status || '—')}</span> · <span style="color:#54A47D;">${esc(n.grade || '—')}</span></div>
      <div><span style="color:#5E5E68;">DIME / PMESII:</span> <span style="color:#A9B4DF;">${esc(n.dime || '—')}</span> / <span>${esc(n.pmesii || '—')}</span></div>
      <div><span style="color:#5E5E68;">DTG:</span> <span>${esc(n.dtg || d.asOfDtg || '—')}</span> · <span style="color:#8E8E98;">${n.lat.toFixed(2)}, ${n.lon.toFixed(2)}</span></div>
      <div style="margin-top:5px;padding-top:4px;border-top:1px solid #1E1E24;display:flex;justify-content:space-between;align-items:center;">
        <span style="color:#43d98a;font-size:9px;">UNCLASSIFIED // OSINT</span>
        <button type="button" onclick="window.__gtraxOpenDossier && window.__gtraxOpenDossier('${esc(d.id)}','${esc(n.tab || 'defenseTerrain')}')" style="color:#4aa3ff;text-decoration:underline;background:none;border:none;padding:0;cursor:pointer;font-family:inherit;font-size:10px;">Jump to Dossier →</button>
      </div>
    </div>`, { className: 'gtrax-tm-popup', maxWidth: 290 });
    marker.addTo(tmState.scenarioGroup);
  });
}

function renderHqsLayer() {
  if (!tmState.map || !tmState.hqGroup) return;
  tmState.hqGroup.clearLayers();
  if (!tmState.layers.hqs) return;

  (INTEL_HQ_NODES || []).forEach(hq => {
    if (!Number.isFinite(hq.lat) || !Number.isFinite(hq.lon)) return;
    const m = window.L.circleMarker([hq.lat, hq.lon], {
      radius: 5,
      color: '#C47E2C',
      weight: 1.2,
      fillColor: '#C47E2C',
      fillOpacity: 0.5,
    });
    const url = safeUrl(hq.url || '');
    m.bindPopup(`
      <div style="font-family:'JetBrains Mono',monospace;font-size:10px;color:#E8E8EC;max-width:250px;">
        <div style="color:#C47E2C;font-weight:700;">${esc(hq.agency || hq.name || 'HQ')}</div>
        <div style="color:#C7C7CF;">${esc(hq.country || '')}${hq.city ? ` · ${esc(hq.city)}` : ''}</div>
        ${hq.role ? `<div style="color:#8E8E98;margin-top:2px;">${esc(hq.role)}</div>` : ''}
        ${url ? `<div style="margin-top:4px;"><a href="${esc(url)}" target="_blank" rel="noopener noreferrer" style="color:#5D7F9E;text-decoration:underline;">Official Site ↗</a></div>` : ''}
      </div>
    `, { className: 'gtrax-tm-popup' });
    m.addTo(tmState.hqGroup);
  });
}

function syncAllLayers({ panToSector = false } = {}) {
  if (!tmState.map) return;
  renderAirLayer();
  renderGroundLayer();
  renderHqsLayer();
  renderScenarioNodesLayer();
  if (panToSector) {
    const snap = getAirspaceLayerSnapshot();
    if (Number.isFinite(snap.lat) && Number.isFinite(snap.lon)) {
      const targetZoom = snap.dist <= 20 ? 11 : snap.dist <= 45 ? 10 : snap.dist <= 110 ? 8 : 6;
      tmState.suppressMoveSyncUntil = Date.now() + 900;
      tmState.map.setView([snap.lat, snap.lon], targetZoom, { animate: true });
    }
  }
}

export function destroyTacticalMap() {
  if (tmState.moveDebounceId) {
    clearTimeout(tmState.moveDebounceId);
    tmState.moveDebounceId = null;
  }
  if (tmState.map) {
    try { tmState.map.remove(); } catch (_) {}
    tmState.map = null;
    tmState.containerEl = null;
    tmState.airGroup = null;
    tmState.groundGroup = null;
    tmState.hqGroup = null;
    tmState.scenarioGroup = null;
  }
}

export function panTacticalMapToTheater(lat, lon, zoom = 6, label = '') {
  if (!tmState.map || !Number.isFinite(lat) || !Number.isFinite(lon)) return false;
  tmState.viewportLabel = label || 'Observed Map Area';
  tmState.suppressMoveSyncUntil = Date.now() + 900;
  tmState.map.setView([lat, lon], zoom, { animate: true });
  setTimeout(() => {
    scheduleViewportAirSync({ label: tmState.viewportLabel, force: true, delayMs: 0 });
  }, 260);
  return true;
}

export function renderTacticalMap(hostId = 'tactical-map-root') {
  const host = document.getElementById(hostId);
  if (!host) return;

  const snap = getAirspaceLayerSnapshot();
  const isDc = isDcSectorPublic();
  const advLinks = getGroundAdvisoryLinks(isDc);
  const latStr = (snap.lat || 33.92).toFixed(2);
  const lonStr = (snap.lon || -118.35).toFixed(2);
  const mtUrl = `https://www.marinetraffic.com/en/ais/home/centerx:${lonStr}/centery:${latStr}/zoom:10`;
  const vfUrl = `https://www.vesselfinder.com/?lat=${latStr}&lon=${lonStr}&zoom=10`;

  host.innerHTML = `
    <div id="tactical-map-panel" class="bg-[#08080A] flex flex-col w-full h-full min-h-[420px]">
      <!-- Interactive Layer Toggle Bar -->
      <div class="px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#1E1E24] bg-[#0D0D10]">
        <div class="flex flex-wrap items-center gap-1">
          <span class="text-[9px] font-mono uppercase tracking-wider text-[#8E8E98] mr-1">Tactical Layers:</span>
          <button type="button" data-tm-layer="air" class="px-2 py-0.5 border text-[9px] font-mono uppercase transition ${tmState.layers.air ? 'border-[#54A47D] bg-[#102019] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'}">AIR (ADS-B) <span id="tm-air-count" class="ml-0.5 text-[#54A47D]">${snap.filtered.length}</span></button>
          <button type="button" data-tm-layer="ground" class="px-2 py-0.5 border text-[9px] font-mono uppercase transition ${tmState.layers.ground ? 'border-[#E09F3E] bg-[#1D1508] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'}">GROUND / EVENTS &amp; FLOWS</button>
          <button type="button" data-tm-layer="hqs" class="px-2 py-0.5 border text-[9px] font-mono uppercase transition ${tmState.layers.hqs ? 'border-[#C47E2C] bg-[#1A1208] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'}">INTEL HQs (${INTEL_HQ_NODES.length})</button>
          <button type="button" data-tm-layer="maritime" class="px-2 py-0.5 border text-[9px] font-mono uppercase transition ${tmState.layers.maritime ? 'border-[#5D7F9E] bg-[#1B1D29] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'}">MARITIME (REF)</button>
          <button type="button" data-tm-layer="scenario" class="px-2 py-0.5 border text-[9px] font-mono uppercase transition ${tmState.layers.scenario ? 'border-[#4aa3ff] bg-[#0E1824] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'}">SCENARIO NODES <span class="ml-0.5 text-[#4aa3ff]">${esc(tmState.activeScenarioId)}</span></button>
          <button type="button" id="tm-legend-btn" class="px-2 py-0.5 border border-[#43d98a]/50 bg-[#0D1E16] text-[9px] font-mono uppercase text-[#43d98a]">2525 / JP 5-0</button>
        </div>
        <div class="flex flex-wrap items-center gap-1.5 text-[9px] font-mono">
          <button type="button" id="tm-follow-btn" class="px-2 py-0.5 border text-[9px] font-mono uppercase transition ${snap.followMapView ? 'border-[#54A47D] bg-[#102019] text-[#54A47D]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}" title="Auto-fetch live ADS-B traffic for the currently viewed map area">${snap.followMapView ? 'FOLLOW VIEW: ON' : 'FOLLOW VIEW: OFF'}</button>
          <button type="button" id="tm-center-btn" class="px-2 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[#54A47D] hover:text-[#E8E8EC]">Center Sector ⌖</button>
          <button type="button" id="tm-refresh-btn" class="px-2 py-0.5 border border-[#2F7D57] bg-[#102019] text-[#54A47D] hover:text-[#E8E8EC]">Refresh ADS-B</button>
        </div>
      </div>

      ${tmState.layers.showLegend ? `
        <div class="px-3 py-1 border-b border-[#1E1E24] bg-[#07080C] flex flex-wrap items-center gap-3 font-mono text-[9px] text-[#C7C7CF]">
          <span class="text-[#43d98a] font-semibold">UNCLASSIFIED // OSINT</span>
          <span><span class="inline-block w-2.5 h-2 rounded-[2px] border border-[#4aa3ff] bg-[#4aa3ff]/25 mr-1 align-middle"></span>Friendly / Partner (US)</span>
          <span><span class="inline-block w-2 h-2 rotate-45 border border-[#ff5a5f] bg-[#ff5a5f]/25 mr-1 align-middle"></span>Hostile / Target Infra</span>
          <span><span class="inline-block w-2 h-2 border border-[#43d98a] bg-[#43d98a]/25 mr-1 align-middle"></span>Neutral / SLOC</span>
          <span><span class="inline-block w-2 h-2 rounded-full border border-dashed border-[#f5c542] bg-[#f5c542]/25 mr-1 align-middle"></span>Unknown / Unverified</span>
          <span class="text-[#5E5E68] ml-auto">AO / AI (dashed) · COG · NAI · SLOC · DIME / PMESII-PT</span>
        </div>
      ` : ''}
      <!-- Leaflet Map Container -->
      <div class="w-full flex-1 min-h-[340px] bg-[#050507] relative">
        <div id="tm-leaflet-canvas" class="w-full h-full min-h-[340px] bg-[#050507]"></div>
        <div id="tm-air-hud" class="absolute top-2 right-2 z-[450]"></div>
      </div>

      <!-- Ground / Public-Safety Advisory Quick-Links -->
      ${tmState.layers.ground ? `
        <div class="px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#1E1E24] bg-[#0A0B0F] text-[9px] font-mono">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="text-[#54A47D] uppercase tracking-wider">Official Public-Safety Advisories:</span>
            ${advLinks.map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer" class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[#C7C7CF] hover:text-[#E8E8EC] hover:border-[#5D7F9E]">${esc(l.label)}</a>`).join('')}
          </div>
          <span class="text-[#5E5E68]">Zoom ≥11 auto-shows callsign &amp; altitude pills • Official advisories only (no LE scanners)</span>
        </div>
      ` : ''}

      <!-- Maritime Reference Bar -->
      ${tmState.layers.maritime ? `
        <div class="px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#1E1E24] bg-[#0A0B0F] text-[9px] font-mono">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="text-[#5D7F9E] uppercase tracking-wider">Live AIS Reference (${latStr}, ${lonStr}):</span>
            <a href="${esc(mtUrl)}" target="_blank" rel="noopener noreferrer" class="px-2 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[#5D7F9E] hover:text-[#E8E8EC]">MarineTraffic ↗</a>
            <a href="${esc(vfUrl)}" target="_blank" rel="noopener noreferrer" class="px-2 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[#5D7F9E] hover:text-[#E8E8EC]">VesselFinder ↗</a>
          </div>
          <span class="text-[#5E5E68]">Inline live AIS vessel pins require a user AIS API key or proxy.</span>
        </div>
      ` : ''}
    </div>
  `;

  // Wire buttons
  host.querySelectorAll('[data-tm-layer]').forEach(btn => btn.addEventListener('click', () => {
    const k = btn.dataset.tmLayer;
    if (!k) return;
    tmState.layers[k] = !tmState.layers[k];
    renderTacticalMap(hostId);
  }));
  document.getElementById('tm-follow-btn')?.addEventListener('click', () => {
    const next = !getFollowMapView();
    setFollowMapView(next);
    updateAirHudOverlay();
    if (next) scheduleViewportAirSync({ force: true, delayMs: 0 });
  });
  document.getElementById('tm-center-btn')?.addEventListener('click', () => {
    syncAllLayers({ panToSector: true });
  });
  document.getElementById('tm-legend-btn')?.addEventListener('click', () => {
    tmState.layers.showLegend = !tmState.layers.showLegend;
    renderTacticalMap(hostId);
  });
  document.getElementById('tm-refresh-btn')?.addEventListener('click', () => {
    if (getFollowMapView() && tmState.map) {
      scheduleViewportAirSync({ force: true, delayMs: 0 });
    } else {
      fetchAirspaceData();
    }
  });

  // Mount Leaflet map safely
  const canvasEl = document.getElementById('tm-leaflet-canvas');
  if (!canvasEl) return;

  if (!window.L) {
    canvasEl.innerHTML = `<div class="w-full h-full min-h-[340px] flex items-center justify-center p-6 text-center font-mono text-xs text-[#E6C987] bg-[#141008] border border-[#9E7A38]/60">
      <div class="max-w-md space-y-1.5">
        <div class="text-[#C2994A] font-semibold uppercase tracking-wider">Tactical Zoom Library Unavailable</div>
        <div class="text-[#C7C7CF] text-[11px]">Local vendor asset <code>./assets/vendor/leaflet.js</code> did not initialize (<code>window.L</code> missing).</div>
        <div class="text-[#8E8E98] text-[10px]">Verify <code>assets/vendor/leaflet.js</code> &amp; <code>leaflet.css</code> are deployed, or switch back to <strong>Global COP</strong>.</div>
      </div>
    </div>`;
    return;
  }

  destroyTacticalMap();
  const initialZoom = snap.dist <= 20 ? 11 : snap.dist <= 40 ? 10 : 9;
  const map = window.L.map(canvasEl, {
    center: [snap.lat || 33.92, snap.lon || -118.35],
    zoom: initialZoom,
    maxZoom: 19,
    minZoom: 2,
    zoomControl: true,
    attributionControl: true,
  });

  window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  }).addTo(map);

  tmState.map = map;
  tmState.containerEl = canvasEl;
  tmState.airGroup = window.L.layerGroup().addTo(map);
  tmState.groundGroup = window.L.layerGroup().addTo(map);
  tmState.hqGroup = window.L.layerGroup().addTo(map);
  tmState.scenarioGroup = window.L.layerGroup().addTo(map);

  map.on('zoomend', () => {
    renderAirLayer();
  });
  map.on('moveend', () => {
    renderAirLayer();
    tmState.viewportLabel = 'Observed Map Area';
    scheduleViewportAirSync({ label: 'Observed Map Area', force: false, delayMs: 600 });
  });

  if (tmState.activeScenarioId && !tmState.activeDossier) {
    fetchDossier(tmState.activeScenarioId).then(d => {
      if (d) { tmState.activeDossier = d; renderScenarioNodesLayer(); }
    }).catch(() => {});
  }
  syncAllLayers({ panToSector: false });
  try { map.invalidateSize(false); } catch (_) {}
  requestAnimationFrame(() => { try { map.invalidateSize(false); } catch (_) {} });
  setTimeout(() => {
    try { map.invalidateSize(false); } catch (_) {}
    if (getFollowMapView() && tmState.layers.air) {
      scheduleViewportAirSync({ force: false, delayMs: 120 });
    }
  }, 180);

  if (!tmState.listenerBound) {
    tmState.listenerBound = true;
    registerAirspaceChangeListener((meta = {}) => {
      if (tmState.map && document.getElementById('tm-leaflet-canvas')) {
        syncAllLayers({ panToSector: Boolean(meta.panToSector) && !meta.fromViewport });
      }
    });
  }
}

export async function focusTacticalMapOnDossier(scId) {
  const dossier = await fetchDossier(scId).catch(() => null);
  if (!dossier) return;
  tmState.activeScenarioId = dossier.id || scId;
  tmState.activeDossier = dossier;
  tmState.layers.scenario = true;
  tmState.layers.air = true;
  if (window.__gtraxSwitchTab) window.__gtraxSwitchTab('overview');
  if (window.__gtraxEnterTacticalZoom) window.__gtraxEnterTacticalZoom();
  activateAirspaceLayer({ skipIpDetect: true, panToSector: false });
  setTimeout(() => {
    if (tmState.map && dossier.mapFocus) {
      tmState.map.invalidateSize(false);
      tmState.viewportLabel = `${dossier.id || scId} AO`;
      tmState.suppressMoveSyncUntil = Date.now() + 900;
      tmState.map.setView([dossier.mapFocus.lat, dossier.mapFocus.lon], dossier.mapFocus.zoom || 6, { animate: true });
      renderScenarioNodesLayer();
      setTimeout(() => {
        scheduleViewportAirSync({ label: tmState.viewportLabel, force: true, delayMs: 0 });
      }, 260);
    }
  }, 220);
}
window.__gtraxFocusScenarioMap = focusTacticalMapOnDossier;
