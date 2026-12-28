// GTRAX v2.54 — Zoomable Interactive Tactical Map (Leaflet + OpenStreetMap Dark Filter, maxZoom: 19, Zero API Keys)
// Strictly unclassified, ephemeral session state (zero localStorage/sessionStorage/cookies, zero street/home pins).
import { esc, state, safeUrl } from './utils.js?v=2.54';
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
} from './airspace_monitor.js?v=2.54';
import { parseEventSymbols, deriveFlowCompromiseAlerts } from './geomap_intel.js?v=2.54';
import { INTEL_HQ_NODES } from './intel_hqs.js?v=2.54';
import { fetchDossier, openScenarioDossier } from './dossiers.js?v=2.54';
import { freshnessBadgeHtml } from './freshness.js?v=2.55';
import {
  getMaritimeLayerSnapshot,
  fetchMaritimeData,
  syncMaritimeToViewport,
  registerMaritimeChangeListener,
  renderMaritimeMonitor,
  formatSeenAge,
  VESSEL_CLASSES,
} from './maritime_monitor.js?v=2.54';

const tmState = {
  map: null,
  containerEl: null,
  layers: {
    air: true,
    ground: true,
    hqs: false,
    maritime: false,
    scenario: true,
    restrictions: true,
    showInactiveRestrictions: false,
    showUnverifiedExtensions: false,
    showLegend: false,
  },
  timeWindow: 'all', // '7d' | '30d' | 'all'
  activeScenarioId: 'SC-23',
  activeDossier: null,
  airGroup: null,
  airMarkers: new Map(),
  maritimeGroup: null,
  maritimeMarkers: new Map(),
  groundGroup: null,
  hqGroup: null,
  scenarioGroup: null,
  restrictionsGroup: null,
  restrictionsTimerId: null,
  sectorCircle: null,
  lastCenterKey: '',
  lastCenter: null,
  lastZoom: null,
  listenerBound: false,
  maritimeListenerBound: false,
  moveDebounceId: null,
  maritimeMoveDebounceId: null,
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

function scheduleViewportMaritimeSync({ label = '', force = false, delayMs = 700 } = {}) {
  if (!tmState.map || !tmState.layers.maritime) return;
  if (!force && !getFollowMapView()) return;
  if (!force && Date.now() < tmState.suppressMoveSyncUntil) return;
  if (tmState.maritimeMoveDebounceId) clearTimeout(tmState.maritimeMoveDebounceId);
  const run = () => {
    tmState.maritimeMoveDebounceId = null;
    if (!tmState.map || !tmState.layers.maritime) return;
    syncMaritimeToViewport(tmState.map.getBounds(), {
      label: label || tmState.viewportLabel || 'Observed Map Area',
      force,
    });
  };
  if (delayMs <= 0) run();
  else tmState.maritimeMoveDebounceId = setTimeout(run, delayMs);
}

function updateMaritimeHudOverlay() {
  const snap = getMaritimeLayerSnapshot();
  const countEl = document.getElementById('tm-ais-count');
  if (countEl) countEl.textContent = String(snap.filtered.length);

  const hud = document.getElementById('tm-ais-hud');
  if (!hud) return;
  if (!tmState.layers.maritime) {
    hud.innerHTML = '';
    return;
  }
  if (snap.loading) {
    hud.innerHTML = `<div class="px-2 py-1 border border-[#4aa3ff]/70 bg-[#08080A]/90 text-[9px] font-mono text-[#A9D0FF]">SYNCING LIVE AIS…</div>`;
  } else if (snap.errorKind === 'cors_needs_proxy') {
    hud.innerHTML = `<div class="px-2 py-1 border border-[#C2994A] bg-[#1B1508]/95 text-[9px] font-mono text-[#E6C987]">AIS PROXY NEEDED · <span class="underline cursor-pointer" id="tm-ais-hud-focus">See below</span></div>`;
    document.getElementById('tm-ais-hud-focus')?.addEventListener('click', () => {
      document.getElementById('mm-proxy-input')?.focus();
    });
  } else if (snap.errorKind === 'rate_limited') {
    hud.innerHTML = `<div class="px-2 py-1 border border-[#9E7A38] bg-[#221B10]/95 text-[9px] font-mono text-[#E6C987]">AIS 429 COOLDOWN (~${snap.retryAfterSec}s)</div>`;
  } else if (snap.error) {
    hud.innerHTML = `<button type="button" id="tm-ais-hud-retry" class="px-2 py-1 border border-[#9E7A38] bg-[#221B10]/95 text-[9px] font-mono text-[#E6C987] cursor-pointer">AIS FEED ISSUE · Retry ↻</button>`;
    document.getElementById('tm-ais-hud-retry')?.addEventListener('click', () => fetchMaritimeData({ force: true }));
  } else if (snap.lastFetchUtc) {
    hud.innerHTML = `<div class="px-2 py-1 border border-[#4aa3ff]/80 bg-[#08080A]/90 text-[9px] font-mono text-[#E8E8EC] flex items-center gap-1.5"><span class="inline-block w-1.5 h-1.5 rounded-full bg-[#4aa3ff]"></span><span>AIS-REPORTED · <strong class="text-[#4aa3ff]">${snap.filtered.length}</strong> VSL · ${esc(snap.lastFetchUtc)}</span></div>`;
  } else {
    hud.innerHTML = `<div class="px-2 py-1 border border-[#2A2A32] bg-[#08080A]/90 text-[9px] font-mono text-[#8E8E98]">AIS READY · ABSENCE ≠ CLEAR</div>`;
  }
}

function vesselColor(v) {
  return VESSEL_CLASSES[v.vesselClass]?.color || '#f5c542';
}

// MIL-STD-2525D/E-inspired inline SVG vessel markers (blue rect=mil/gov, green sq=commercial, cyan diamond=private, yellow dashed=unknown)
function buildVesselIcon(v, zoom) {
  const col = vesselColor(v);
  const sz = zoom <= 7 ? 10 : zoom <= 10 ? 14 : 18;
  const box = sz + 6;
  const half = Math.round(box / 2);
  const hasRot = Number.isFinite(v.rotCourse);
  const rotStyle = hasRot ? `transform:rotate(${v.rotCourse}deg);` : '';
  let shapeSvg = '';
  if (v.vesselClass === 'mil_gov') {
    shapeSvg = `<rect x="3" y="5" width="18" height="14" rx="2" fill="${col}" fill-opacity="0.30" stroke="${col}" stroke-width="2"/><polygon points="12,1 15,5 9,5" fill="${col}"/>`;
  } else if (v.vesselClass === 'commercial') {
    shapeSvg = `<rect x="4" y="4" width="16" height="16" fill="${col}" fill-opacity="0.28" stroke="${col}" stroke-width="1.9"/><polygon points="12,1 14.5,4 9.5,4" fill="${col}"/>`;
  } else if (v.vesselClass === 'private') {
    shapeSvg = `<polygon points="12,3 21,12 12,21 3,12" fill="${col}" fill-opacity="0.28" stroke="${col}" stroke-width="1.8"/><circle cx="12" cy="12" r="2" fill="${col}"/>`;
  } else {
    shapeSvg = `<circle cx="12" cy="12" r="8" fill="${col}" fill-opacity="0.20" stroke="${col}" stroke-width="1.8" stroke-dasharray="3 2"/><circle cx="12" cy="12" r="2" fill="${col}"/>`;
  }
  const showLabel = zoom >= 11;
  const labelHtml = showLabel
    ? `<div style="position:absolute;left:${sz + 4}px;top:-4px;white-space:nowrap;background:rgba(8,8,10,0.88);border:1px solid ${col};color:#E8E8EC;font:9px/1.2 'JetBrains Mono',monospace;padding:1px 4px;pointer-events:none;">${esc(v.name)}</div>`
    : '';
  return window.L.divIcon({
    className: 'gtrax-tm-plane-icon',
    html: `<div style="position:relative;width:${box}px;height:${box}px;display:flex;align-items:center;justify-content:center;">
      <svg width="${sz}" height="${sz}" viewBox="0 0 24 24" style="${rotStyle}filter:drop-shadow(0 0 2px #000);">${shapeSvg}</svg>${labelHtml}
    </div>`,
    iconSize: [box, box],
    iconAnchor: [half, half],
    popupAnchor: [0, -half],
  });
}

function buildVesselPopupHtml(v) {
  const col = vesselColor(v);
  const clsLabel = VESSEL_CLASSES[v.vesselClass]?.label || 'Unknown';
  const mtUrl = v.mmsi ? `https://www.marinetraffic.com/en/ais/details/ships/mmsi:${encodeURIComponent(v.mmsi)}` : '';
  const vfUrl = v.mmsi ? `https://www.vesselfinder.com/vessels/details/${encodeURIComponent(v.mmsi)}` : '';
  const courseStr = v.heading !== null ? `${v.heading}° (HDG)` : (v.cog !== null ? `${v.cog.toFixed(0)}° (COG)` : '—');
  return `
    <div style="font-family:'JetBrains Mono',monospace;font-size:10px;color:#E8E8EC;min-width:235px;line-height:1.45;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;border-bottom:1px solid #2A2A32;padding-bottom:3px;margin-bottom:4px;">
        <strong style="font-size:11px;color:${col};">${esc(v.name)}</strong>
        <span style="display:flex;gap:3px;align-items:center;">
          <span style="color:#C2994A;border:1px solid rgba(194,153,74,0.5);padding:0 3px;font-size:8px;">${esc(v.echelonBadge || 'OPS')}</span>
          <span style="color:${col};border:1px solid ${col};padding:0 3px;font-size:8px;">${esc(clsLabel)}</span>
        </span>
      </div>
      <div><span style="color:#5E5E68;">MMSI / IMO:</span> <span>${esc(v.mmsi || '—')}${v.imo ? ` / ${esc(v.imo)}` : ''}</span></div>
      <div><span style="color:#5E5E68;">Callsign / Flag:</span> <span>${esc(v.callsign || '—')}${v.flag ? ` · ${esc(v.flag)}` : ''}</span></div>
      <div><span style="color:#5E5E68;">Type:</span> <span>${esc(v.typeLabel)}${v.typeCode ? ` (AIS ${v.typeCode})` : ''}${v.heuristic ? ' *' : ''}</span></div>
      <div><span style="color:#5E5E68;">Spd / Crs:</span> <span>${v.sog !== null ? `${v.sog.toFixed(1)} kt` : '—'} · ${esc(courseStr)}</span></div>
      <div><span style="color:#5E5E68;">Dest / ETA:</span> <span style="color:#A9B4DF;">${esc(v.destination || '—')}${v.eta ? ` (${esc(v.eta)})` : ''}</span></div>
      <div><span style="color:#5E5E68;">Seen:</span> <span>${esc(formatSeenAge(v.seen))}${v.seen ? ` · ${esc(v.seen.replace('T', ' ').slice(0, 19))}` : ''}</span></div>
      <div style="margin-top:5px;padding-top:4px;border-top:1px solid #1E1E24;display:flex;justify-content:space-between;align-items:center;gap:6px;">
        <span style="color:#E6C987;font-size:8px;">AIS-REPORTED ONLY</span>
        <span style="display:flex;gap:6px;">
          ${mtUrl ? `<a href="${esc(mtUrl)}" target="_blank" rel="noopener noreferrer" style="color:#5D7F9E;text-decoration:underline;">MT ↗</a>` : ''}
          ${vfUrl ? `<a href="${esc(vfUrl)}" target="_blank" rel="noopener noreferrer" style="color:#4aa3ff;text-decoration:underline;">VF ↗</a>` : ''}
        </span>
      </div>
    </div>
  `;
}

function renderMaritimeLayer() {
  updateMaritimeHudOverlay();
  if (!tmState.map || !tmState.maritimeGroup) return;
  tmState.maritimeGroup.clearLayers();
  tmState.maritimeMarkers.clear();
  if (!tmState.layers.maritime) return;

  const snap = getMaritimeLayerSnapshot();
  const curZoom = tmState.map.getZoom();
  snap.filtered.forEach(v => {
    if (!Number.isFinite(v.lat) || !Number.isFinite(v.lon)) return;
    const marker = window.L.marker([v.lat, v.lon], {
      icon: buildVesselIcon(v, curZoom),
      zIndexOffset: v.vesselClass === 'mil_gov' ? 500 : (v.vesselClass === 'commercial' ? 150 : 80),
    });
    marker.bindPopup(() => buildVesselPopupHtml(v), { className: 'gtrax-tm-popup', maxWidth: 300 });
    marker.addTo(tmState.maritimeGroup);
    if (v.mmsi) tmState.maritimeMarkers.set(v.mmsi, marker);
  });
}

function mountMaritimeMonitorPanel() {
  if (!tmState.layers.maritime) return;
  renderMaritimeMonitor({
    hostId: 'maritime-monitor-root',
    onSelectPreset: preset => {
      if (tmState.map && preset) {
        tmState.suppressMoveSyncUntil = Date.now() + 900;
        tmState.viewportLabel = preset.label;
        tmState.map.setView([preset.lat, preset.lon], preset.zoom || 8, { animate: true });
      }
    },
    onUseCurrentView: () => {
      if (tmState.map) {
        syncMaritimeToViewport(tmState.map.getBounds(), { label: 'Observed Map Area', force: true });
      } else {
        fetchMaritimeData({ force: true });
      }
    },
  });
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

function passesTimeWindow(rawTs, nowMs = Date.now()) {
  const tw = tmState.timeWindow || 'all';
  if (tw === 'all') return true;
  if (!rawTs) return true;
  const dt = new Date(rawTs);
  if (Number.isNaN(dt.getTime())) return true;
  const days = tw === '7d' ? 7 : 30;
  return (nowMs - dt.getTime()) <= days * 86400000;
}

function applyTmWindowButtonStyles(host) {
  host.querySelectorAll('[data-tm-window]').forEach(b => {
    const active = b.dataset.tmWindow === tmState.timeWindow;
    b.className = `px-1.5 py-0.5 border text-[9px] font-mono uppercase transition ${active ? 'border-[#00d4ff] bg-[#07161C] text-[#00d4ff]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}`;
  });
}

function renderGroundLayer() {
  if (!tmState.map || !tmState.groundGroup) return;
  tmState.groundGroup.clearLayers();
  if (!tmState.layers.ground) return;

  const events = parseEventSymbols(state.data || {});
  const _twNow = Date.now();
  events.forEach(ev => {
    if (!passesTimeWindow(ev.date || ev.dtg || ev.timestamp, _twNow)) return;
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

  // Airspace Restrictions: Havana FIR (MUFH) FAA Prohibition + NSGB Reserved Block (UNCLASSIFIED // OSINT)
  (d.airspaceRestrictions || []).forEach(ar => {
    const col = ar.color || '#ff5a5f';
    let cdStr = '';
    if (ar.expiryIso) {
      const diffMs = Date.parse(ar.expiryIso) - Date.now();
      if (Number.isFinite(diffMs)) {
        if (diffMs > 0) {
          const hrs = Math.floor(diffMs / 3600000);
          const mins = Math.floor((diffMs % 3600000) / 60000);
          cdStr = `T-${hrs}h ${mins}m remaining`;
        } else {
          cdStr = 'WINDOW EXPIRED — CHECK FOR EXTENSION';
        }
      }
    }
    const popupHtml = `<div style="font-family:'JetBrains Mono',monospace;font-size:10px;color:#E8E8EC;max-width:270px;line-height:1.45;">
      <div style="color:${col};font-weight:700;border-bottom:1px solid #2A2A32;padding-bottom:3px;margin-bottom:3px;">${esc(ar.name)}</div>
      <div><span style="color:#5E5E68;">Status:</span> <strong style="color:${col};">${esc(ar.status || '')}</strong></div>
      ${cdStr ? `<div><span style="color:#5E5E68;">Countdown:</span> <span style="color:#f5c542;">${esc(cdStr)}</span></div>` : ''}
      ${ar.notamId ? `<div><span style="color:#5E5E68;">NOTAM:</span> <strong style="color:#00d4ff;">${esc(ar.notamId)}</strong></div>` : ''}
      ${ar.easaBulletin ? `<div><span style="color:#5E5E68;">EASA:</span> <span style="color:#f5c542;">${esc(ar.easaBulletin)}</span></div>` : ''}
      <div><span style="color:#5E5E68;">Altitude:</span> ${esc(ar.altitude || '—')}</div>
      <div><span style="color:#5E5E68;">Window:</span> ${esc(ar.window || '—')}</div>
      <div style="color:#C7C7CF;margin-top:3px;">${esc(ar.appliesTo || '')}</div>
      <div style="margin-top:5px;padding-top:4px;border-top:1px solid #1E1E24;display:flex;justify-content:space-between;align-items:center;">
        <span style="color:#43d98a;font-size:8.5px;">${esc(ar.grade || 'A-1')} · OSINT</span>
        <button type="button" onclick="window.__gtraxOpenDossier && window.__gtraxOpenDossier('${esc(d.id)}','${esc(ar.tab || 'marketsTickers')}')" style="color:#4aa3ff;text-decoration:underline;background:none;border:none;padding:0;cursor:pointer;font-family:inherit;font-size:9.5px;">Dossier →</button>
      </div>
    </div>`;
    let layer = null;
    if (ar.type === 'polygon' && Array.isArray(ar.coords) && ar.coords.length >= 3) {
      layer = window.L.polygon(ar.coords, {
        color: col, weight: 1.8, opacity: 0.85, fillColor: col, fillOpacity: 0.08, dashArray: '6 4',
      });
    } else if (ar.type === 'circle' && Number.isFinite(ar.lat) && Number.isFinite(ar.lon)) {
      layer = window.L.circle([ar.lat, ar.lon], {
        radius: ar.radiusMeters || 22500, color: col, weight: 1.8, opacity: 0.9, fillColor: col, fillOpacity: 0.10, dashArray: '4 3',
      });
    }
    if (layer) {
      layer.bindTooltip(`${esc(ar.name)}${cdStr ? ` · ${esc(cdStr)}` : ''}`, { sticky: true });
      layer.bindPopup(popupHtml, { className: 'gtrax-tm-popup', maxWidth: 300 });
      layer.addTo(tmState.scenarioGroup);
    }
  });

  // Approximate OSINT Strike Zones (with Prominent Confirmed Casualty Count + BDA status)
  (d.strikeZones || []).forEach(sz => {
    if (!Number.isFinite(sz.lat) || !Number.isFinite(sz.lon)) return;
    const zoneCircle = window.L.circle([sz.lat, sz.lon], {
      radius: sz.radiusMeters || 1200,
      color: '#ff5a5f',
      weight: 2.2,
      opacity: 0.95,
      fillColor: '#ff5a5f',
      fillOpacity: 0.22,
      dashArray: '4 3',
    });
    const freshBadge = freshnessBadgeHtml(sz.lastUpdated || sz.strikeDtg, { compact: true });
    const szPopup = `<div style="font-family:'JetBrains Mono',monospace;font-size:10px;color:#E8E8EC;min-width:250px;max-width:300px;line-height:1.45;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;border-bottom:1px solid #ff5a5f;padding-bottom:3px;margin-bottom:4px;">
        <strong style="color:#ff8a8e;">${esc(sz.name)}</strong>
        ${freshBadge}
      </div>
      <div style="background:#241013;border:1px solid rgba(255,90,95,0.75);padding:5px 6px;margin-bottom:5px;">
        <div style="color:#ff8a8e;font-size:8.5px;font-weight:700;letter-spacing:0.04em;">CONFIRMED CASUALTY COUNT</div>
        <div style="color:#FFFFFF;font-size:11px;font-weight:700;margin:1px 0;">${esc(sz.casualtyHeadline || 'Pending official count')}</div>
        <div style="color:#f5c542;font-size:8px;font-weight:600;">${esc(sz.casualtyBanner || 'PENDING INDEPENDENT VERIFICATION')}</div>
        <div style="color:#C7C7CF;font-size:8px;margin-top:2px;">${esc(sz.casualtySource || '')}</div>
      </div>
      <div style="color:#f5c542;font-size:8.5px;margin-bottom:3px;">⚠ ${esc(sz.precisionLabel || 'APPROX. OSINT ZONE')}</div>
      <div style="color:#C7C7CF;margin-bottom:3px;">${esc(sz.detail || '')}</div>
      <div><span style="color:#5E5E68;">BDA:</span> <span style="color:#E6C987;">${esc(sz.bdaStatus || 'Pending BDA')}</span></div>
      ${sz.oobSummary ? `<div style="margin-top:2px;"><span style="color:#5E5E68;">OOB (OSINT):</span> <span style="color:#A9B4DF;">${esc(sz.oobSummary)}</span></div>` : ''}
      <div><span style="color:#5E5E68;">Strike DTG:</span> <span>${esc(sz.strikeDtg || '—')}</span> · <span style="color:#54A47D;">${esc(sz.evidenceGrade || '—')}</span></div>
      <div style="margin-top:6px;padding-top:4px;border-top:1px solid #1E1E24;display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <button type="button" onclick="window.__gtraxZoomHavana && window.__gtraxZoomHavana()" style="color:#00d4ff;background:#071A21;border:1px solid rgba(0,212,255,0.55);padding:2px 6px;cursor:pointer;font-family:inherit;font-size:9px;">Zoom Havana</button>
        <button type="button" onclick="window.__gtraxOpenDossier && window.__gtraxOpenDossier('${esc(d.id)}','${esc(sz.tab || 'defenseTerrain')}')" style="color:#4aa3ff;text-decoration:underline;background:none;border:none;padding:0;cursor:pointer;font-family:inherit;font-size:9.5px;">Open SC-23 →</button>
      </div>
    </div>`;
    zoneCircle.bindTooltip(`STRIKE ZONE (APPROX. OSINT) · ${esc(sz.casualtyHeadline || '')} · ${esc(sz.casualtyBanner || '')}`, { sticky: true });
    zoneCircle.bindPopup(szPopup, { className: 'gtrax-tm-popup', maxWidth: 320 });
    zoneCircle.addTo(tmState.scenarioGroup);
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


const INACTIVE_RESTRICTION_STATUSES = new Set(['inactive', 'expired', 'superseded']);

function evaluateRestrictionState(item, nowMs = Date.now()) {
  if (!item) return { bucket: 'inactive', label: 'Inactive' };
  const st = String(item.status || '').toLowerCase();
  if (st === 'unverified_extension' || item.isExtensionWarningOnly) {
    return { bucket: 'unverified_ext', label: 'Unverified Extension' };
  }
  if (INACTIVE_RESTRICTION_STATUSES.has(st)) {
    return { bucket: 'inactive', label: st.toUpperCase() };
  }
  const fromMs = item.validFromUtc ? Date.parse(item.validFromUtc) : NaN;
  const untilMs = item.validUntilUtc ? Date.parse(item.validUntilUtc) : NaN;
  if (Number.isFinite(fromMs) && nowMs < fromMs) {
    return { bucket: 'inactive', label: 'SCHEDULED / NOT YET ACTIVE' };
  }
  if (Number.isFinite(untilMs) && nowMs > untilMs) {
    return { bucket: 'inactive', label: 'EXPIRED' };
  }
  const labelMap = {
    active: 'ACTIVE',
    advisory: 'ADVISORY',
    warning_area: 'WARNING AREA',
  };
  return { bucket: 'active', label: labelMap[st] || 'ACTIVE' };
}

function getRestrictionsOverlayCounts(nowMs = Date.now()) {
  const ov = state.data?.restrictionsOverlay;
  const items = Array.isArray(ov?.items) ? ov.items : [];
  let active = 0, inactive = 0, unverifiedExt = 0;
  items.forEach(item => {
    const ev = evaluateRestrictionState(item, nowMs);
    if (ev.bucket === 'active') active += 1;
    else if (ev.bucket === 'unverified_ext') unverifiedExt += 1;
    else inactive += 1;
  });
  return { active, inactive, unverifiedExt, total: items.length };
}

function buildRestrictionPopupHtml(item, evalState, disclaimer) {
  const srcHref = safeUrl(item.sourceUrl || '');
  const badgeColor =
    evalState.bucket === 'unverified_ext' ? '#f5c542' :
    evalState.bucket === 'inactive' ? '#8E8E98' :
    item.status === 'advisory' ? '#e09f3e' :
    item.status === 'warning_area' ? '#f5c542' : '#ff5a5f';
  const carriers = Array.isArray(item.carrierStatus) && item.carrierStatus.length
    ? `<div class="mt-1.5 pt-1 border-t border-[#1E1E24]"><div class="text-[9px] font-mono uppercase text-[#8E8E98]">Carrier / Operator Impact</div><ul class="mt-0.5 space-y-0.5 text-[10px] text-[#C7C7CF] list-disc pl-3.5">${item.carrierStatus.map(c => `<li>${esc(c)}</li>`).join('')}</ul></div>`
    : '';
  return `
    <div class="font-sans text-[11px] leading-snug max-w-[300px]">
      <div class="flex items-center justify-between gap-2 mb-1">
        <span class="font-mono text-[9px] uppercase tracking-wider px-1.5 py-0.5 border" style="border-color:${badgeColor};color:${badgeColor}">${esc(evalState.label)}</span>
        <span class="font-mono text-[9px] text-[#6E6E7A] uppercase">${esc(item.domain || 'overlay')}</span>
      </div>
      <div class="font-semibold text-[#E8E8EC] mb-1">${esc(item.title || item.code || 'Restriction')}</div>
      <div class="text-[10px] text-[#A0A0AC] space-y-0.5">
        <div><strong class="text-[#8E8E98]">Scope / Alt:</strong> ${esc(item.altitudeOrScope || 'N/A')}</div>
        <div><strong class="text-[#8E8E98]">Valid Window:</strong> ${esc(item.windowLabel || `${item.validFromUtc || '?'} → ${item.validUntilUtc || 'Open-ended'}`)}</div>
        <div class="font-mono text-[9px] text-[#6E6E7A]">UTC: ${esc(item.validFromUtc || '—')} → ${esc(item.validUntilUtc || 'OPEN')}</div>
      </div>
      ${item.notes ? `<div class="mt-1.5 text-[10px] text-[#C7C7CF]">${esc(item.notes)}</div>` : ''}
      ${carriers}
      ${srcHref ? `<div class="mt-1.5"><a href="${esc(srcHref)}" target="_blank" rel="noopener noreferrer" class="font-mono text-[10px] text-[#8BB4D9] underline">Primary Source: ${esc(item.sourceLabel || srcHref)} ↗</a></div>` : ''}
      <div class="mt-1.5 pt-1 border-t border-[#1E1E24] font-mono text-[8.5px] uppercase text-[#9E7A38]">Approximate OSINT Zone — ${esc(disclaimer || 'Not for navigation')}</div>
    </div>
  `;
}

function renderRestrictionsLayer() {
  if (!tmState.map || !tmState.restrictionsGroup) return;
  tmState.restrictionsGroup.clearLayers();
  const countEl = document.getElementById('tm-restr-count');
  const nowMs = Date.now();
  const counts = getRestrictionsOverlayCounts(nowMs);
  if (countEl) countEl.textContent = String(counts.active);
  if (!tmState.layers.restrictions) return;

  const ov = state.data?.restrictionsOverlay;
  const items = Array.isArray(ov?.items) ? ov.items : [];
  const disclaimer = ov?.disclaimer || 'NOT FOR NAVIGATION';
  let mufhVisible = false;

  items.forEach(item => {
    const ev = evaluateRestrictionState(item, nowMs);
    if (ev.bucket === 'inactive' && !tmState.layers.showInactiveRestrictions) return;
    if (ev.bucket === 'inactive' && !passesTimeWindow(item.validUntilUtc || item.validFromUtc, nowMs)) return;
    if (ev.bucket === 'unverified_ext' && !tmState.layers.showUnverifiedExtensions) return;
    if (item.id === 'mufh-kicz-a0060-26' || item.id === 'mufh-kicz-a0059-26') mufhVisible = true;

    const strokeColor =
      ev.bucket === 'inactive' ? '#6E6E7A' :
      ev.bucket === 'unverified_ext' ? '#f5c542' :
      (item.color || '#ff5a5f');
    const dash =
      ev.bucket === 'inactive' ? '3,5' :
      ev.bucket === 'unverified_ext' ? '4,4' :
      (item.dashArray || '6,4');
    const fillOp = ev.bucket === 'inactive' ? 0.06 : (item.fillOpacity ?? 0.14);
    const popupHtml = buildRestrictionPopupHtml(item, ev, disclaimer);

    let layer = null;
    if (item.geometryType === 'polygon' && Array.isArray(item.coords) && item.coords.length >= 3) {
      layer = window.L.polygon(item.coords, {
        color: strokeColor,
        weight: ev.bucket === 'inactive' ? 1 : 1.75,
        dashArray: dash,
        fillColor: strokeColor,
        fillOpacity: fillOp,
      });
    } else if (item.geometryType === 'circle' && Number.isFinite(item.lat) && Number.isFinite(item.lon)) {
      layer = window.L.circle([item.lat, item.lon], {
        radius: item.radiusMeters || 22530,
        color: strokeColor,
        weight: ev.bucket === 'inactive' ? 1 : 1.5,
        dashArray: dash,
        fillColor: strokeColor,
        fillOpacity: fillOp,
      });
    } else if (Number.isFinite(item.lat) && Number.isFinite(item.lon)) {
      const icon = window.L.divIcon({
        className: 'gtrax-tm-plane-icon',
        html: `<div style="display:inline-flex;align-items:center;gap:4px;padding:1px 5px;border:1px ${ev.bucket === 'unverified_ext' ? 'dashed' : 'solid'} ${strokeColor};background:rgba(13,13,16,0.92);color:${strokeColor};font-family:'JetBrains Mono',monospace;font-size:8.5px;white-space:nowrap;">${esc(item.code || 'NOTE')}</div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });
      layer = window.L.marker([item.lat, item.lon], { icon });
    }
    if (layer) {
      layer.bindPopup(popupHtml, { className: 'gtrax-tm-popup', maxWidth: 320 });
      layer.addTo(tmState.restrictionsGroup);
    }
  });

  if (mufhVisible && Array.isArray(ov?.corridors)) {
    ov.corridors.forEach(cor => {
      if (!Array.isArray(cor.coords) || cor.coords.length < 2) return;
      const isDirect = cor.type === 'direct';
      window.L.polyline(cor.coords, {
        color: isDirect ? '#4aa3ff' : '#f5c542',
        weight: isDirect ? 1.2 : 1.0,
        opacity: isDirect ? 0.65 : 0.45,
        dashArray: isDirect ? '4,4' : '2,5',
      }).bindTooltip(`${cor.name} (approx. OSINT corridor)`, { sticky: true }).addTo(tmState.restrictionsGroup);
    });
  }
}

function syncAllLayers({ panToSector = false } = {}) {
  if (!tmState.map) return;
  renderAirLayer();
  renderMaritimeLayer();
  renderGroundLayer();
  renderHqsLayer();
  renderScenarioNodesLayer();
  renderRestrictionsLayer();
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
  if (tmState.maritimeMoveDebounceId) {
    clearTimeout(tmState.maritimeMoveDebounceId);
    tmState.maritimeMoveDebounceId = null;
  }
  if (tmState.restrictionsTimerId) {
    clearInterval(tmState.restrictionsTimerId);
    tmState.restrictionsTimerId = null;
  }
  if (tmState.map) {
    try {
      const c = tmState.map.getCenter();
      if (c && Number.isFinite(c.lat) && Number.isFinite(c.lng)) tmState.lastCenter = [c.lat, c.lng];
      const z = tmState.map.getZoom();
      if (Number.isFinite(z)) tmState.lastZoom = z;
    } catch (_) {}
    try { tmState.map.remove(); } catch (_) {}
    tmState.map = null;
    tmState.containerEl = null;
    tmState.airGroup = null;
    tmState.maritimeGroup = null;
    tmState.groundGroup = null;
    tmState.hqGroup = null;
    tmState.scenarioGroup = null;
    tmState.restrictionsGroup = null;
  }
}

export function panTacticalMapToTheater(lat, lon, zoom = 6, label = '') {
  if (!tmState.map || !Number.isFinite(lat) || !Number.isFinite(lon)) return false;
  tmState.viewportLabel = label || 'Observed Map Area';
  tmState.suppressMoveSyncUntil = Date.now() + 900;
  tmState.map.setView([lat, lon], zoom, { animate: true });
  setTimeout(() => {
    scheduleViewportAirSync({ label: tmState.viewportLabel, force: true, delayMs: 0 });
    scheduleViewportMaritimeSync({ label: tmState.viewportLabel, force: true, delayMs: 0 });
  }, 260);
  return true;
}


function applyTmLayerButtonStyles(host) {
  const styles = {
    air: ['border-[#54A47D] bg-[#102019] text-[#E8E8EC]', 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'],
    ground: ['border-[#E09F3E] bg-[#1D1508] text-[#E8E8EC]', 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'],
    hqs: ['border-[#C47E2C] bg-[#1A1208] text-[#E8E8EC]', 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'],
    maritime: ['border-[#4aa3ff] bg-[#0E1824] text-[#E8E8EC]', 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'],
    scenario: ['border-[#4aa3ff] bg-[#0E1824] text-[#E8E8EC]', 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'],
    restrictions: ['border-[#ff5a5f] bg-[#1F0F12] text-[#E8E8EC]', 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'],
    showInactiveRestrictions: ['border-[#8E8E98] bg-[#1A1A20] text-[#E8E8EC]', 'border-[#2A2A32] bg-[#08080A] text-[#6E6E7A]'],
    showUnverifiedExtensions: ['border-[#f5c542] bg-[#221B10] text-[#f5c542]', 'border-[#2A2A32] bg-[#08080A] text-[#6E6E7A]'],
  };
  host.querySelectorAll('[data-tm-layer]').forEach(btn => {
    const k = btn.dataset.tmLayer;
    if (!k || !styles[k]) return;
    const [onCls, offCls] = styles[k];
    const base = 'px-2 py-0.5 border text-[9px] font-mono uppercase transition ';
    btn.className = base + (tmState.layers[k] ? onCls : offCls);
    btn.setAttribute('aria-pressed', String(Boolean(tmState.layers[k])));
  });
}

function updateTmLegendVisibility(host) {
  const legendEl = host.querySelector('#tm-legend-bar');
  if (legendEl) legendEl.classList.toggle('hidden', !tmState.layers.showLegend);
}

function updateTmAuxPanels(host) {
  const advEl = host.querySelector('#tm-ground-advisories');
  if (advEl) advEl.classList.toggle('hidden', !tmState.layers.ground);
  const mmEl = host.querySelector('#maritime-monitor-root');
  if (mmEl) {
    mmEl.classList.toggle('hidden', !tmState.layers.maritime);
    if (tmState.layers.maritime) mountMaritimeMonitorPanel();
  }
}

export function renderTacticalMap(hostId = 'tactical-map-root') {
  const host = document.getElementById(hostId);
  if (!host) return;

  const snap = getAirspaceLayerSnapshot();
  const restrCounts = getRestrictionsOverlayCounts();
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
          <button type="button" data-tm-layer="maritime" class="px-2 py-0.5 border text-[9px] font-mono uppercase transition ${tmState.layers.maritime ? 'border-[#4aa3ff] bg-[#0E1824] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'}">MARITIME (AIS) <span id="tm-ais-count" class="ml-0.5 text-[#4aa3ff]">${getMaritimeLayerSnapshot().filtered.length}</span></button>
          <button type="button" data-tm-layer="scenario" class="px-2 py-0.5 border text-[9px] font-mono uppercase transition ${tmState.layers.scenario ? 'border-[#4aa3ff] bg-[#0E1824] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'}">SCENARIO NODES <span class="ml-0.5 text-[#4aa3ff]">${esc(tmState.activeScenarioId)}</span></button>
          <button type="button" data-tm-layer="restrictions" class="px-2 py-0.5 border text-[9px] font-mono uppercase transition ${tmState.layers.restrictions ? 'border-[#ff5a5f] bg-[#1F0F12] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'}">RESTRICTIONS <span id="tm-restr-count" class="ml-0.5 text-[#ff5a5f]">${restrCounts.active}</span></button>
          <button type="button" data-tm-layer="showInactiveRestrictions" class="px-2 py-0.5 border text-[9px] font-mono uppercase transition ${tmState.layers.showInactiveRestrictions ? 'border-[#8E8E98] bg-[#1A1A20] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#08080A] text-[#6E6E7A]'}" title="Show expired, inactive, or superseded historical restrictions">SHOW INACTIVE / EXPIRED (${restrCounts.inactive})</button>
          <button type="button" data-tm-layer="showUnverifiedExtensions" class="px-2 py-0.5 border text-[9px] font-mono uppercase transition ${tmState.layers.showUnverifiedExtensions ? 'border-[#f5c542] bg-[#221B10] text-[#f5c542]' : 'border-[#2A2A32] bg-[#08080A] text-[#6E6E7A]'}" title="Display unverified extension warnings without auto-extending expired primary NOTAMs">UNVERIFIED EXT (${restrCounts.unverifiedExt})</button>
          <button type="button" id="tm-legend-btn" class="px-2 py-0.5 border border-[#43d98a]/50 bg-[#0D1E16] text-[9px] font-mono uppercase text-[#43d98a]">2525 / JP 5-0</button>
          <span class="ml-1 inline-flex items-center gap-0.5 border-l border-[#2A2A32] pl-1.5" role="group" aria-label="Rolling Time Window">
            <span class="text-[8.5px] font-mono uppercase text-[#6E6E7A] mr-0.5">WIN:</span>
            <button type="button" data-tm-window="7d" class="px-1.5 py-0.5 border text-[9px] font-mono uppercase transition ${tmState.timeWindow === '7d' ? 'border-[#00d4ff] bg-[#07161C] text-[#00d4ff]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}">7d</button>
            <button type="button" data-tm-window="30d" class="px-1.5 py-0.5 border text-[9px] font-mono uppercase transition ${tmState.timeWindow === '30d' ? 'border-[#00d4ff] bg-[#07161C] text-[#00d4ff]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}">30d</button>
            <button type="button" data-tm-window="all" class="px-1.5 py-0.5 border text-[9px] font-mono uppercase transition ${tmState.timeWindow === 'all' ? 'border-[#00d4ff] bg-[#07161C] text-[#00d4ff]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}">All</button>
          </span>
          <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[8.5px] font-mono uppercase text-[#6E6E7A]" title="FAA Boundary_Airspace &amp; MIRTA layers are opt-in and defaulted OFF (deferred) to keep initial load fast.">FAA/MIRTA: OFF</span>
        </div>
        <div class="flex flex-wrap items-center gap-1.5 text-[9px] font-mono">
          <button type="button" id="tm-follow-btn" class="px-2 py-0.5 border text-[9px] font-mono uppercase transition ${snap.followMapView ? 'border-[#54A47D] bg-[#102019] text-[#54A47D]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]'}" title="Auto-fetch live ADS-B traffic for the currently viewed map area">${snap.followMapView ? 'FOLLOW VIEW: ON' : 'FOLLOW VIEW: OFF'}</button>
          <button type="button" id="tm-center-btn" class="px-2 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[#54A47D] hover:text-[#E8E8EC]">Center Sector ⌖</button>
          <button type="button" id="tm-refresh-btn" class="px-2 py-0.5 border border-[#2F7D57] bg-[#102019] text-[#54A47D] hover:text-[#E8E8EC]">Refresh ADS-B</button>
        </div>
      </div>

        <div id="tm-legend-bar" class="${tmState.layers.showLegend ? '' : 'hidden '}px-3 py-1 border-b border-[#1E1E24] bg-[#07080C] flex flex-wrap items-center gap-3 font-mono text-[9px] text-[#C7C7CF]">
          <span class="text-[#43d98a] font-semibold">UNCLASSIFIED // OSINT</span>
          <span><span class="inline-block w-2.5 h-2 rounded-[2px] border border-[#4aa3ff] bg-[#4aa3ff]/25 mr-1 align-middle"></span>Friendly / Partner (US)</span>
          <span><span class="inline-block w-2 h-2 rotate-45 border border-[#ff5a5f] bg-[#ff5a5f]/25 mr-1 align-middle"></span>Hostile / Target Infra</span>
          <span><span class="inline-block w-2 h-2 border border-[#43d98a] bg-[#43d98a]/25 mr-1 align-middle"></span>Neutral / SLOC</span>
          <span><span class="inline-block w-2 h-2 rounded-full border border-dashed border-[#f5c542] bg-[#f5c542]/25 mr-1 align-middle"></span>Unknown / Unverified</span>
          <span class="text-[#5E5E68] ml-auto">AO / AI (dashed) · COG · NAI · SLOC · DIME / PMESII-PT</span>
        </div>
      <!-- Leaflet Map Container -->
      <div class="w-full flex-1 min-h-[340px] bg-[#050507] relative">
        <div id="tm-leaflet-canvas" class="w-full h-full min-h-[340px] bg-[#050507]"></div>
        <div class="absolute top-2 right-2 z-[450] flex flex-col items-end gap-1">
          <div id="tm-air-hud"></div>
          <div id="tm-ais-hud"></div>
        </div>
      </div>

      <!-- Ground / Public-Safety Advisory Quick-Links -->
        <div id="tm-ground-advisories" class="${tmState.layers.ground ? '' : 'hidden '}px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#1E1E24] bg-[#0A0B0F] text-[9px] font-mono">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="text-[#54A47D] uppercase tracking-wider">Official Public-Safety Advisories:</span>
            ${advLinks.map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer" class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[#C7C7CF] hover:text-[#E8E8EC] hover:border-[#5D7F9E]">${esc(l.label)}</a>`).join('')}
          </div>
          <span class="text-[#5E5E68]">Zoom ≥11 auto-shows callsign &amp; altitude pills • Official advisories only (no LE scanners)</span>
        </div>

      <!-- Live Maritime (AIS) Monitor Panel -->
      <div id="maritime-monitor-root" class="${tmState.layers.maritime ? '' : 'hidden'}"></div>
    </div>
  `;

  // Wire buttons (IN-PLACE updates — NEVER destroy map or reset center/zoom on toggle)
  host.querySelectorAll('[data-tm-layer]').forEach(btn => btn.addEventListener('click', () => {
    const k = btn.dataset.tmLayer;
    if (!k) return;
    tmState.layers[k] = !tmState.layers[k];
    applyTmLayerButtonStyles(host);
    if (k === 'air') renderAirLayer();
    else if (k === 'ground') { renderGroundLayer(); updateTmAuxPanels(host); }
    else if (k === 'hqs') renderHqsLayer();
    else if (k === 'scenario') renderScenarioNodesLayer();
    else if (k === 'restrictions' || k === 'showInactiveRestrictions' || k === 'showUnverifiedExtensions') renderRestrictionsLayer();
    else if (k === 'maritime') {
      renderMaritimeLayer();
      updateTmAuxPanels(host);
      if (tmState.layers.maritime && tmState.map) {
        syncMaritimeToViewport(tmState.map.getBounds(), { label: tmState.viewportLabel || 'Observed Map Area', force: false });
      }
    }
  }));
  host.querySelectorAll('[data-tm-window]').forEach(btn => btn.addEventListener('click', () => {
    const win = btn.dataset.tmWindow;
    if (!win || win === tmState.timeWindow) return;
    tmState.timeWindow = win;
    applyTmWindowButtonStyles(host);
    renderGroundLayer();
    renderRestrictionsLayer();
  }));
  document.getElementById('tm-follow-btn')?.addEventListener('click', () => {
    const next = !getFollowMapView();
    setFollowMapView(next);
    updateAirHudOverlay();
    if (next) {
      scheduleViewportAirSync({ force: true, delayMs: 0 });
      scheduleViewportMaritimeSync({ force: true, delayMs: 0 });
    }
  });
  document.getElementById('tm-center-btn')?.addEventListener('click', () => {
    syncAllLayers({ panToSector: true });
  });
  document.getElementById('tm-legend-btn')?.addEventListener('click', () => {
    tmState.layers.showLegend = !tmState.layers.showLegend;
    updateTmLegendVisibility(host);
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
  const initialCenter = Array.isArray(tmState.lastCenter) ? tmState.lastCenter : [snap.lat || 33.92, snap.lon || -118.35];
  const initialZoom = Number.isFinite(tmState.lastZoom) ? tmState.lastZoom : (snap.dist <= 20 ? 11 : snap.dist <= 40 ? 10 : 9);
  const map = window.L.map(canvasEl, {
    center: initialCenter,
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
  tmState.maritimeGroup = window.L.layerGroup().addTo(map);
  tmState.groundGroup = window.L.layerGroup().addTo(map);
  tmState.hqGroup = window.L.layerGroup().addTo(map);
  tmState.scenarioGroup = window.L.layerGroup().addTo(map);
  tmState.restrictionsGroup = window.L.layerGroup().addTo(map);
  if (tmState.restrictionsTimerId) clearInterval(tmState.restrictionsTimerId);
  tmState.restrictionsTimerId = setInterval(() => {
    try { renderRestrictionsLayer(); } catch (_) {}
  }, 60000);

  map.on('zoomend', () => {
    try { tmState.lastZoom = map.getZoom(); } catch (_) {}
    renderAirLayer();
    renderMaritimeLayer();
  });
  map.on('moveend', () => {
    try {
      const c = map.getCenter();
      if (c && Number.isFinite(c.lat) && Number.isFinite(c.lng)) tmState.lastCenter = [c.lat, c.lng];
      tmState.lastZoom = map.getZoom();
    } catch (_) {}
    renderAirLayer();
    renderMaritimeLayer();
    tmState.viewportLabel = 'Observed Map Area';
    scheduleViewportAirSync({ label: 'Observed Map Area', force: false, delayMs: 600 });
    scheduleViewportMaritimeSync({ label: 'Observed Map Area', force: false, delayMs: 750 });
  });

  if (tmState.activeScenarioId && !tmState.activeDossier) {
    fetchDossier(tmState.activeScenarioId).then(d => {
      if (d) { tmState.activeDossier = d; renderScenarioNodesLayer(); }
    }).catch(() => {});
  }
  syncAllLayers({ panToSector: false });
  mountMaritimeMonitorPanel();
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
  if (!tmState.maritimeListenerBound) {
    tmState.maritimeListenerBound = true;
    registerMaritimeChangeListener(() => {
      if (tmState.map && document.getElementById('tm-leaflet-canvas')) {
        renderMaritimeLayer();
        mountMaritimeMonitorPanel();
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
  tmState.layers.restrictions = true;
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
      renderRestrictionsLayer();
      setTimeout(() => {
        scheduleViewportAirSync({ label: tmState.viewportLabel, force: true, delayMs: 0 });
        scheduleViewportMaritimeSync({ label: tmState.viewportLabel, force: true, delayMs: 0 });
      }, 260);
    }
  }, 220);
}
window.__gtraxFocusScenarioMap = focusTacticalMapOnDossier;
