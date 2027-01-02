// GTRAX v5 — Austere Geostrategic World Map, Live Catalyst Calendar Rail & DTG Scrubber
// Design references: S2 Underground ATAK-COP HUD, DeepStateMap theater presets/corridors, Military Summary DTG scrubber
// Strictly unclassified, open-source, verified snapshot data — zero fabricated troop positions or fake live ticks.
import { state, esc, parseDtgUtc, formatCountdown } from './utils.js?v=3.0b11';
import { MAP_PROJ, WORLD_COUNTRY_PATHS } from './worlddata.js?v=3.0b11';
import { openEquityDeepDive, extractTickerChipsHtml } from './equity.js?v=3.0b11';
import { trackEvent } from './analytics.js?v=3.0b11';
import { INTEL_HQ_NODES } from './intel_hqs.js?v=3.0b11';
import { EVENT_DOMAIN_META, FLOW_TYPE_META, parseEventSymbols, deriveFlowCompromiseAlerts } from './geomap_intel.js?v=3.0b11';
import {
  renderAirspaceMonitor, getAirspaceLayerSnapshot,
  activateAirspaceLayer, deactivateAirspaceLayer, registerAirspaceChangeListener,
  syncAirspaceToViewport, getFollowMapView, resolveAirspaceProxy
} from './airspace_monitor.js?v=3.0b11';
import { renderTacticalMap, destroyTacticalMap, panTacticalMapToTheater, focusAircraftOnTacticalMap } from './tactical_map.js?v=3.0b11';

const W = MAP_PROJ.width;
const H = MAP_PROJ.height;

function proj(lon, lat) {
  const x = ((lon + 180) / 360) * W;
  const cl = Math.max(MAP_PROJ.latBot, Math.min(MAP_PROJ.latTop, lat));
  const y = ((MAP_PROJ.latTop - cl) / (MAP_PROJ.latTop - MAP_PROJ.latBot)) * H;
  return [x, y];
}

function unproj(x, y) {
  const lon = (x / W) * 360 - 180;
  const lat = MAP_PROJ.latTop - (y / H) * (MAP_PROJ.latTop - MAP_PROJ.latBot);
  return [lon, lat];
}

function fmtCoord(lon, lat) {
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lon >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(4)}°${ns} ${Math.abs(lon).toFixed(4)}°${ew}`;
}

// GTRAX v2.54 — Recency cutoff relative to latest snapshot timestamp (fallback Dec 26 26)
function getAnchorMs() {
  const ts = Date.parse(state.data?.meta?.snapshotTimestamp || '');
  return Number.isFinite(ts) ? ts : Date.UTC(2026, 11, 26, 16, 0, 0);
}
function isWithinRecency(ts, recency) {
  if (!recency || recency === 'ALL') return true;
  const ageMs = Math.max(0, getAnchorMs() - (ts || 0));
  if (recency === '24H') return ageMs <= 86400000 * 1.2;
  if (recency === '7D') return ageMs <= 86400000 * 7;
  if (recency === '30D') return ageMs <= 86400000 * 30;
  return true;
}
function eventShapeSvg(ev, x, y, isSel) {
  const meta = EVENT_DOMAIN_META[ev.domain] || { shape: 'circle', color: '#9EB8D4', short: 'EVT' };
  const s = isSel ? 5.2 : 3.9;
  const sw = isSel ? '1.3' : '0.6';
  const sc = isSel ? '#FFFFFF' : '#050507';
  const f = meta.color;
  if (meta.shape === 'triangle') return `<polygon points="${x.toFixed(1)},${(y - s).toFixed(1)} ${(x + s * 0.92).toFixed(1)},${(y + s * 0.78).toFixed(1)} ${(x - s * 0.92).toFixed(1)},${(y + s * 0.78).toFixed(1)}" fill="${f}" stroke="${sc}" stroke-width="${sw}" vector-effect="non-scaling-stroke"/>`;
  if (meta.shape === 'diamond') return `<polygon points="${x.toFixed(1)},${(y - s).toFixed(1)} ${(x + s).toFixed(1)},${y.toFixed(1)} ${x.toFixed(1)},${(y + s).toFixed(1)} ${(x - s).toFixed(1)},${y.toFixed(1)}" fill="${f}" stroke="${sc}" stroke-width="${sw}" vector-effect="non-scaling-stroke"/>`;
  if (meta.shape === 'chevron') return `<polygon points="${x.toFixed(1)},${(y - s * 1.05).toFixed(1)} ${(x + s * 0.85).toFixed(1)},${(y + s * 0.9).toFixed(1)} ${x.toFixed(1)},${(y + s * 0.25).toFixed(1)} ${(x - s * 0.85).toFixed(1)},${(y + s * 0.9).toFixed(1)}" fill="${f}" stroke="${sc}" stroke-width="${sw}" vector-effect="non-scaling-stroke"/>`;
  if (meta.shape === 'hex') return `<polygon points="${x.toFixed(1)},${(y - s).toFixed(1)} ${(x + s * 0.88).toFixed(1)},${(y - s * 0.45).toFixed(1)} ${(x + s * 0.88).toFixed(1)},${(y + s * 0.45).toFixed(1)} ${x.toFixed(1)},${(y + s).toFixed(1)} ${(x - s * 0.88).toFixed(1)},${(y + s * 0.45).toFixed(1)} ${(x - s * 0.88).toFixed(1)},${(y - s * 0.45).toFixed(1)}" fill="${f}" stroke="${sc}" stroke-width="${sw}" vector-effect="non-scaling-stroke"/>`;
  if (meta.shape === 'square') return `<rect x="${(x - s * 0.8).toFixed(1)}" y="${(y - s * 0.8).toFixed(1)}" width="${(s * 1.6).toFixed(1)}" height="${(s * 1.6).toFixed(1)}" fill="${f}" stroke="${sc}" stroke-width="${sw}" vector-effect="non-scaling-stroke"/>`;
  return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(s * 0.82).toFixed(1)}" fill="${f}" stroke="${sc}" stroke-width="${sw}" vector-effect="non-scaling-stroke"/>`;
}
function renderSnapshotPopupHtml() {
  const it = geoState.popupItem;
  if (!it) return '';
  if (it.kind === 'flow_alert') {
    const fm = FLOW_TYPE_META[it.flowType] || { color: '#C47E2C' };
    const statusCol = it.status === 'Compromised' ? '#D64550' : '#E09F3E';
    return `<div id="gm-snapshot-popup" class="md:absolute md:bottom-2 md:left-2 md:w-[370px] z-30 bg-[#0A0A0E]/95 border border-[#2A2A32] p-3 text-[11px] font-mono text-[#E8E8EC] shadow-2xl space-y-1.5 backdrop-blur">
      <div class="flex items-start justify-between gap-2">
        <div class="flex flex-wrap items-center gap-1">
          <span class="px-1.5 py-0.5 text-[9px] font-semibold border" style="border-color:${fm.color};color:${fm.color}">${esc(it.flowType)}</span>
          <span class="px-1.5 py-0.5 text-[9px] font-semibold border" style="border-color:${statusCol};color:${statusCol}">${esc(it.status.toUpperCase())}</span>
        </div>
        <button type="button" id="gm-popup-close" class="px-1.5 py-0.5 border border-[#2A2A32] text-[#8E8E98] hover:text-[#E8E8EC] text-[9px]">&times;</button>
      </div>
      <div class="text-[12px] font-semibold text-[#FFFFFF] leading-snug">${esc(it.title)}</div>
      <div class="text-[10px] text-[#9EB8D4]">DTG: ${esc(it.dtg)} · Trigger: ${esc(it.rowRef || 'LIVE')}</div>
      <div class="text-[10.5px] text-[#C7C7CF] leading-snug">${esc(it.headline)}</div>
      <div class="text-[10px] text-[#E09F3E] border-t border-[#1E1E24] pt-1"><span class="text-[#8E8E98]">Market Corollary:</span> ${esc(it.marketCorollary)}</div>
      <div class="flex flex-wrap items-center justify-between gap-1.5 pt-1 text-[9.5px] border-t border-[#1E1E24]">
        <span class="text-[#8E8E98]">Grade: <span class="text-[#E8E8EC]">${esc(it.evidenceGrade)}</span></span>
        <div class="flex items-center gap-1.5">
          ${it.url ? `<a href="${esc(it.url)}" target="_blank" rel="noopener" class="px-1.5 py-0.5 border border-[#5D7F9E] text-[#9EB8D4] hover:text-white">${esc(it.sourceLabel || 'Source')} ↗</a>` : ''}
          <button type="button" id="gm-popup-jump" data-tab="${esc(it.targetTab || 'monitor')}" data-sub="${esc(it.targetSub || '')}" class="px-1.5 py-0.5 border border-[#2F9E6E] text-[#2F9E6E] hover:bg-[#0D1E16]">Open ${esc(it.rowRef || 'Tab')} →</button>
        </div>
      </div>
    </div>`;
  }
  const em = EVENT_DOMAIN_META[it.domain] || { color: '#9EB8D4' };
  return `<div id="gm-snapshot-popup" class="md:absolute md:bottom-2 md:left-2 md:w-[370px] z-30 bg-[#0A0A0E]/95 border border-[#2A2A32] p-3 text-[11px] font-mono text-[#E8E8EC] shadow-2xl space-y-1.5 backdrop-blur">
    <div class="flex items-start justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1">
        <span class="px-1.5 py-0.5 text-[9px] font-semibold border" style="border-color:${em.color};color:${em.color}">${esc(it.domain)}</span>
        <span class="px-1.5 py-0.5 text-[9px] border border-[#2A2A32] text-[#9EB8D4]">${esc(it.rowRef || it.sourceType)}</span>
      </div>
      <button type="button" id="gm-popup-close" class="px-1.5 py-0.5 border border-[#2A2A32] text-[#8E8E98] hover:text-[#E8E8EC] text-[9px]">&times;</button>
    </div>
    <div class="text-[12px] font-semibold text-[#FFFFFF] leading-snug">${esc(it.headline)}</div>
    <div class="text-[10px] text-[#9EB8D4]">DTG: ${esc(it.dtg)} · ${esc(it.location)}</div>
    <div class="text-[10.5px] text-[#C7C7CF] leading-snug">${esc(it.takeaway)}</div>
    <div class="flex flex-wrap items-center justify-between gap-1.5 pt-1 text-[9.5px] border-t border-[#1E1E24]">
      <span class="text-[#8E8E98]">Grade: <span class="text-[#E8E8EC]">${esc(it.evidenceGrade)}</span></span>
      <div class="flex items-center gap-1.5">
        ${it.url ? `<a href="${esc(it.url)}" target="_blank" rel="noopener" class="px-1.5 py-0.5 border border-[#5D7F9E] text-[#9EB8D4] hover:text-white">${esc(it.sourceLabel || 'Source')} ↗</a>` : ''}
        <button type="button" id="gm-popup-jump" data-tab="${esc(it.targetTab || 'monitor')}" data-sub="${esc(it.targetSub || '')}" class="px-1.5 py-0.5 border border-[#2F9E6E] text-[#2F9E6E] hover:bg-[#0D1E16]">Jump →</button>
      </div>
    </div>
  </div>`;
}

// Compute great-circle / quadratic curved arc path in projected space (splitting antimeridian cleanly)
function buildArcPath(lon1, lat1, lon2, lat2, curveBias = 0.16) {
  // Handle cross-Pacific shortest path
  let dLon = lon2 - lon1;
  if (Math.abs(dLon) > 180) {
    // Route visually via curved upper arc across map without slash
    const [x1, y1] = proj(lon1, lat1);
    const [x2, y2] = proj(lon2, lat2);
    const mx = (x1 + x2) / 2;
    const my = Math.max(18, Math.min(y1, y2) - Math.abs(x2 - x1) * 0.14);
    return `M${x1.toFixed(1)},${y1.toFixed(1)} Q${mx.toFixed(1)},${my.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
  }
  const [x1, y1] = proj(lon1, lat1);
  const [x2, y2] = proj(lon2, lat2);
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  const mx = (x1 + x2) / 2 - (dy / (dist || 1)) * dist * curveBias;
  const my = (y1 + y2) / 2 + (dx / (dist || 1)) * dist * curveBias - Math.min(35, dist * 0.08);
  return `M${x1.toFixed(1)},${y1.toFixed(1)} Q${mx.toFixed(1)},${Math.max(8, Math.min(H - 8, my)).toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
}

// Approximate equirectangular tactical radius ring in SVG units (km → deg lat/lon adjusted by cos(lat))
function buildRingPath(lon, lat, radiusKm, steps = 48) {
  const latDeg = radiusKm / 111.32;
  const cosLat = Math.max(0.25, Math.cos((lat * Math.PI) / 180));
  const lonDeg = radiusKm / (111.32 * cosLat);
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const [x, y] = proj(lon + Math.cos(a) * lonDeg, lat + Math.sin(a) * latDeg);
    pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join('') + 'Z';
}

// Theater jump presets (viewBox x, y, w, h)
const THEATERS = [
  { id: 'global', label: 'Global', vb: [0, 0, 1000, 500] },
  { id: 'europe', label: 'E. Europe', vb: [470, 55, 220, 115] },
  { id: 'eurasia', label: 'Russia / Eurasia', vb: [540, 20, 320, 150] },
  { id: 'mena', label: 'Middle East', vb: [545, 130, 195, 105] },
  { id: 'indopac', label: 'Indo-Pacific', vb: [725, 100, 245, 150] },
  { id: 'sasia', label: 'S. Asia', vb: [650, 120, 175, 145] },
  { id: 'oceania', label: 'Oceania', vb: [765, 245, 215, 170] },
  { id: 'narctic', label: 'N. America / Arctic', vb: [110, 15, 340, 200] },
  { id: 'caribbean', label: 'Caribbean / Cuba', vb: [225, 165, 130, 80] },
  { id: 'samerica', label: 'S. America', vb: [220, 215, 220, 240] },
];

// Strategic Tension & Watch Corridors (open-source watch corridors — NOT fabricated frontlines)
export const TENSION_ZONES = [
  {
    id: 'ZN-UA', name: 'Ukraine / E. Europe Watch Corridor', color: '#9E3A41',
    note: 'Open-source theater corridor — NOT live troop frontline',
    poly: [[22.5, 52.0], [39.5, 52.0], [40.5, 45.0], [30.0, 44.5], [22.5, 47.0]]
  },
  {
    id: 'ZN-HZ', name: 'Strait of Hormuz / Gulf Maritime Corridor', color: '#9E7A38',
    note: 'Open-source shipping/tanker risk corridor',
    poly: [[48.0, 30.2], [58.8, 27.6], [60.2, 23.8], [52.0, 24.0], [48.0, 27.5]]
  },
  {
    id: 'ZN-RS', name: 'Red Sea / Bab el-Mandeb Risk Corridor', color: '#9E7A38',
    note: 'Open-source anti-ship / UAV rerouting corridor',
    poly: [[36.0, 21.8], [43.8, 13.0], [45.2, 11.4], [41.5, 11.5], [34.8, 20.5]]
  },
  {
    id: 'ZN-TW', name: 'Taiwan Strait / ADIZ Watch Zone', color: '#9E3A41',
    note: 'Open-source maritime/aviation watch zone',
    poly: [[116.5, 27.2], [124.2, 27.2], [124.2, 20.2], [116.5, 20.2]]
  },
  {
    id: 'ZN-CU', name: 'Cuba / Florida Straits & Windward Passage Watch', color: '#9E3A41',
    note: 'Open-source maritime/airlift escalation watch (SC-23 / R41)',
    poly: [[-85.2, 24.4], [-73.5, 22.8], [-73.5, 19.2], [-85.2, 19.8]]
  },
  {
    id: 'ZN-BS', name: 'Baltic Subsea Cable Corridor', color: '#5D7F9E',
    note: 'Open-source seabed infrastructure patrol zone',
    poly: [[12.0, 60.5], [29.5, 60.5], [29.5, 54.0], [12.0, 54.0]]
  },
];

// Geolocated Events, Policy Nodes, Industrial/Contract Hubs & Chokepoints (strictly grounded in 13-tab snapshot)
export const MAP_NODES = [
  // KINETIC / FLASHPOINTS (triangle)
  { id: 'EV-UA', label: 'UA / KYIV', name: 'Ukraine–Russia Ceasefire Dispute & Strikes', layer: 'events', sym: 'tri', color: '#9E3A41', lon: 30.52, lat: 50.45, dtg: '242340Z DEC 26', stopKey: '24 DEC 26', theater: 'europe', domain: 'Territorial', confidence: 'B-2 (AP News / OSINT)', flow: 'No direct USD figure — structural NATO/EU replenishment driver', impact: '48-hr Christmas truce dispute sustains ammunition, air-defense & drone supercycle.', links: 'TH-16, TH-10, TH-20 | SC-03 | RHM, SAAB, BAE, RTX', pillars: { policymaker: 'Maintain EU/NATO deterrence supply regardless of tactical truce noise.', capital: 'Stay structurally positioned in EU munitions & IAMD backlogs.', military: 'Track air-raid tempo, UA deep strikes & interceptor burn rates.' }, source: 'https://apnews.com/article/russia-ukraine-war-ceasefire-trump-e3b92129ffc2db9cc4e56f2ef914c482' },
  { id: 'EV-BY', label: 'BY / MINSK', name: 'Belarus Northern Flank Posture', layer: 'events', sym: 'tri', color: '#9E3A41', lon: 27.56, lat: 53.90, dtg: '241200Z DEC 26', stopKey: '24 DEC 26', theater: 'europe', domain: 'Territorial', confidence: 'B-3 (OSINT)', flow: 'Indirect — NATO Eastern Flank readiness capex', impact: 'Northern-flank air/missile warning posture affects Poland & Baltic states.', links: 'TH-16 | CP-04, CP-09 | NATO East', pillars: { policymaker: 'Coordinate Baltic/Polish air-policing & border resilience.', capital: 'Monitor Poland defense-budget disbursements.', military: 'Track SAM/ISR posture along Suwalki corridor.' }, source: 'https://understandingwar.org/' },
  { id: 'EV-IL', label: 'IL / TEL AVIV', name: 'Israel Multi-Front Posture & FMF Policy Watch', layer: 'events', sym: 'tri', color: '#9E3A41', lon: 34.78, lat: 32.08, dtg: '241500Z DEC 26', stopKey: '24 DEC 26', theater: 'mena', domain: 'Territorial', confidence: 'B-2 (Official / Press)', flow: 'U.S. FMF policy alignment watch (multi-year baseline)', impact: 'Sustains multi-tier IAMD interceptor demand and Israeli defense-tech exports.', links: 'TH-10, TH-17, TH-20 | SC-04 | ESLT, RTX', pillars: { policymaker: 'Watch Congressional FMF authorization & regional escalation limits.', capital: 'Track ESLT / Israeli dual-use defense-tech backlog.', military: 'Assess ballistic/drone salvo saturation vs. interceptor inventories.' }, source: 'https://understandingwar.org/' },
  { id: 'EV-IR', label: 'IR / TEHRAN', name: 'Iran Escalation & Gulf Maritime Deterrence', layer: 'events', sym: 'tri', color: '#9E3A41', lon: 51.39, lat: 35.69, dtg: '241800Z DEC 26', stopKey: '24 DEC 26', theater: 'mena', domain: 'Naval / Energy', confidence: 'B-2 (CBO / ISW)', flow: 'CBO Sep 2026 est. $43.6B Iran war ops & $87.6B supplemental req', impact: 'Highest-leverage global oil/LNG risk node; direct tanker war-risk premium.', links: 'TH-12, TH-15, TH-17 | SC-05 | BNO, XLE, BWET', pillars: { policymaker: 'Balance blockade deterrence against global energy-price spillover.', capital: 'Monitor Brent/LNG war-risk premia & tanker freight rates.', military: 'Prioritize MCM, escort destroyers & layered C-UAS in Gulf.' }, source: 'https://www.cbo.gov/system/files/2026-09/62756-Iran.pdf' },
  { id: 'EV-TW', label: 'TW / TAIPEI', name: 'Taiwan Strait Deterrence & Subsea Cable Risk', layer: 'events', sym: 'tri', color: '#9E3A41', lon: 121.56, lat: 25.03, dtg: '100001Z JAN 27', stopKey: '10 JAN 27', theater: 'indopac', domain: 'Cross-Domain', confidence: 'B-2 (Official / Press)', flow: 'Foundry/CoWoS chokepoint — global AI & defense semiconductor supply', impact: 'Blockade or multi-cable cut halts leading-edge logic & CoWoS packaging.', links: 'TH-02, TH-08, TH-14, TH-22 | SC-01 | TSM, ASML, NVDA, LMT', pillars: { policymaker: 'Align allied deterrence & semiconductor contingency planning.', capital: 'Hedge extreme tail risk on TSM/ASML/NVDA supply chains.', military: 'Track PLA NOTAM/NAVAREA closures & outlying-island cable cuts.' }, source: 'https://centrumbalticum.org/bsr-policy-briefing-7-2026' },
  { id: 'EV-SCS', label: 'SCS', name: 'South China Sea Maritime Friction Zone', layer: 'events', sym: 'tri', color: '#9E3A41', lon: 114.50, lat: 14.50, dtg: '240000Z DEC 26', stopKey: '24 DEC 26', theater: 'indopac', domain: 'Naval', confidence: 'B-2 (AIS / OSINT)', flow: 'Global trade transit corridor — indirect freight/insurance exposure', impact: 'Tests freedom-of-navigation deterrence and regional basing access.', links: 'TH-08, TH-13 | CP-02, CP-10 | HII, LMT', pillars: { policymaker: 'Reinforce U.S.-PH/JP/AU maritime domain awareness.', capital: 'Monitor container freight & marine insurance repricing.', military: 'Maintain persistent ISR, USV & surface patrol presence.' }, source: 'https://www.pacom.mil/' },
  { id: 'EV-BS', label: 'BALTIC', name: 'Baltic Subsea Cable & Estlink 2 Corridor', layer: 'events', sym: 'tri', color: '#9E7A38', lon: 21.50, lat: 57.50, dtg: '240000Z DEC 26', stopKey: '24 DEC 26', theater: 'baltic', domain: 'Subsea / Energy', confidence: 'A-2 (EU / NATO)', flow: 'EUR 347M EU cable-security toolbox; NATO Baltic Sentry', impact: 'Shadow-fleet anchor drags test UNCLOS enforcement & subsea resilience.', links: 'TH-22, TH-16 | HP-18 | HII, Fincantieri, XLE', pillars: { policymaker: 'Tighten shadow-fleet sanctions & cable-protection jurisdiction.', capital: 'Subsea sensor, UUV & repair-vessel capex tailwind.', military: 'Deploy acoustic seabed arrays & UUV patrols.' }, source: 'https://centrumbalticum.org/bsr-policy-briefing-7-2026' },
  { id: 'EV-BD', label: 'BD / DHAKA', name: 'Bangladesh AF / China CATIC J-10CE G2G Deal', layer: 'events', sym: 'tri', color: '#9E7A38', lon: 90.41, lat: 23.81, dtg: '242340Z DEC 26', stopKey: '24 DEC 26', theater: 'indopac', domain: 'Territorial', confidence: 'C-3 (Press / Defense)', flow: 'Undisclosed official value (prior est. ~$2.3B qualitative only)', impact: 'Expands PRC fighter-export footprint in Bay of Bengal / Indian Ocean.', links: 'ARC-006 | CP-02, CP-08 | AVIC / CATIC', pillars: { policymaker: 'Monitor PRC arms diplomacy along Indian Ocean littoral.', capital: 'Excluded from contract SUM until official figure confirmed.', military: 'Track regional air-power balance vis-à-vis India.' }, source: 'https://www.sipri.org/' },
  { id: 'EV-CU-GTMO', label: 'CU / GTMO', name: 'Guantánamo Surge & USS Hershel \"Woody\" Williams (Playa Covarrubias)', layer: 'events', sym: 'tri', color: '#9E3A41', lon: -75.10, lat: 19.90, dtg: '260322Z DEC 26', stopKey: '26 DEC 26', theater: 'caribbean', domain: 'Naval / Cross-Domain', confidence: 'B-2 (Reuters / OSINT)', flow: 'C-130/C-17 surge; Dec 24 Reuters sighting 12 km off Playa Covarrubias', impact: 'Coercive oil blockade & military-option posture heightens Caribbean/Russia–China friction.', links: 'TH-12, TH-17, TH-20 | SC-23 | CP-36 | R41', pillars: { policymaker: 'Track OAS/Congressional war-powers posture & Russia/China signaling.', capital: 'Monitor Gulf energy shipping, insurance & tanker flows.', military: 'Watch GTMO airlift tempo, ESB positioning & Windward Passage transit.' }, source: 'https://www.reuters.com/' },
  { id: 'EV-CU-HAV', label: 'CU / HAVANA', name: 'Cuba Energy Blackout Crisis & Russia/China Backing', layer: 'events', sym: 'tri', color: '#9E7A38', lon: -82.37, lat: 23.11, dtg: '260322Z DEC 26', stopKey: '26 DEC 26', theater: 'caribbean', domain: 'Energy / Geopolitics', confidence: 'B-3 (Press / OSINT)', flow: 'Grid crisis & fuel shortfall; Dec 25 Moscow/Beijing diplomatic backing', impact: 'Escalates migration, port-access & great-power proxy risk 90 mi from Florida.', links: 'TH-17 | SC-23 | CP-36 | R41', pillars: { policymaker: 'Balance coercive pressure against humanitarian/migration spillover.', capital: 'Limited direct equity exposure; watch Florida Straits shipping.', military: 'Monitor foreign naval port visits & SIGINT/radar posture.' }, source: 'https://www.reuters.com/' },
  { id: 'EV-FI-KH101', label: 'FI / GULF', name: 'Finland Kh-101 Shootdown & NATO Eastern-Flank Escalation', layer: 'events', sym: 'tri', color: '#9E3A41', lon: 24.94, lat: 60.17, dtg: '260106Z DEC 26', stopKey: '26 DEC 26', theater: 'europe', domain: 'Territorial / Airspace', confidence: 'B-2 (Official / Press)', flow: 'President Stubb confirmed Dec 23 downed object likely Russian Kh-101', impact: 'NATO pledged eastern-flank air-defense reinforcements; Dec 25 Gulf of Finland airspace incursion report.', links: 'TH-10, TH-16 | R39 | RTX, LMT, SAAB-B.ST, KOG.OL', pillars: { policymaker: 'Track NATO eastern-flank air-defense reinforcement pledges.', capital: 'Tailwind for European IAMD & munitions suppliers (SAAB, KOG, RTX).', military: 'Heightened Gulf of Finland QRA & radar surveillance posture.' }, source: 'https://www.reuters.com/' },
  { id: 'EV-DC', label: 'US / DC', name: 'S. 6088 Export Controls, BOD 26-04 & Rare-Earth Ban', layer: 'events', sym: 'hex', color: '#5D7F9E', lon: -77.04, lat: 38.90, dtg: '262359Z DEC 26', stopKey: '26 DEC 26', theater: 'americas', domain: 'Policy / Cyber', confidence: 'A-1 (Official Gov / CBS)', flow: 'S. 6088 veto reversed; 010500Z JAN 27 magnet ban; 262359Z BOD 26-04', impact: 'Reshapes semiconductor/RE export controls and mandatory federal cyber patching.', links: 'TH-01, TH-05, TH-06, TH-23 | SC-02, SC-06 | FA-01, FA-02', pillars: { policymaker: 'Track S. 6088 signing & BIS rulemaking + 100001Z JAN 27 truce.', capital: 'High dispersion across REMX, MP, PANW, CRWD, LMT, RTX.', military: 'Execute BOD 26-04 triage & DFARS magnet compliance.' }, source: 'https://www.cbsnews.com/news/trump-says-he-will-sign-export-controls-bill-into-law/' },
  { id: 'EV-ARC', label: 'ARCTIC', name: 'Arctic / NATO High North Deterrence Posture', layer: 'events', sym: 'hex', color: '#5D7F9E', lon: 18.95, lat: 69.65, dtg: '240000Z DEC 26', stopKey: '24 DEC 26', theater: 'baltic', domain: 'Space / Naval', confidence: 'B-2 (NATO / Official)', flow: 'Allied polar ISR, icebreaker & GIUK-gap surveillance', impact: 'Subsea/polar radar & SSN bastion monitoring as ice recedes.', links: 'TH-21, TH-22 | CP-01, CP-04 | LMT, NOC, GD', pillars: { policymaker: 'Fund allied Arctic MDA & Greenland/GIUK agreements.', capital: 'Watch shipyard icebreaker & polar-satcom contracts.', military: 'Maintain ASW, SSN & proliferated-LEO polar coverage.' }, source: 'https://www.nato.int/' },
  { id: 'EV-CSO', label: 'US / CSO', name: 'Army Non-Kinetic C-UAS CSO Deadline (W912CH26S0001)', layer: 'events', sym: 'hex', color: '#5D7F9E', lon: -83.05, lat: 42.49, dtg: '082100Z JAN 27', stopKey: '08 JAN 27', theater: 'americas', domain: 'Territorial / Cyber', confidence: 'A-1 (SAM.gov)', flow: 'Solicitation deadline — award values TBD post-evaluation', impact: 'Accelerates non-kinetic EW / HPM / HEL counter-UAS procurement.', links: 'TH-20 | FA-03 | AVAV, KTOS, LHX, RTX', pillars: { policymaker: 'Speed C-UAS acquisition pathways via OTAs/CSOs.', capital: 'Watch short-listed defense-tech & EW suppliers.', military: 'Close >100:1 cost-exchange gap against attritable swarms.' }, source: 'https://sam.gov/' },

  // INDUSTRIAL / CONTRACT & ASSET HUBS (square)
  { id: 'IN-HII', label: 'HII INGALLS', name: 'Ingalls Shipbuilding (Pascagoula, MS)', layer: 'money', sym: 'sq', color: '#2F7D57', lon: -88.55, lat: 30.36, dtg: '240000Z DEC 26', stopKey: '24 DEC 26', theater: 'americas', domain: 'Naval', confidence: 'A-1 (DoW / SEC)', flow: 'U.S. Navy surface combatant & amphibious backlog', impact: 'Core U.S. Tier-1 destroyer/amphibious shipyard capacity constraint.', links: 'CP-01 | SC-M01 | HII', pillars: { policymaker: 'Support skilled-labor & dry-dock throughput funding.', capital: 'Monitor HII margin trajectory & multi-year awards.', military: 'Critical to Pacific surface-fleet hull numbers.' }, source: 'https://www.hii.com/' },
  { id: 'IN-RTX', label: 'RTX TUCSON', name: 'RTX / Raytheon Missiles (SM-6 / Patriot)', layer: 'money', sym: 'sq', color: '#2F7D57', lon: -110.97, lat: 32.22, dtg: '011026Z OCT 26', stopKey: '01 JAN 27', theater: 'americas', domain: 'Territorial / Naval', confidence: 'A-1 (RTX Official)', flow: '$24.40B SM-6 multi-year ceiling (5 yrs + 2 opt yrs)', impact: 'Landmark interceptor lock-in; SRM & seeker supply-chain bottleneck.', links: 'TH-10 | SC-M01, SC-M02 | RTX, NOC', pillars: { policymaker: 'De-risk second-source SRM & energetics lines.', capital: 'Ceiling ~53% of annual defense rev (unfunded portion tracked).', military: 'Replenishes Navy Aegis & allied Patriot magazines.' }, source: 'https://www.rtx.com/news/news-center/2026/10/01/rtxs-raytheon-awarded-24-4-billion-multi-year-contract-for-sm-6-interceptors' },
  { id: 'IN-MCHP', label: 'MCHP AZ', name: 'Microchip Tech / Rad-Hard Defense Silicon (AZ)', layer: 'money', sym: 'sq', color: '#2F7D57', lon: -111.84, lat: 33.30, dtg: '240000Z DEC 26', stopKey: '24 DEC 26', theater: 'americas', domain: 'Cyber / Supply', confidence: 'A-2 (Official / Press)', flow: 'CHIPS / defense microelectronics domestic capacity', impact: 'Reduces offshore dependency for radiation-hardened guidance/space chips.', links: 'TH-05, TH-14 | MCHP, RTX, NOC', pillars: { policymaker: 'Maintain trusted-foundry domestic sourcing.', capital: 'Monitor defense-semi cycle vs. industrial demand.', military: 'Supports resilient avionics & satellite electronics.' }, source: 'https://www.microchip.com/' },
  { id: 'IN-KR', label: 'KR / HANWHA', name: 'Hanwha Aerospace — Changwon (Cheongwang)', layer: 'money', sym: 'sq', color: '#2F7D57', lon: 128.68, lat: 35.23, dtg: '240000Z DEC 26', stopKey: '24 DEC 26', theater: 'indopac', domain: 'Territorial', confidence: 'B-2 (Official / Press)', flow: 'ROK domestic Cheongwang / armored & artillery ramp', impact: 'Korea emerging as premier fast-delivery NATO/global arms supplier.', links: 'CP-05 | Hanwha, LIG Nex1', pillars: { policymaker: 'Coordinate allied co-production & interoperability.', capital: 'Strong export backlog into Poland, EU & MENA.', military: 'Fast-turn K9/K2/SAM delivery fills Western shortfalls.' }, source: 'https://www.sipri.org/' },
  { id: 'IN-ASML', label: 'NL / ASML', name: 'ASML EUV Lithography Hub (Veldhoven, NL)', layer: 'supply', sym: 'sq', color: '#9E7A38', lon: 5.40, lat: 51.42, dtg: '240000Z DEC 26', stopKey: '24 DEC 26', theater: 'europe', domain: 'Supply Chain', confidence: 'A-1 (Official)', flow: 'Single-source global EUV lithography monopoly', impact: 'Controls global leading-edge AI & defense semiconductor roadmap.', links: 'TH-14 | SC-01 | ASML, TSM, NVDA', pillars: { policymaker: 'Maintain U.S.–NL–JP export-control alignment.', capital: 'Monopoly pricing power; high China-revenue rule sensitivity.', military: 'Foundational bottleneck for autonomous & C2 compute.' }, source: 'https://www.asml.com/' },
  { id: 'IN-CN-RE', label: 'CN / BAOTOU', name: 'PRC Rare-Earth Refining & Magnet Hub', layer: 'supply', sym: 'sq', color: '#9E7A38', lon: 109.84, lat: 40.66, dtg: '010500Z JAN 27', stopKey: '01 JAN 27', theater: 'indopac', domain: 'Critical Minerals', confidence: 'A-2 (USGS / DoD)', flow: 'Dominant global NdFeB/SmCo/Ga/Ge/Sb processing share', impact: 'Primary upstream chokepoint for F-35, PGMs, radars & drones.', links: 'TH-05, TH-06 | SC-02, SC-M01, SC-M02 | MP, LYC, REMX', pillars: { policymaker: 'Prepare for 010500Z JAN 27 ban & 100001Z JAN 27 truce expiry.', capital: 'Structural tailwind for ex-China mine-to-magnet (MP/LYC).', military: 'Protect Tier-2/3 actuator & guidance inventories.' }, source: 'https://www.usgs.gov/' },
  { id: 'IN-NOC', label: 'NOC Q4/FY26', name: 'Northrop Grumman (Falls Church, VA — Q4 Earnings)', layer: 'money', sym: 'sq', color: '#2F7D57', lon: -77.17, lat: 38.88, dtg: '261430Z JAN 27', stopKey: '26 JAN 27', theater: 'americas', domain: 'Space / Nuclear', confidence: 'A-1 (IR Calendar)', flow: 'B-21, Sentinel & NNSA-linked strategic backlog', impact: 'Bellwether for U.S. FY27 nuclear triad & space-prime margins.', links: 'FA-09 | NOC, LMT, RTX', pillars: { policymaker: 'Sentinel cost/schedule baseline watch.', capital: 'Key FY27 defense-prime earnings & margin guide.', military: 'Tracks strategic bomber & ICBM modernization pace.' }, source: 'https://investor.northropgrumman.com/' },

  // MARITIME & STRATEGIC CHOKEPOINTS (diamond)
  { id: 'CP-HZ', label: 'HORMUZ', name: 'Strait of Hormuz Chokepoint', layer: 'chokepoints', sym: 'dia', color: '#9E7A38', lon: 56.25, lat: 26.56, dtg: '240000Z DEC 26', stopKey: '24 DEC 26', theater: 'mena', domain: 'Naval / Energy', confidence: 'A-1 (EIA / UKMTO)', flow: '~20% of global seaborne petroleum liquids transit', impact: 'Mining or partial halt drives immediate Brent/LNG shock.', links: 'TH-12 | SC-05 | BNO, XLE, BWET', pillars: { policymaker: 'Gulf coalition escort & SPR drawdown readiness.', capital: 'Highest-beta crude/tanker shock node.', military: 'MCM, mine-hunting & anti-ship missile defense.' }, source: 'https://www.eia.gov/' },
  { id: 'CP-BM', label: 'BAB EL-MANDEB', name: 'Bab el-Mandeb / Red Sea Chokepoint', layer: 'chokepoints', sym: 'dia', color: '#9E7A38', lon: 43.33, lat: 12.58, dtg: '240000Z DEC 26', stopKey: '24 DEC 26', theater: 'mena', domain: 'Naval', confidence: 'A-1 (IMF / UNCTAD)', flow: 'Suez trade -50% YoY (IMF 2024); container tonnage -82%', impact: 'Forces Cape of Good Hope rerouting; drives naval C-UAS spend.', links: 'TH-05, TH-10, TH-20 | HP-06', pillars: { policymaker: 'Coordinate Red Sea maritime security missions.', capital: 'Sustains elevated container freight & war-risk rates.', military: 'High SM-2/SM-6 interceptor burn vs. low-cost UAVs.' }, source: 'https://www.imf.org/en/blogs/articles/2024/03/07/red-sea-attacks-disrupt-global-trade' },
  { id: 'CP-ML', label: 'MALACCA', name: 'Strait of Malacca Chokepoint', layer: 'chokepoints', sym: 'dia', color: '#9E7A38', lon: 101.20, lat: 2.50, dtg: '240000Z DEC 26', stopKey: '24 DEC 26', theater: 'indopac', domain: 'Naval / Energy', confidence: 'A-1 (EIA)', flow: 'Primary PRC/JP/KR energy & East-West container artery', impact: 'Severe strategic vulnerability for East Asian energy imports.', links: 'TH-08, TH-12 | CP-02, CP-05', pillars: { policymaker: 'Indo-Pacific maritime security partnerships.', capital: 'Bulk/LNG/container rerouting sensitivity.', military: 'Key sea-line-of-communication interdiction/defense node.' }, source: 'https://www.eia.gov/' },
  { id: 'CP-SZ', label: 'SUEZ', name: 'Suez Canal Chokepoint', layer: 'chokepoints', sym: 'dia', color: '#9E7A38', lon: 32.34, lat: 30.58, dtg: '240000Z DEC 26', stopKey: '24 DEC 26', theater: 'mena', domain: 'Naval', confidence: 'A-1 (SCA / IMF)', flow: 'Europe–Asia maritime shortcut; Ever Given base rate (HP-15)', impact: 'Single-point failure cascades global logistics within days.', links: 'TH-13 | HP-15', pillars: { policymaker: 'Red Sea security directly gates Egypt FX revenues.', capital: 'Container schedule reliability & retail inventory costs.', military: 'Rapid naval deployment axis MED ↔ CENTCOM.' }, source: 'https://www.imf.org/' },
  { id: 'CP-PA', label: 'PANAMA', name: 'Panama Canal Chokepoint', layer: 'chokepoints', sym: 'dia', color: '#9E7A38', lon: -79.92, lat: 9.08, dtg: '240000Z DEC 26', stopKey: '24 DEC 26', theater: 'americas', domain: 'Naval', confidence: 'A-1 (ACP)', flow: 'Atlantic–Pacific U.S. commercial & naval transit', impact: 'Drought/congestion & port-influence geopolitics.', links: 'TH-13 | CP-01', pillars: { policymaker: 'Monitor port-infrastructure ownership & neutrality treaty.', capital: 'LNG & U.S. East Coast freight cost driver.', military: 'Fleet repositioning speed Atlantic ↔ Pacific.' }, source: 'https://pancanal.com/' },
  { id: 'CP-DK', label: 'DANISH STRAITS', name: 'Baltic / Danish Straits Chokepoint', layer: 'chokepoints', sym: 'dia', color: '#5D7F9E', lon: 11.00, lat: 55.60, dtg: '240000Z DEC 26', stopKey: '24 DEC 26', theater: 'baltic', domain: 'Naval', confidence: 'A-2 (NATO)', flow: 'Primary Russian Baltic oil/shadow-fleet maritime exit', impact: 'Controls Baltic access & NATO seabed-cable monitoring.', links: 'TH-22, TH-16 | HP-18', pillars: { policymaker: 'Shadow-fleet insurance & flag enforcement.', capital: 'Baltic/EU energy & shipping insurance risk.', military: 'NATO Baltic Sentry bottleneck monitoring.' }, source: 'https://www.nato.int/' },
];

// Animated Great-Circle Arcs (Money Flows & Supply Chains)
export const MAP_ARCS = [
  // MONEY & CONTRACT FLOWS (emerald #2F7D57)
  { id: 'MF-HII', name: 'U.S. DoW → Ingalls Shipbuilding (HII)', layer: 'money', color: '#2F7D57', width: 1.8, dash: '5 4', from: [-77.04, 38.90], to: [-88.55, 30.36], dtg: '240000Z DEC 26', stopKey: '24 DEC 26', value: 'Multi-year Navy backlog (domestic)', disclosed: true, impact: 'Core surface-combatant & amphibious industrial funding.', links: 'HII | CP-01', confidence: 'A-1 (SEC / DoW)' },
  { id: 'MF-CX2', name: 'U.S. Army → Detroit Arsenal (CX2 / C-UAS)', layer: 'money', color: '#2F7D57', width: 1.3, dash: '4 4', from: [-77.04, 38.90], to: [-83.05, 42.49], dtg: '082100Z JAN 27', stopKey: '08 JAN 27', value: 'CSO W912CH26S0001 (award TBD)', disclosed: false, impact: 'Non-kinetic EW/C-UAS defense-tech demand signal.', links: 'TH-20 | CX2, AVAV, KTOS', confidence: 'A-1 (SAM.gov)' },
  { id: 'MF-RTX', name: 'U.S. Navy → RTX Tucson (SM-6 Multi-Year)', layer: 'money', color: '#2F7D57', width: 2.8, dash: '6 3', from: [-77.04, 38.90], to: [-110.97, 32.22], dtg: '011026Z OCT 26', stopKey: '01 JAN 27', value: '$24.40B ceiling (5 yrs + 2 opt)', disclosed: true, impact: 'Landmark interceptor replenishment lock-in.', links: 'TH-10 | RTX, NOC', confidence: 'A-1 (RTX Official)' },
  { id: 'MF-IL', name: 'U.S. → Israel (FMF Policy Watch)', layer: 'money', color: '#2F7D57', width: 1.6, dash: '5 4', from: [-77.04, 38.90], to: [34.78, 32.08], dtg: '240000Z DEC 26', stopKey: '24 DEC 26', value: 'Annual FMF baseline (policy watch)', disclosed: true, impact: 'Supports Iron Dome/David’s Sling/Arrow & F-35 posture.', links: 'TH-17, TH-20 | ESLT, RTX', confidence: 'B-2 (Official)' },
  { id: 'MF-BD', name: 'China (CATIC) → Bangladesh (J-10CE G2G)', layer: 'money', color: '#9E7A38', width: 1.2, dash: '2 4', from: [116.40, 39.90], to: [90.41, 23.81], dtg: '242340Z DEC 26', stopKey: '24 DEC 26', value: 'Undisclosed / est. ~$2.3B prior rpt (qualitative only)', disclosed: false, impact: 'Expands PRC fighter footprint in Indian Ocean region.', links: 'ARC-006 | CP-02', confidence: 'C-3 (Press)' },
  { id: 'MF-INDO', name: 'U.S. → Japan / Taiwan / Australia (Allied Mod.)', layer: 'money', color: '#2F7D57', width: 2.0, dash: '5 4', from: [-77.04, 38.90], to: [139.69, 35.69], dtg: '240000Z DEC 26', stopKey: '24 DEC 26', value: 'FMS / allied defense modernization', disclosed: true, impact: 'Integrates Indo-Pacific IAMD & maritime deterrence.', links: 'TH-08 | LMT, RTX, NOC', confidence: 'A-2 (DSCA / Official)' },
  { id: 'MF-PL', name: 'U.S. / NATO → Poland & Eastern Flank', layer: 'money', color: '#2F7D57', width: 2.1, dash: '5 4', from: [-77.04, 38.90], to: [21.01, 52.23], dtg: '240000Z DEC 26', stopKey: '24 DEC 26', value: 'COMLOG €2.42B (~$2.67B) Patriot + FMS', disclosed: true, impact: 'Transatlantic air-defense joint procurement pooling.', links: 'TH-16 | RTX, LMT, MBDA', confidence: 'A-1 (NATO NSPA)' },
  { id: 'MF-KR', name: 'ROK Domestic → Hanwha Changwon (Cheongwang)', layer: 'money', color: '#2F7D57', width: 1.4, dash: '4 4', from: [126.97, 37.57], to: [128.68, 35.23], dtg: '240000Z DEC 26', stopKey: '24 DEC 26', value: 'Domestic procurement program', disclosed: true, impact: 'Strengthens Korea armor/artillery export capacity.', links: 'CP-05 | Hanwha', confidence: 'B-2 (Official)' },

  // SUPPLY CHAIN DEPENDENCIES (amber #9E7A38 / steel #5D7F9E)
  { id: 'SC-RE-US', name: 'China → U.S. (NdFeB / SmCo / Ga / Ge / Sb)', layer: 'supply', color: '#9E7A38', width: 1.8, dash: '3 3', from: [109.84, 40.66], to: [-95.0, 39.0], dtg: '010500Z JAN 27', stopKey: '01 JAN 27', value: 'Critical single-source refining dependency', disclosed: true, impact: 'Pentagon ban effective 010500Z JAN 27; truce expiry 100001Z JAN 27.', links: 'TH-05, TH-06 | SC-02, SC-M01, SC-M02', confidence: 'A-1 (DoD / USGS)' },
  { id: 'SC-RE-EU', name: 'China → EU (Rare-Earth Permanent Magnets)', layer: 'supply', color: '#9E7A38', width: 1.4, dash: '3 3', from: [109.84, 40.66], to: [10.45, 51.16], dtg: '100001Z JAN 27', stopKey: '10 JAN 27', value: 'High concentration / export-license exposure', disclosed: true, impact: 'EV, wind & European defense actuator/motor risk.', links: 'TH-05 | SC-M01 | RHM, BAE', confidence: 'A-2 (EU / USGS)' },
  { id: 'SC-TW-US', name: 'Taiwan → U.S. (Leading-Edge Logic & CoWoS)', layer: 'supply', color: '#5D7F9E', width: 1.8, dash: '3 3', from: [121.56, 25.03], to: [-122.0, 37.4], dtg: '240000Z DEC 26', stopKey: '24 DEC 26', value: 'AI/defense semiconductor fabrication core', disclosed: true, impact: 'Strait blockade halts frontier AI & defense ASICs.', links: 'SC-01 | TSM, NVDA, AMD', confidence: 'A-1 (Public Filings)' },
  { id: 'SC-KR-US', name: 'ROK → U.S. (HBM High-Bandwidth Memory)', layer: 'supply', color: '#5D7F9E', width: 1.4, dash: '3 3', from: [126.97, 37.57], to: [-122.0, 37.4], dtg: '240000Z DEC 26', stopKey: '24 DEC 26', value: 'Leading-edge AI memory bottleneck', disclosed: true, impact: 'Pairs with CoWoS for datacenter & sovereign AI.', links: 'SC-01 | SK Hynix, Samsung', confidence: 'A-2 (Industry)' },
  { id: 'SC-NL-TW', name: 'Netherlands → Taiwan (ASML EUV Systems)', layer: 'supply', color: '#5D7F9E', width: 1.4, dash: '3 3', from: [5.40, 51.42], to: [121.56, 25.03], dtg: '240000Z DEC 26', stopKey: '24 DEC 26', value: 'Exclusive EUV lithography equipment flow', disclosed: true, impact: 'Export-control lever on sub-7nm compute globally.', links: 'TH-14 | SC-01 | ASML, TSM', confidence: 'A-1 (ASML Official)' },
];

// DTG Timeline Scrubber Stops (Military Summary feel)
const TIMELINE_STOPS = [
  { key: 'ALL', label: 'ALL', sub: 'Full View' },
  { key: '23 DEC 26', label: '23 DEC', sub: 'Truce Start' },
  { key: '24 DEC 26', label: '24 DEC', sub: 'S.6088 / J-10CE' },
  { key: '26 DEC 26', label: '26 DEC', sub: 'BOD 26-04' },
  { key: '01 JAN 27', label: '01 JAN', sub: 'RE Magnet Ban' },
  { key: '08 JAN 27', label: '08 JAN', sub: 'C-UAS CSO' },
  { key: '10 JAN 27', label: '10 JAN', sub: 'RE Truce Exp.' },
  { key: '26 JAN 27', label: '26 JAN', sub: 'NOC Q4 Earn.' },
];

// Internal interactive state
const geoState = {
  layer: 'all', // all | events | money | supply | chokepoints
  theater: 'global',
  showLabels: true,
  showRings: false,
  showZones: true,
  playing: !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches),
  scrubIdx: 0, // 0 = ALL
  scrubTimer: null,
  selected: null, // node or arc object
  vb: [0, 0, 1000, 500],
  dragging: false,
  dragStart: null,
  // v2.7 independently toggleable tactical layers
  showConflicts: false,
  showMaritime: false,
  showAirComm: false,
  showAirMil: false,
  showAirspace: false,
  showNuclear: false,
  showCyber: false,
  showNexus: false,
  showRegions: true,
  showIntelHqs: true,
  showFlowAlerts: true,
  showEvents: true,
  eventRecency: 'ALL',
  popupItem: null,
  selectedCalendarItem: null,
  calScrollTop: 0,
  // Live feed runtime caches (zero fake tracks)
  aisStatus: 'CORRIDOR', // CORRIDOR | CONNECTING | LIVE AIS | FALLBACK
  aisVessels: new Map(), // mmsi -> { mmsi, name, lon, lat, cog, sog, navStatus, ts }
  aisSocket: null,
  airMilStatus: 'HUBS', // HUBS | LOADING | LIVE | FALLBACK
  airMilList: [],
  airMilLastFetch: 0,
  airCommStatus: 'CORRIDORS', // CORRIDORS | LOADING | FALLBACK
  airCommList: [],
  airCommLastFetch: 0,
};

const AIS_KEY_STORAGE = 'gtrax_aisstream_key';

// 9 verified open-source conflict & watch markers (zero fabricated troop frontlines)
const CONFLICT_POINTS = [
  { id: 'CF-UA', name: 'Ukraine / Belarus Dec 24–25 Strikes', lon: 31.17, lat: 49.00, status: 'ACTIVE OSINT', dtg: '24–25 DEC 26',
    flow: 'Long-range strike / AD tempo watch (incl. Belarus airspace vector)',
    impact: 'Sustains European defense replenishment & energy-security premia.',
    links: 'TH-12 | SC-05 | CP-06',
    verify: [['DeepStateMap', 'https://deepstatemap.live/en'], ['Liveuamap', 'https://liveuamap.com/'], ['ISW', 'https://understandingwar.org/']] },
  { id: 'CF-RS', name: 'Red Sea / Bab el-Mandeb / Houthi Corridor', lon: 43.33, lat: 12.58, status: 'ACTIVE MARITIME RISK', dtg: 'ONGOING',
    flow: 'Anti-ship drone/missile threat corridor forcing Cape reroutes',
    impact: 'Elevated war-risk insurance & container transit time (+10–14d).',
    links: 'TH-16 | SC-03 | ALT-07',
    verify: [['ONI WTS', 'https://www.oni.navy.mil/'], ['ACLED', 'https://acleddata.com/'], ['Liveuamap', 'https://redsea.liveuamap.com/']] },
  { id: 'CF-IL', name: 'Israel / Gaza / Lebanon / Iran Watch', lon: 35.22, lat: 31.77, status: 'HIGH ALERT', dtg: '24–25 DEC 26',
    flow: 'Multi-front IAMD, maritime & FMF restructuring watch',
    impact: 'Interceptor drawdown & oil/FX sensitivity (Brent, USD/ILS).',
    links: 'TH-17 | SC-04 | ALT-05',
    verify: [['ISW', 'https://understandingwar.org/'], ['Liveuamap', 'https://israelpalestine.liveuamap.com/'], ['ACLED', 'https://acleddata.com/']] },
  { id: 'CF-SD', name: 'Sudan Civil Conflict', lon: 32.56, lat: 15.50, status: 'ACTIVE CONFLICT', dtg: 'ONGOING',
    flow: 'SAF / RSF multi-theater conflict affecting Red Sea & Horn stability',
    impact: 'Humanitarian & Port Sudan logistics disruption.',
    links: 'ACLED | Horn Watch',
    verify: [['ACLED', 'https://acleddata.com/'], ['Liveuamap', 'https://sudan.liveuamap.com/']] },
  { id: 'CF-MM', name: 'Myanmar / Kachin REE Conflict Zone', lon: 97.40, lat: 25.38, status: 'SUPPLY RISK', dtg: 'ONGOING',
    flow: 'Heavy rare-earth mining region disruption along PRC border',
    impact: 'Upstream Dy/Tb feedstock volatility for NdFeB magnets.',
    links: 'SC-M01 | SC-02 | ALT-01',
    verify: [['ACLED', 'https://acleddata.com/'], ['Liveuamap', 'https://myanmar.liveuamap.com/']] },
  { id: 'CF-SA', name: 'Sahel / AES Coup Belt', lon: 2.11, lat: 13.51, status: 'INSTABILITY WATCH', dtg: 'ONGOING',
    flow: 'Alliance of Sahel States posture shift & Niger uranium corridor',
    impact: 'Uranium supply diversification & counter-insurgency realignment.',
    links: 'SC-M12 | Nuclear Fuel',
    verify: [['ACLED', 'https://acleddata.com/'], ['ISW', 'https://understandingwar.org/']] },
  { id: 'CF-DRC', name: 'DRC Eastern / M23 Corridor', lon: 29.22, lat: -1.67, status: 'ACTIVE CONFLICT', dtg: 'ONGOING',
    flow: 'North Kivu M23 escalation affecting cobalt/3TG export routes',
    impact: 'Raises urgency of Lobito Atlantic rail corridor.',
    links: 'SC-M18 | SC-M19',
    verify: [['ACLED', 'https://acleddata.com/'], ['Liveuamap', 'https://africa.liveuamap.com/']] },
  { id: 'CF-SCS', name: 'South China Sea / Taiwan ADIZ', lon: 118.50, lat: 21.50, status: 'GRAY-ZONE WATCH', dtg: 'ONGOING',
    flow: 'PLAAF/PLAN ADIZ incursions & First Island Chain maritime friction',
    impact: 'Foundry/TSMC & Luzon Strait shipping contingency risk.',
    links: 'TH-14 | SC-01 | ALT-02',
    verify: [['ISW', 'https://understandingwar.org/'], ['ONI WTS', 'https://www.oni.navy.mil/']] },
  { id: 'CF-GY', name: 'Guyana / Essequibo Watch', lon: -58.95, lat: 6.40, status: 'TERRITORIAL WATCH', dtg: 'ONGOING',
    flow: 'Stabroek offshore energy bloc & border-claim tension',
    impact: 'Offshore crude & regional U.S./CARICOM deterrence watch.',
    links: 'Americas Watch | Energy',
    verify: [['ACLED', 'https://acleddata.com/'], ['ONI WTS', 'https://www.oni.navy.mil/']] },
];

// 8 verified global shipping corridors (default zero-key mode: CORRIDOR // SNAPSHOT)
const MARITIME_CORRIDORS = [
  { id: 'MR-SUEZ', name: 'Suez / Red Sea Corridor', from: [32.55, 29.97], to: [43.33, 12.58], dash: '5 3', w: 1.5, note: 'High risk — Houthi missile/UAS corridor' },
  { id: 'MR-CAPE', name: 'Cape of Good Hope Reroute', from: [43.33, 12.58], to: [18.42, -34.36], dash: '3 3', w: 1.1, note: 'Diversion route adding ~10–14 days' },
  { id: 'MR-CAPE-EU', name: 'Cape → Europe Atlantic Leg', from: [18.42, -34.36], to: [-5.50, 35.95], dash: '3 3', w: 1.0, note: 'Rerouted Asia–EU container/LNG traffic' },
  { id: 'MR-HORMUZ', name: 'Strait of Hormuz Energy Lane', from: [56.25, 26.56], to: [72.88, 19.07], dash: '5 3', w: 1.5, note: '~20% global petroleum liquids transit' },
  { id: 'MR-MALACCA', name: 'Malacca / South China Sea Trunk', from: [101.20, 2.50], to: [121.50, 31.20], dash: '5 3', w: 1.5, note: 'Primary Indo-Pacific trade artery' },
  { id: 'MR-PANAMA', name: 'Panama Canal Transit', from: [-89.50, 12.00], to: [-70.00, 14.00], dash: '4 3', w: 1.2, note: 'Draft & drought-sensitive chokepoint' },
  { id: 'MR-BALTIC', name: 'Baltic / Danish Straits', from: [10.80, 55.70], to: [24.75, 59.44], dash: '4 3', w: 1.1, note: 'NATO/Nordic energy & cable watch' },
  { id: 'MR-NSR', name: 'Northern Sea Route (Arctic)', from: [33.09, 68.97], to: [170.00, 68.50], dash: '2 4', w: 1.0, note: 'Seasonal ice-class transit corridor' },
  { id: 'MR-CHANCAY', name: 'Peru Chancay ↔ East Asia', from: [-77.27, -11.57], to: [121.50, 31.20], dash: '4 3', w: 1.2, note: 'Deepwater South America–PRC corridor' },
  { id: 'MR-LOBITO', name: 'Lobito Atlantic Minerals Route', from: [13.55, -12.36], to: [-75.50, 36.85], dash: '4 3', w: 1.2, note: 'DRC/Zambia cobalt & copper export lane' },
];

// 6 verified strategic air/ISR hubs (honest fallback when live ADS-B unavailable)
const AIR_MIL_HUBS = [
  { id: 'AM-RMS', name: 'Ramstein / NATO East Hub', lon: 7.60, lat: 49.44, note: 'USAFE-AFAFRICA & Ukraine logistics nexus' },
  { id: 'AM-DGA', name: 'Diego Garcia (BIOT)', lon: 72.41, lat: -7.31, note: 'Indian Ocean long-range ISR / bomber hub' },
  { id: 'AM-GUM', name: 'Guam / Kadena Axis', lon: 144.79, lat: 13.48, note: 'Second Island Chain tanker & bomber anchor' },
  { id: 'AM-THU', name: 'Pituffik (Greenland)', lon: -68.70, lat: 76.53, note: 'Arctic missile-warning & space domain node' },
  { id: 'AM-DJI', name: 'Djibouti (Camp Lemonnier)', lon: 43.15, lat: 11.55, note: 'Horn of Africa / Red Sea ISR node' },
  { id: 'AM-UAD', name: 'Al Udeid Air Base (Qatar)', lon: 51.31, lat: 25.12, note: 'CENTCOM CAOC & air mobility hub' },
];

// Major commercial trans-oceanic trunk corridors (fallback when live feed unavailable)
const AIR_COMM_CORRIDORS = [
  { id: 'AC-NAT', name: 'North Atlantic Trunk (JFK–LHR)', from: [-73.78, 40.64], to: [-0.45, 51.47] },
  { id: 'AC-NPAC', name: 'Trans-Pacific Trunk (LAX–HND)', from: [-118.40, 33.94], to: [139.78, 35.55] },
  { id: 'AC-EURASIA', name: 'Europe–Gulf–Asia Trunk (FRA–DXB–SIN)', from: [8.56, 50.03], to: [55.36, 25.25] },
  { id: 'AC-ASIA', name: 'Gulf–SE Asia Trunk (DXB–SIN)', from: [55.36, 25.25], to: [103.99, 1.36] },
  { id: 'AC-SAM', name: 'Americas Trunk (MIA–GRU)', from: [-80.29, 25.79], to: [-46.47, -23.43] },
];

function getTheaterLiveLinks() {
  const vb = geoState.vb;
  const [lon, lat] = unproj(vb[0] + vb[2] / 2, vb[1] + vb[3] / 2);
  const z = Math.max(2, Math.min(8, Math.round(3 + (1000 / vb[2]))));
  return {
    adsbx: `https://globe.adsbexchange.com/?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}&zoom=${z}`,
    adsblol: `https://adsb.lol/?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}&zoom=${z}`,
    fr24: `https://www.flightradar24.com/${lat.toFixed(2)},${lon.toFixed(2)}/${z}`
  };
}

function disconnectAisStream() {
  if (geoState.aisSocket) {
    try { geoState.aisSocket.close(); } catch {}
    geoState.aisSocket = null;
  }
}

function connectAisStreamIfConfigured() {
  disconnectAisStream();
  const key = (localStorage.getItem(AIS_KEY_STORAGE) || '').trim();
  if (!key) {
    geoState.aisStatus = 'CORRIDOR';
    return;
  }
  geoState.aisStatus = 'CONNECTING';
  try {
    const ws = new WebSocket('wss://stream.aisstream.io/v0/stream');
    geoState.aisSocket = ws;
    ws.onopen = () => {
      ws.send(JSON.stringify({
        APIKey: key,
        BoundingBoxes: [[[-90, -180], [90, 180]]],
        FilterMessageTypes: ['PositionReport']
      }));
      geoState.aisStatus = 'LIVE AIS';
      renderGeoMapCommand();
    };
    let lastDraw = 0;
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        const pr = msg?.Message?.PositionReport;
        const md = msg?.MetaData;
        if (!pr || !md || typeof md.latitude !== 'number' || typeof md.longitude !== 'number') return;
        const mmsi = String(md.MMSI || pr.UserID || '');
        if (!mmsi) return;
        geoState.aisVessels.set(mmsi, {
          mmsi,
          name: (md.ShipName || '').trim() || `MMSI ${mmsi}`,
          lon: md.longitude,
          lat: md.latitude,
          cog: pr.Cog ?? 0,
          sog: pr.Sog ?? 0,
          navStatus: pr.NavigationalStatus ?? '—',
          ts: md.time_utc || new Date().toISOString()
        });
        if (geoState.aisVessels.size > 200) {
          const oldest = geoState.aisVessels.keys().next().value;
          geoState.aisVessels.delete(oldest);
        }
        const now = Date.now();
        if (now - lastDraw > 2500 && geoState.showMaritime) {
          lastDraw = now;
          renderGeoMapCommand();
        }
      } catch {}
    };
    ws.onerror = () => {
      geoState.aisStatus = 'FALLBACK';
      if (geoState.showMaritime) renderGeoMapCommand();
    };
    ws.onclose = () => {
      if (geoState.showMaritime && geoState.aisStatus === 'CONNECTING') {
        geoState.aisStatus = 'FALLBACK';
        renderGeoMapCommand();
      }
    };
  } catch {
    geoState.aisStatus = 'FALLBACK';
  }
}

async function fetchLiveAirMil() {
  const now = Date.now();
  if (now - geoState.airMilLastFetch < 30000 && geoState.airMilList.length) return;
  geoState.airMilLastFetch = now;
  geoState.airMilStatus = 'LOADING';
  renderGeoMapCommand();
  const ctrl = new AbortController();
  const proxy = resolveAirspaceProxy();
  const isAppsScript = proxy.url && (/script\.google\.com|script\.googleusercontent\.com/i.test(proxy.url));
  const timer = setTimeout(() => ctrl.abort(), isAppsScript ? 20000 : 8000);
  try {
    let url = 'https://api.adsb.lol/v2/mil';
    if (isAppsScript) {
      const sep = proxy.url.includes('?') ? '&' : '?';
      const keyPart = proxy.key && !/[?&]key=/i.test(proxy.url) ? `&key=${encodeURIComponent(proxy.key)}` : '';
      url = `${proxy.url}${sep}action=adsbMil${keyPart}`;
    }
    const resp = await fetch(url, { signal: ctrl.signal, cache: 'no-store' });
    clearTimeout(timer);
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    const data = await resp.json();
    if (data?.error) throw new Error(data.error);
    const ac = (data.ac || [])
      .filter(a => typeof a.lat === 'number' && typeof a.lon === 'number')
      .slice(0, 180)
      .map(a => ({
        hex: a.hex || '',
        callsign: (a.flight || '').trim() || a.hex || 'MIL',
        lon: a.lon,
        lat: a.lat,
        hdg: a.track ?? a.nav_heading ?? 0,
        alt: a.alt_baro ?? a.alt_geom ?? '—',
        gs: a.gs ?? '—',
        type: a.t || 'MIL'
      }));
    if (ac.length) {
      geoState.airMilList = ac;
      geoState.airMilStatus = 'LIVE';
    } else {
      geoState.airMilStatus = 'FALLBACK';
    }
  } catch {
    clearTimeout(timer);
    geoState.airMilStatus = 'FALLBACK';
  }
  if (geoState.showAirMil) renderGeoMapCommand();
}

function enableAirCommLayer() {
  // Static GitHub Pages browsers commonly hit CORS/rate limits on OpenSky; set honest fallback immediately with trunk corridors & live links.
  geoState.airCommStatus = 'FALLBACK';
}

function matchesLayer(itemLayer) {
  return geoState.layer === 'all' || geoState.layer === itemLayer;
}

function matchesTimeline(item) {
  if (geoState.scrubIdx === 0) return true;
  const stopKey = TIMELINE_STOPS[geoState.scrubIdx]?.key;
  return item.stopKey === stopKey;
}

function symbolSvg(n, selectedId) {
  const [x, y] = proj(n.lon, n.lat);
  const isSel = selectedId === n.id;
  const col = n.color;
  const sw = isSel ? 1.8 : 1.1;
  let shape = '';
  if (n.sym === 'dia') {
    shape = `<polygon points="${x},${y - 4.8} ${x + 4.8},${y} ${x},${y + 4.8} ${x - 4.8},${y}" fill="#050507" stroke="${col}" stroke-width="${sw}" vector-effect="non-scaling-stroke"/>`;
  } else if (n.sym === 'tri') {
    shape = `<polygon points="${x},${y - 5} ${x + 4.6},${y + 3.6} ${x - 4.6},${y + 3.6}" fill="#050507" stroke="${col}" stroke-width="${sw}" vector-effect="non-scaling-stroke"/>`;
  } else if (n.sym === 'sq') {
    shape = `<rect x="${x - 3.6}" y="${y - 3.6}" width="7.2" height="7.2" fill="#050507" stroke="${col}" stroke-width="${sw}" vector-effect="non-scaling-stroke"/>`;
  } else {
    shape = `<polygon points="${x},${y - 4.5} ${x + 4},${y - 2.2} ${x + 4},${y + 2.2} ${x},${y + 4.5} ${x - 4},${y + 2.2} ${x - 4},${y - 2.2}" fill="#050507" stroke="${col}" stroke-width="${sw}" vector-effect="non-scaling-stroke"/>`;
  }
  const pulse = (n.layer === 'events' && geoState.playing)
    ? `<circle cx="${x}" cy="${y}" r="5.5" fill="none" stroke="${col}" stroke-width="0.9" class="gm-pulse" vector-effect="non-scaling-stroke"/>`
    : '';
  const selRing = isSel
    ? `<circle cx="${x}" cy="${y}" r="9" fill="none" stroke="#E8E8EC" stroke-width="0.9" stroke-dasharray="2 2" vector-effect="non-scaling-stroke"/>`
    : '';
  const label = geoState.showLabels
    ? `<text x="${x + 6}" y="${y + 2.4}" fill="#E8E8EC" font-family="JetBrains Mono, monospace" font-size="6.4" opacity="0.88" class="gm-label">${esc(n.label)}</text>`
    : '';
  const hitArea = `<circle cx="${x}" cy="${y}" r="16" fill="transparent" stroke="none" pointer-events="all" class="gm-hit-node"/>`;
  return `<g class="gm-node cursor-pointer" data-nid="${esc(n.id)}" opacity="${matchesTimeline(n) ? '1' : '0.25'}">${hitArea}${pulse}${selRing}${shape}${label}</g>`;
}

// Match calendar items to nearest geolocated node for bidirectional jump
function matchNodeForCalendarItem(item) {
  const txt = `${item.event || ''} ${item.title || ''} ${item.domain || ''} ${item.dtg || ''} ${item.affected || ''} ${item.raw || ''}`.toLowerCase();
  if (/cuba|havana|mufh|a0060|a0059|guantanamo|caribbean/.test(txt)) return 'EV-CU-HAV';
  if (/finland|kh-101|gulf of finland/.test(txt)) return 'EV-FI-KH101';
  if (/hormuz|iran|gulf|oman|khasab|kumzar/.test(txt)) return 'EV-IR';
  if (/red sea|bab el|houthi/.test(txt)) return 'CP-BM';
  if (/singapore|megaspeed|malacca/.test(txt)) return 'CP-ML';
  if (/taiwan|tsmc|strait/.test(txt)) return 'EV-TW';
  if (/ukraine|russia|ceasefire|truce|serbia|balkan|osce/.test(txt)) return 'EV-UA';
  if (/bangladesh|j-10|catic/.test(txt)) return 'EV-BD';
  if (/baltic|cable|estlink/.test(txt)) return 'EV-BS';
  if (/noc|northrop/.test(txt)) return 'IN-NOC';
  if (/c-uas|w912ch|army/.test(txt)) return 'EV-CSO';
  if (/magnet|ndfeb|rare-earth|baotou|mofcom/.test(txt)) return 'IN-CN-RE';
  if (/bods|bod 26|s\.\s*6088|cisa|kev|early close|live u\.s\. open|market|fomc|papercut/.test(txt)) return 'EV-DC';
  return 'EV-DC';
}

function inferCatalystSeverity(c) {
  if (c.severity || c.impact) return c.severity || c.impact;
  const blob = `${c.volatility || ''} ${c.event || ''} ${c.title || ''}`.toLowerCase();
  if (/critical|binary|emergency|zero-day|prohibition|unsc|ban|bod 26-04/.test(blob)) return 'Critical';
  if (/high|gap risk|structural|re-pricing|election/.test(blob)) return 'High';
  return 'Moderate';
}

function getUnifiedCalendarItems(d) {
  const items = [];
  (d.catalysts || []).forEach((c, idx) => {
    const title = c.catalyst || c.event || c.title || c.description || 'Catalyst Event';
    const dtg = c.dtg || c.date || '';
    items.push({
      calKey: `${dtg}::${idx}`,
      dtg,
      localPT: c.localPT || '',
      date: c.date || '',
      title,
      domain: c.domain || c.category || 'Cross-Domain',
      sev: inferCatalystSeverity(c),
      affected: c.affected || '',
      volatility: c.volatility || '',
      sourceText: c.sourceText || '',
      sourceUrl: c.sourceUrl || '',
      status: c.status || 'Confirmed',
      nodeId: matchNodeForCalendarItem(c),
    });
  });
  // Ensure key Dec 23–Jan 27 items are always present & sorted
  const core = [
    { dtg: '241800Z DEC 26', title: 'U.S. Equities Early Close (Christmas Eve)', domain: 'Markets', sev: 'Moderate', affected: 'Broad Market / Defense ETFs', volatility: 'Low Liquidity / Execution Risk', sourceText: 'NYSE / Nasdaq Calendar', status: 'Confirmed', nodeId: 'EV-DC' },
    { dtg: '242340Z DEC 26', title: 'S. 6088 Veto Reversed / BD J-10CE Deal', domain: 'Policy', sev: 'Critical', affected: 'LMT, RTX, NVDA, REMX, AVIC/CATIC', volatility: 'High / Policy & Export Controls', sourceText: 'Congress / CBS News / SIPRI', status: 'Confirmed', nodeId: 'EV-DC' },
    { dtg: '262359Z DEC 26', title: 'CISA KEV / BOD 26-04 Remediation Due', domain: 'Cyber', sev: 'Critical', affected: 'CIBR, PANW, CRWD, NET, ZS, LDOS', volatility: 'Critical / Federal Cyber Mandate', sourceText: 'CISA BOD 26-04', status: 'Confirmed', nodeId: 'EV-DC' },
    { dtg: '010500Z JAN 27', title: 'Pentagon Chinese Rare-Earth Magnet Ban', domain: 'Supply', sev: 'Critical', affected: 'REMX, MP, LMT, RTX, NOC', volatility: 'High / Structural Supply-Chain', sourceText: 'Pentagon / DFARS', status: 'Confirmed', nodeId: 'IN-CN-RE' },
    { dtg: '041430Z JAN 27', title: 'First Live U.S. Market Open (2027)', domain: 'Markets', sev: 'Moderate', affected: 'REMX, MP, LMT, RTX, NOC, GD', volatility: 'High / Catalyst Re-pricing', sourceText: 'NYSE / Nasdaq Open', status: 'Confirmed', nodeId: 'EV-DC' },
    { dtg: '082100Z JAN 27', title: 'Army Non-Kinetic C-UAS CSO Deadline', domain: 'Territorial', sev: 'High', affected: 'AVAV, KTOS, LHX, RTX', volatility: 'Moderate / Award Catalyst', sourceText: 'SAM.gov W912CH26S0001', status: 'Confirmed', nodeId: 'EV-CSO' },
    { dtg: '100001Z JAN 27', title: 'China Heavy-RE Export Truce Expiry', domain: 'Supply', sev: 'Critical', affected: 'REMX, MP, RTX, LMT, NOC', volatility: 'High / Binary Geopolitical', sourceText: 'China MOFCOM / S&P Global', status: 'Confirmed', nodeId: 'EV-TW' },
    { dtg: '261430Z JAN 27', title: 'NOC Q4 / FY26 Earnings Release', domain: 'Capital', sev: 'High', affected: 'NOC, LMT, RTX', volatility: 'High / Prime Earnings', sourceText: 'Northrop Grumman IR', status: 'Confirmed', nodeId: 'IN-NOC' },
  ];
  const seen = new Set(items.map(i => (i.dtg || '').trim().toUpperCase()));
  core.forEach((c, idx) => {
    if (!seen.has(c.dtg)) items.push({ calKey: `${c.dtg}::core-${idx}`, localPT: '', date: '', sourceUrl: '', ...c });
  });
  return items
    .map(it => ({ ...it, ts: parseDtgUtc(it.dtg) }))
    .sort((a, b) => (a.ts || 9e15) - (b.ts || 9e15))
    .slice(0, 12);
}

function findRelatedCatalystIntel(calItem, data) {
  if (!calItem || !data) return [];
  const txt = `${calItem.title || ''} ${calItem.affected || ''} ${calItem.sourceText || ''}`;
  const codes = [...new Set((txt.match(/\b(?:SC-\d+|SC-M\d+|TH-\d+|FA-\d+|R\d{2,3}|A00\d+\/\d+|BOD\s*26-\d+|S\.\s*6088)\b/gi) || []).map(x => x.toUpperCase()))];
  const keywords = (txt.toLowerCase().match(/\b(?:cuba|mufh|unsc|serbia|singapore|megaspeed|papercut|hormuz|rare-earth|magnet|truce|ukraine|finland|northrop|fomc)\b/g) || []);
  const hits = [];
  const seen = new Set();
  const feed = data.monitorFeed || [];
  for (let i = feed.length - 1; i >= 0 && hits.length < 2; i--) {
    const row = feed[i];
    const blob = `${row.id || ''} ${row.title || ''} ${row.summary || ''} ${row.event || ''} ${row.headline || ''} ${row.links || ''}`;
    const blobUp = blob.toUpperCase();
    const blobLow = blob.toLowerCase();
    const matched = codes.some(c => blobUp.includes(c)) || keywords.some(k => blobLow.includes(k));
    if (matched) {
      const label = row.title || row.headline || row.event || row.summary || '';
      const key = `MF:${row.id || i}`;
      if (label && !seen.has(key)) {
        seen.add(key);
        hits.push({
          tag: row.id || `FEED #${i + 1}`,
          dtg: row.dtg || row.date || '',
          text: String(label).slice(0, 160),
          tab: 'monitor',
        });
      }
    }
  }
  return hits;
}

function renderCalendarOverlayHtml() {
  const it = geoState.selectedCalendarItem;
  if (!it) return '';
  const cd = formatCountdown(it.ts);
  const node = MAP_NODES.find(x => x.id === it.nodeId);
  const sevUpper = String(it.sev || 'High').toUpperCase();
  const sevCls = /CRITICAL/.test(sevUpper)
    ? 'border-[#9E3A41] bg-[#1F0C0E] text-[#ff8a8e]'
    : (/HIGH/.test(sevUpper)
      ? 'border-[#9E7A38] bg-[#1D1508] text-[#f5c542]'
      : 'border-[#5D7F9E] bg-[#0D1824] text-[#9EB8D4]');
  const tickerChips = extractTickerChipsHtml(`${it.affected || ''} ${it.title || ''} ${node?.links || ''}`);
  const related = findRelatedCatalystIntel(it, state.data);
  const locText = node ? `${node.id} · ${node.label} (${fmtCoord(node.lon, node.lat)})` : (it.nodeId || 'GLOBAL');
  return `
    <div id="gm-cal-overlay-backdrop" class="absolute inset-0 z-[1000] bg-[#050507]/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4 select-text" role="dialog" aria-modal="true" aria-label="Catalyst Intelligence Detail">
      <div id="gm-cal-overlay" class="w-full max-w-2xl max-h-full overflow-y-auto thin-scroll bg-[#090C12]/92 backdrop-blur-md border border-[#3B4C62] shadow-[0_20px_55px_rgba(0,0,0,0.85)] p-3.5 sm:p-4 space-y-2.5 text-xs">
        <div class="flex items-start justify-between gap-2 border-b border-[#1E2530] pb-2">
          <div class="flex flex-wrap items-center gap-1.5 font-mono text-[9.5px]">
            <span class="px-1.5 py-0.5 border border-[#00d4ff]/60 bg-[#07161C] text-[#00d4ff] font-semibold uppercase tracking-wider">CATALYST DTG BRIEF</span>
            <span class="px-1.5 py-0.5 border ${sevCls} font-semibold uppercase">${esc(sevUpper)}</span>
            <span class="px-1.5 py-0.5 border border-[#2A3342] bg-[#0D1118] text-[#B8C4D4] uppercase">${esc(it.domain || 'Cross-Domain')}</span>
            ${it.status ? `<span class="px-1.5 py-0.5 border border-[#2F7D57]/60 bg-[#0B1912] text-[#43d98a] uppercase">${esc(it.status)}</span>` : ''}
          </div>
          <button type="button" id="gm-cal-overlay-close" class="shrink-0 px-2 py-0.5 border border-[#2A3342] bg-[#0D1118] font-mono text-[10px] text-[#9AA6B8] hover:text-white hover:border-[#5D7F9E]" title="Close overlay (Esc)">ESC / ✕</button>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px] bg-[#06080C]/80 border border-[#1B222D] px-2.5 py-1.5">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-white font-semibold tabular-nums">${esc(it.dtg || 'N/A')}</span>
            ${it.localPT ? `<span class="text-[#8E9EB3]">· ${esc(it.localPT)}</span>` : ''}
          </div>
          <span class="dtg-countdown font-semibold tabular-nums ${cd.tone}" data-dtg="${esc(it.dtg)}">${esc(cd.label)}</span>
        </div>

        <div class="text-[13px] text-[#F2F4F8] font-medium leading-relaxed bg-[#0D1118]/75 border border-[#1E2530] px-3 py-2.5">
          ${esc(it.title)}
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
          <div class="bg-[#0B0F16]/85 border border-[#1E2530] p-2.5 space-y-1">
            <div class="font-mono text-[9.5px] uppercase tracking-wider text-[#6E7F96]">Affected Markets / Exposure</div>
            <div class="text-[#E4E8F0] leading-snug">${esc(it.affected || node?.links || 'Cross-domain defense & macro watch')}</div>
            ${tickerChips ? `<div class="pt-1">${tickerChips}</div>` : ''}
          </div>
          <div class="bg-[#0B0F16]/85 border border-[#1E2530] p-2.5 space-y-1">
            <div class="font-mono text-[9.5px] uppercase tracking-wider text-[#6E7F96]">Volatility Regime &amp; Provenance</div>
            <div class="text-[#f5c542] font-mono text-[10.5px]">${esc(it.volatility || `${sevUpper} Catalyst Event`)}</div>
            <div class="text-[#9AA6B8] text-[10.5px] flex flex-wrap items-center gap-1.5 pt-0.5">
              <span>Source: ${esc(it.sourceText || 'GTRAX Snapshot Catalyst Ledger')}</span>
              ${it.sourceUrl ? `<a href="${esc(it.sourceUrl)}" target="_blank" rel="noopener noreferrer" class="font-mono text-[10px] underline text-[#5D9CE6] hover:text-white">VERIFY ↗</a>` : ''}
            </div>
          </div>
        </div>

        <div class="bg-[#0B0F16]/80 border border-[#1E2530] px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
          <span class="text-[#6E7F96]">MAPPED NODE: <span class="text-[#D4DDE8]">${esc(locText)}</span></span>
          ${node?.name ? `<span class="text-[#8E9EB3] truncate max-w-[320px]">${esc(node.name)}</span>` : ''}
        </div>

        ${related.length ? `
        <div class="bg-[#0B0F16]/80 border border-[#1E2530] p-2.5 space-y-1">
          <div class="font-mono text-[9.5px] uppercase tracking-wider text-[#6E7F96]">Linked Monitor Feed Intelligence</div>
          ${related.map(r => `
            <div class="flex items-start justify-between gap-2 text-[10.5px] border-t border-[#171D27] pt-1 first:border-t-0 first:pt-0">
              <div class="min-w-0">
                <span class="font-mono text-[9.5px] text-[#00d4ff] mr-1.5">${esc(r.tag)}</span>
                <span class="text-[#C8D0DC]">${esc(r.text)}</span>
              </div>
              <button type="button" class="gm-cal-rel-jump shrink-0 font-mono text-[9.5px] text-[#5D9CE6] hover:text-white underline" data-tab="${esc(r.tab)}">OPEN →</button>
            </div>
          `).join('')}
        </div>` : ''}

        <div class="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#1E2530] font-mono text-[10px]">
          <div class="flex flex-wrap items-center gap-1.5">
            <button type="button" id="gm-cal-overlay-copy" class="px-2.5 py-1 border border-[#2F7D57] bg-[#0C1D15] text-[#43d98a] hover:bg-[#132E21] uppercase">Copy Brief</button>
            <button type="button" id="gm-cal-overlay-pan" class="px-2.5 py-1 border border-[#5D7F9E] bg-[#0D1824] text-[#9EB8D4] hover:text-white uppercase">Focus Map Node</button>
          </div>
          <button type="button" id="gm-cal-overlay-full" class="px-2.5 py-1 border border-[#2A3342] bg-[#0D1118] text-[#B8C4D4] hover:text-white uppercase">Full DTG Calendar →</button>
        </div>
      </div>
    </div>
  `;
}

function buildSpotReportHtml(item) {
  if (!item) {
    return `<div class="border border-[#1E1E24] bg-[#08080A] px-3 py-2 text-[11px] font-mono text-[#5E5E68]">
      CLICK ANY MAP MARKER, CHOKEPOINT, ARC, OR CALENDAR ITEM TO OPEN OSINT SPOT REPORT
    </div>`;
  }
  const lens = state.lens || 'all';
  const isNode = item.lon !== undefined;
  const loc = isNode ? fmtCoord(item.lon, item.lat) : `${fmtCoord(item.from[0], item.from[1])} → ${fmtCoord(item.to[0], item.to[1])}`;
  const pillar = item.pillars
    ? (lens === 'all'
        ? `POL: ${item.pillars.policymaker} | CAP: ${item.pillars.capital} | MIL: ${item.pillars.military}`
        : `${lens.toUpperCase()}: ${item.pillars[lens] || item.pillars.policymaker}`)
    : (item.impact || '');
  return `
    <div class="border border-[#2A2A32] bg-[#08080A] p-3 text-xs space-y-2">
      <div class="flex flex-wrap items-start justify-between gap-2 border-b border-[#1E1E24] pb-1.5">
        <div>
          <span class="font-mono text-[10px] px-1.5 py-0.5 border border-[#2A2A32] text-[#E8E8EC] mr-1.5">${esc(item.id)}</span>
          <span class="font-semibold text-[#E8E8EC]">${esc(item.name)}</span>
        </div>
        ${item.countryJumpId ? `<button id="gm-spot-country-jump" type="button" data-cp-id="${esc(item.countryJumpId)}" data-cp-name="${esc(item.countryJumpName || item.countryJumpId)}" class="text-[10px] font-mono px-2 py-0.5 border border-[#5D7F9E] bg-[#0E161E] text-[#E8E8EC] hover:bg-[#162433]">COUNTRIES →</button>` : ''}<button id="gm-spot-close" type="button" class="text-[10px] font-mono px-1.5 py-0.5 border border-[#2A2A32] text-[#8E8E98] hover:text-[#E8E8EC]">CLOSE</button>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-4 gap-2 text-[11px] font-mono">
        <div><span class="text-[#5E5E68]">DTG:</span> <span class="text-[#E8E8EC]">${esc(item.dtg || 'N/A')}</span></div>
        <div><span class="text-[#5E5E68]">LOC:</span> <span class="text-[#8E8E98]">${esc(loc)}</span></div>
        <div><span class="text-[#5E5E68]">TYPE:</span> <span class="text-[#9E7A38]">${esc((item.layer || 'event').toUpperCase())}</span></div>
        <div><span class="text-[#5E5E68]">CONF:</span> <span class="text-[#2F7D57]">${esc(item.confidence || 'B-2 (OSINT)')}</span></div>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px]">
        <div class="border border-[#1E1E24] bg-[#0D0D10] p-2">
          <div class="text-[10px] font-mono uppercase text-[#5E5E68] mb-0.5">Event / Capital Flow</div>
          <div class="text-[#E8E8EC]">${esc(item.flow || item.value || 'Undisclosed')}</div>
        </div>
        <div class="border border-[#1E1E24] bg-[#0D0D10] p-2">
          <div class="text-[10px] font-mono uppercase text-[#5E5E68] mb-0.5">NatSec Impact</div>
          <div class="text-[#E8E8EC]">${esc(item.impact || '—')}</div>
        </div>
        <div class="border border-[#1E1E24] bg-[#0D0D10] p-2">
          <div class="text-[10px] font-mono uppercase text-[#5E5E68] mb-0.5">Linked TH / SC / Tickers</div>
          <div class="font-mono text-[10px] text-[#9E7A38]">${esc(item.links || '—')}</div>
          ${extractTickerChipsHtml(`${item.flow || ''} ${item.links || ''} ${item.value || ''} ${item.name || ''}`)}
        </div>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div class="text-[#8E8E98]"><span class="font-mono text-[10px] text-[#5D7F9E] mr-1">3-PILLAR:</span>${esc(pillar)}</div>
        <div class="flex flex-wrap items-center gap-2">
          ${(item.verify || []).map(([lbl, url]) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="font-mono text-[10px] underline text-[#9E3A41] hover:text-[#E8E8EC]">${esc(lbl)} ↗</a>`).join('')}
          ${item.source ? `<a href="${esc(item.source)}" target="_blank" rel="noopener noreferrer" class="font-mono text-[10px] underline text-[#5D7F9E] hover:text-[#E8E8EC]">SOURCE →</a>` : ''}
        </div>
      </div>
    </div>
  `;
}

function renderMapSvgContent() {
  const land = WORLD_COUNTRY_PATHS.map(d =>
    `<path d="${d}" fill="#0D0D10" stroke="#24242C" stroke-width="0.6" vector-effect="non-scaling-stroke"/>`
  ).join('');

  // Subtle hairline graticule every 30° lon / 20° lat
  const grat = [];
  for (let lon = -150; lon <= 150; lon += 30) {
    const [x] = proj(lon, 0);
    grat.push(`<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke="#141418" stroke-width="0.5" vector-effect="non-scaling-stroke"/>`);
  }
  for (let lat = -40; lat <= 80; lat += 20) {
    const [, y] = proj(0, lat);
    grat.push(`<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#141418" stroke-width="0.5" vector-effect="non-scaling-stroke"/>`);
  }

  // Strategic tension watch corridors
  const zones = geoState.showZones ? TENSION_ZONES.map(z => {
    const pts = z.poly.map(([lo, la]) => proj(lo, la).map(v => v.toFixed(1)).join(',')).join(' ');
    return `<polygon points="${pts}" fill="${z.color}" fill-opacity="0.10" stroke="${z.color}" stroke-opacity="0.55" stroke-width="0.8" stroke-dasharray="3 2" vector-effect="non-scaling-stroke"><title>${esc(z.name)} — ${esc(z.note)}</title></polygon>`;
  }).join('') : '';

  // Range / proximity rings (500 km / 1,500 km) on selected node
  let rings = '';
  if (geoState.showRings && geoState.selected && geoState.selected.lon !== undefined) {
    const { lon, lat } = geoState.selected;
    rings = `
      <path d="${buildRingPath(lon, lat, 500)}" fill="none" stroke="#2A2A32" stroke-width="0.9" stroke-dasharray="2 2" vector-effect="non-scaling-stroke"/>
      <path d="${buildRingPath(lon, lat, 1500)}" fill="none" stroke="#2A2A32" stroke-width="0.8" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/>
    `;
  }

  // Animated great-circle arcs
  const arcs = MAP_ARCS.filter(a => matchesLayer(a.layer)).map(a => {
    const d = buildArcPath(a.from[0], a.from[1], a.to[0], a.to[1]);
    const isSel = geoState.selected?.id === a.id;
    const op = matchesTimeline(a) ? (isSel ? '1' : '0.82') : '0.18';
    return `<g class="gm-arc cursor-pointer" data-aid="${esc(a.id)}"><path d="${d}" fill="none" stroke="transparent" stroke-width="18" pointer-events="stroke" vector-effect="non-scaling-stroke"/><path d="${d}" fill="none" stroke="${a.color}" stroke-width="${isSel ? a.width + 0.8 : a.width}" stroke-dasharray="${a.dash}" opacity="${op}" class="${geoState.playing ? 'gm-arc-anim' : ''}" vector-effect="non-scaling-stroke"><title>${esc(a.name)}</title></path></g>`;
  }).join('');

  // MIL-STD geometric markers
  const nodes = MAP_NODES.filter(n => matchesLayer(n.layer) && !(geoState.showEvents && n.layer === 'events')).map(n => symbolSvg(n, geoState.selected?.id)).join('');

    // v2.7 Optional Tactical Layers (independent toggles)
  let tacticalSvg = '';
  if (geoState.showMaritime) {
    // v2.54: Decorative static shipping lanes removed. Only live AIS vessels draw here when a key is active.
    if (geoState.aisStatus === 'LIVE AIS' && geoState.aisVessels.size) {
      tacticalSvg += Array.from(geoState.aisVessels.values()).map(v => {
        const [vx, vy] = proj(v.lon, v.lat);
        return `<g class="gm-tact-item cursor-pointer" data-tkind="ais" data-tid="${esc(v.mmsi)}"><circle cx="${vx.toFixed(1)}" cy="${vy.toFixed(1)}" r="10" fill="transparent" pointer-events="all"/><circle cx="${vx.toFixed(1)}" cy="${vy.toFixed(1)}" r="2.2" fill="#5D7F9E" stroke="#E8E8EC" stroke-width="0.4" vector-effect="non-scaling-stroke"><title>${esc(v.name)} (${esc(v.mmsi)})</title></circle></g>`;
      }).join('');
    }
  }
  // v2.54: Static decorative AIR_COMM_CORRIDORS removed in favor of data-driven Flow-Compromise Alerts.
  const __flowAlerts = deriveFlowCompromiseAlerts(state.data);
  const __eventSymbols = parseEventSymbols(state.data);
  if (geoState.showFlowAlerts) {
    tacticalSvg += __flowAlerts.map(fa => {
      const fm = FLOW_TYPE_META[fa.flowType] || { color: '#C47E2C', dash: '5 3', w: 1.8 };
      const inWin = isWithinRecency(fa.ts, geoState.eventRecency);
      const isSel = geoState.popupItem && geoState.popupItem.id === fa.id;
      const d = buildArcPath(fa.from[0], fa.from[1], fa.to[0], fa.to[1], 0.22);
      const [mx, my] = proj((fa.from[0] + fa.to[0]) / 2, (fa.from[1] + fa.to[1]) / 2);
      const op = inWin ? (isSel ? '1' : '0.90') : '0.16';
      return `<g class="gm-tact-item cursor-pointer" data-tkind="flow_alert" data-tid="${esc(fa.id)}">
        <path d="${d}" fill="none" stroke="transparent" stroke-width="16" pointer-events="stroke" vector-effect="non-scaling-stroke"/>
        <path d="${d}" fill="none" stroke="${fm.color}" stroke-width="${isSel ? fm.w + 1.1 : fm.w}" stroke-dasharray="${fm.dash}" opacity="${op}" class="${geoState.playing && inWin ? 'gm-arc-anim' : ''}" vector-effect="non-scaling-stroke"><title>${esc(fa.title)} [${esc(fa.status)}] — ${esc(fa.flowType)}</title></path>
        <circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="${isSel ? '4.8' : '3.2'}" fill="#050507" stroke="${fm.color}" stroke-width="1.2" opacity="${op}" vector-effect="non-scaling-stroke"/>
      </g>`;
    }).join('');
  }
  if (geoState.showEvents) {
    tacticalSvg += __eventSymbols.map(ev => {
      const inWin = isWithinRecency(ev.ts, geoState.eventRecency);
      if (!inWin && geoState.eventRecency !== 'ALL') return '';
      const [ex, ey] = proj(ev.lon, ev.lat);
      const isSel = geoState.popupItem && geoState.popupItem.id === ev.id;
      return `<g class="gm-tact-item cursor-pointer" data-tkind="event_sym" data-tid="${esc(ev.id)}">
        <circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="10" fill="transparent" pointer-events="all"/>
        ${eventShapeSvg(ev, ex, ey, isSel)}
        <title>${esc(ev.rowRef)} — ${esc(ev.headline)} (${esc(ev.domain)} | ${esc(ev.dtg)})</title>
      </g>`;
    }).join('');
  }
  if (geoState.showAirMil) {
    tacticalSvg += AIR_MIL_HUBS.map(h => {
      const [hx, hy] = proj(h.lon, h.lat);
      return `<g class="gm-tact-item cursor-pointer" data-tkind="airhub" data-tid="${esc(h.id)}"><circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="12" fill="transparent" pointer-events="all"/><rect x="${(hx - 2.6).toFixed(1)}" y="${(hy - 2.6).toFixed(1)}" width="5.2" height="5.2" fill="#08080A" stroke="#9E7A38" stroke-width="1" vector-effect="non-scaling-stroke"/><text x="${(hx + 4.5).toFixed(1)}" y="${(hy + 2).toFixed(1)}" fill="#C2994A" font-family="JetBrains Mono, monospace" font-size="5.2">${esc(h.id.replace('AM-', ''))}</text></g>`;
    }).join('');
    if (geoState.airMilStatus === 'LIVE' && geoState.airMilList.length) {
      tacticalSvg += geoState.airMilList.map(a => {
        const [ax, ay] = proj(a.lon, a.lat);
        return `<g class="gm-tact-item cursor-pointer" data-tkind="airmil" data-tid="${esc(a.hex)}" transform="translate(${ax.toFixed(1)},${ay.toFixed(1)}) rotate(${Math.round(a.hdg)})"><circle r="9" fill="transparent" pointer-events="all"/><polygon points="0,-3.4 2.3,2.8 0,1.4 -2.3,2.8" fill="#9E7A38" stroke="#050507" stroke-width="0.3"/></g>`;
      }).join('');
    }
  }
  if (geoState.showAirspace || geoState.showTacticalMap) {
    const amSnap = getAirspaceLayerSnapshot();
    const [cx, cy] = proj(amSnap.lon, amSnap.lat);
    const dLatDeg = amSnap.dist / 60;
    const cosLat = Math.max(0.2, Math.cos((amSnap.lat * Math.PI) / 180));
    const dLonDeg = dLatDeg / cosLat;
    const [pxEdge, pyEdge] = proj(amSnap.lon + dLonDeg, amSnap.lat + dLatDeg);
    const rx = Math.max(2.5, Math.abs(pxEdge - cx));
    const ry = Math.max(2.5, Math.abs(cy - pyEdge));
    tacticalSvg += `
      <g class="pointer-events-none">
        <ellipse cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" rx="${rx.toFixed(2)}" ry="${ry.toFixed(2)}" fill="#54A47D" fill-opacity="0.06" stroke="#54A47D" stroke-width="0.85" stroke-dasharray="2.5 2" vector-effect="non-scaling-stroke"/>
        <line x1="${(cx - 2.2).toFixed(2)}" y1="${cy.toFixed(2)}" x2="${(cx + 2.2).toFixed(2)}" y2="${cy.toFixed(2)}" stroke="#54A47D" stroke-width="0.7" vector-effect="non-scaling-stroke"/>
        <line x1="${cx.toFixed(2)}" y1="${(cy - 2.2).toFixed(2)}" x2="${cx.toFixed(2)}" y2="${(cy + 2.2).toFixed(2)}" stroke="#54A47D" stroke-width="0.7" vector-effect="non-scaling-stroke"/>
        <text x="${cx.toFixed(2)}" y="${(cy - ry - 2.2).toFixed(2)}" text-anchor="middle" fill="#54A47D" font-family="JetBrains Mono, monospace" font-size="4.2" stroke="#050507" stroke-width="0.9" paint-order="stroke">${esc(amSnap.sectorLabel)} · ${amSnap.dist} NM</text>
      </g>
    `;
    const vbW = geoState.vb[2] || 1000;
    const isZoomedIn = vbW <= 250; // Z >= 4x
    const acList = amSnap.filtered.filter(a => a.lat !== null && a.lon !== null).slice(0, 180);
    if (!isZoomedIn) {
      // World / zoomed-out view: single clean sector beacon + crisp micro-dots (zero huge directional arrows)
      tacticalSvg += `<g class="pointer-events-none"><circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="4.5" fill="none" stroke="#54A47D" stroke-width="1" stroke-opacity="0.7" vector-effect="non-scaling-stroke"><title>${esc(amSnap.sectorLabel)} — ${acList.length} live ADS-B track(s). Zoom in (≥4x) or switch to Tactical Zoom for directional icons.</title></circle><circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="1.4" fill="#54A47D" /></g>`;
      tacticalSvg += acList.map(a => {
        const [ax, ay] = proj(a.lon, a.lat);
        const col = a.isSquawkAlert ? '#E37A80' : (a.isMil ? '#A9B4DF' : (a.isSlow ? '#C2994A' : (a.isLow ? '#54A47D' : '#8E8E98')));
        return `<circle class="gm-tact-item cursor-pointer" data-tkind="airspace_ac" data-tid="${esc(a.hex)}" cx="${ax.toFixed(2)}" cy="${ay.toFixed(2)}" r="${Math.max(0.55, vbW * 0.0012).toFixed(2)}" fill="${col}" fill-opacity="0.88" stroke="#050507" stroke-width="0.25" vector-effect="non-scaling-stroke"><title>${esc(a.callsign)} (${esc(a.type)}) · ALT ${esc(a.altLabel)} ft · GS ${a.gsKt ?? '—'} kt</title></circle>`;
      }).join('');
    } else {
      // Zoomed-in (Z >= 4x): compact, dynamically scaled directional chevrons
      const baseSc = Math.max(0.18, Math.min(0.85, vbW / 240));
      tacticalSvg += acList.map(a => {
        const [ax, ay] = proj(a.lon, a.lat);
        const col = a.isSquawkAlert ? '#E37A80' : (a.isMil ? '#A9B4DF' : (a.isSlow ? '#C2994A' : (a.isLow ? '#54A47D' : '#8E8E98')));
        const rot = a.track !== null ? Math.round(a.track) : 0;
        const isSel = geoState.selected && geoState.selected.id === `ADSB-${a.hex}`;
        const sc = (baseSc * (isSel ? 1.35 : 1)).toFixed(3);
        return `<g class="gm-tact-item cursor-pointer" data-tkind="airspace_ac" data-tid="${esc(a.hex)}" transform="translate(${ax.toFixed(2)},${ay.toFixed(2)}) rotate(${rot}) scale(${sc})"><circle r="6" fill="transparent" pointer-events="all"/><polygon points="0,-2.6 1.7,2.0 0,0.9 -1.7,2.0" fill="${col}" stroke="#050507" stroke-width="0.25" vector-effect="non-scaling-stroke"><title>${esc(a.callsign)} (${esc(a.type)}) · ALT ${esc(a.altLabel)} ft · GS ${a.gsKt ?? '—'} kt</title></polygon></g>`;
      }).join('');
    }
  }
  if (geoState.showRegions && state.data) {
    tacticalSvg += (state.data.countryProfiles || []).filter(cp => Number.isFinite(Number(cp.lat)) && Number.isFinite(Number(cp.lon)) && cp.lat !== '' && cp.lon !== '').map(cp => {
      cp = { ...cp, lat: Number(cp.lat), lon: Number(cp.lon) };
      const [rx, ry] = proj(cp.lon, cp.lat);
      const code = cp.isoCode || cp.id;
      const isSel = geoState.selected && geoState.selected.id === cp.id;
      return `<g class="gm-tact-item cursor-pointer" data-tkind="region" data-tid="${esc(cp.id)}">
        <circle cx="${rx.toFixed(1)}" cy="${ry.toFixed(1)}" r="12" fill="transparent" pointer-events="all"/>
        <circle cx="${rx.toFixed(1)}" cy="${ry.toFixed(1)}" r="${isSel ? '5.2' : '4.0'}" fill="#08080A" stroke="${isSel ? '#E8E8EC' : '#5D7F9E'}" stroke-width="${isSel ? '1.3' : '0.9'}" vector-effect="non-scaling-stroke"><title>${esc(cp.id)} — ${esc(cp.country)} (${esc(cp.theater || '')})</title></circle>
        <text x="${rx.toFixed(1)}" y="${(ry - 5.8).toFixed(1)}" text-anchor="middle" font-family="JetBrains Mono, ui-monospace, monospace" font-size="6.4" fill="${isSel ? '#FFFFFF' : '#9EB8D4'}" stroke="#050507" stroke-width="1.4" paint-order="stroke">${esc(code)}</text>
      </g>`;
    }).join('');
  }
  if (geoState.showIntelHqs && typeof INTEL_HQ_NODES !== 'undefined') {
    const hqColor = (t) => {
      if (t === 'Intel') return '#C47E2C';
      if (t === 'Defense Ministry') return '#7A9EC2';
      if (t === 'Cyber/Signals') return '#2F9E6E';
      return '#B280D9';
    };
    tacticalSvg += INTEL_HQ_NODES.map(hq => {
      const [hx, hy] = proj(hq.lon, hq.lat);
      const col = hqColor(hq.type);
      const isSel = geoState.selected && geoState.selected.id === hq.id;
      return `<g class="gm-tact-item cursor-pointer" data-tkind="intelhq" data-tid="${esc(hq.id)}">
        <circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="10" fill="transparent" pointer-events="all"/>
        <rect x="${(hx - (isSel ? 3.2 : 2.2)).toFixed(1)}" y="${(hy - (isSel ? 3.2 : 2.2)).toFixed(1)}" width="${isSel ? '6.4' : '4.4'}" height="${isSel ? '6.4' : '4.4'}" fill="${col}" stroke="#050507" stroke-width="0.6" transform="rotate(45 ${hx.toFixed(1)} ${hy.toFixed(1)})" vector-effect="non-scaling-stroke"><title>${esc(hq.name)} — ${esc(hq.country)} (${esc(hq.cpId)}) | ${esc(hq.type)} | ${esc(hq.city)} | ${esc(hq.source)}</title></rect>
      </g>`;
    }).join('');
  }
  if (geoState.showNexus && state.data) {
    const drawNx = (arr, kind, col) => (arr || []).filter(x => typeof x.lat === 'number' && typeof x.lon === 'number').map(x => {
      const [nx, ny] = proj(x.lon, x.lat);
      return `<g class="gm-tact-item cursor-pointer" data-tkind="nexus_${kind}" data-tid="${esc(x.id)}"><circle cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="11" fill="transparent" pointer-events="all"/><rect x="${(nx - 2.4).toFixed(1)}" y="${(ny - 2.4).toFixed(1)}" width="4.8" height="4.8" fill="${col}" stroke="#050507" stroke-width="0.5" vector-effect="non-scaling-stroke"><title>${esc(x.name)} (${kind.toUpperCase()})</title></rect></g>`;
    }).join('');
    tacticalSvg += drawNx(state.data.robotics, 'robotics', '#9E7A38');
    tacticalSvg += drawNx(state.data.researchPartners, 'academic', '#5D7F9E');
  }
  if (geoState.showCyber && state.data) {
    const drawPts = (arr, kind, col) => (arr || []).filter(x => typeof x.lat === 'number' && typeof x.lon === 'number').map(x => {
      const [cx, cy] = proj(x.lon, x.lat);
      return `<g class="gm-tact-item cursor-pointer" data-tkind="cyber_${kind}" data-tid="${esc(x.id)}"><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="11" fill="transparent" pointer-events="all"/><rect x="${(cx - 2.3).toFixed(1)}" y="${(cy - 2.3).toFixed(1)}" width="4.6" height="4.6" fill="${col}" stroke="#050507" stroke-width="0.5" vector-effect="non-scaling-stroke"><title>${esc(x.name)} (${kind.toUpperCase()} HAT)</title></rect></g>`;
    }).join('');
    tacticalSvg += drawPts(state.data.cyberBlue, 'blue', '#5D7F9E');
    tacticalSvg += drawPts(state.data.cyberRed, 'red', '#9E3A41');
    tacticalSvg += drawPts(state.data.cyberWhite, 'white', '#2F7D57');
  }
  if (geoState.showNuclear && state.data) {
    const nSites = state.data.nuclearSites || [];
    const nAgs = state.data.nuclearAgencies || [];
    tacticalSvg += nSites.filter(s => typeof s.lat === 'number' && typeof s.lon === 'number').map(s => {
      const [nx, ny] = proj(s.lon, s.lat);
      const isWatch = /Conflict|Fuel/i.test(`${s.status} ${s.category}`);
      const isHist = /Historic/i.test(s.status);
      const col = isHist ? '#9E3A41' : isWatch ? '#9E7A38' : '#5D7F9E';
      return `<g class="gm-tact-item cursor-pointer" data-tkind="nucsite" data-tid="${esc(s.id)}"><circle cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="12" fill="transparent" pointer-events="all"/><polygon points="${nx.toFixed(1)},${(ny - 3.3).toFixed(1)} ${(nx + 3.1).toFixed(1)},${ny.toFixed(1)} ${nx.toFixed(1)},${(ny + 3.3).toFixed(1)} ${(nx - 3.1).toFixed(1)},${ny.toFixed(1)}" fill="${col}" stroke="#050507" stroke-width="0.5" vector-effect="non-scaling-stroke"><title>${esc(s.name)} (${esc(s.status)})</title></polygon></g>`;
    }).join('');
    tacticalSvg += nAgs.filter(a => typeof a.lat === 'number' && typeof a.lon === 'number').map(a => {
      const [ax, ay] = proj(a.lon, a.lat);
      return `<g class="gm-tact-item cursor-pointer" data-tkind="nucagency" data-tid="${esc(a.id)}"><circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="11" fill="transparent" pointer-events="all"/><rect x="${(ax - 2.4).toFixed(1)}" y="${(ay - 2.4).toFixed(1)}" width="4.8" height="4.8" fill="#08080A" stroke="#2F7D57" stroke-width="0.9" vector-effect="non-scaling-stroke"><title>${esc(a.acronym)} — ${esc(a.name)}</title></rect></g>`;
    }).join('');
  }
  if (geoState.showConflicts) {
    tacticalSvg += CONFLICT_POINTS.map(cf => {
      const [cx, cy] = proj(cf.lon, cf.lat);
      return `<g class="gm-tact-item cursor-pointer" data-tkind="conflict" data-tid="${esc(cf.id)}"><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="14" fill="transparent" pointer-events="all"/><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="7.5" fill="none" stroke="#9E3A41" stroke-width="0.9" stroke-dasharray="2 2" opacity="0.85" vector-effect="non-scaling-stroke"/><polygon points="${cx.toFixed(1)},${(cy - 3.8).toFixed(1)} ${(cx + 3.4).toFixed(1)},${(cy + 2.8).toFixed(1)} ${(cx - 3.4).toFixed(1)},${(cy + 2.8).toFixed(1)}" fill="#9E3A41" stroke="#050507" stroke-width="0.5" vector-effect="non-scaling-stroke"/></g>`;
    }).join('');
  }
  return `${grat.join('')}${land}${zones}${rings}${tacticalSvg}${arcs}${nodes}`;
}


// === GTRAX v2.19 — CROSS-MARKET IMPACT ALERT SYSTEM (SNAPSHOT ALERTS // PROXY-READY) ===
// Strictly verified snapshot data — zero fabricated live exchange WebSocket ticks.
export const CROSS_MARKET_ALERTS = [
  {
    id: 'ALT-01', sev: 'CRITICAL', assets: ['Equities/ETFs', 'Commodities'],
    title: 'China Rare-Earth / NdFeB Ban (010500Z JAN 27) & Truce Expiry (100001Z JAN 27)',
    nodeId: 'IN-CN-RE', arcIds: ['SC-RE-US', 'SC-RE-EU'], stopKey: '01 JAN 27', dtg: '010500Z JAN 27',
    status: 'COUNTDOWN / SNAPSHOT', tickers: 'REMX (-1.79%), MP (-0.92%), LYC, LMT, RTX',
    impact: 'Rare-earth magnet & Ga/Ge/Sb supply-shock risk ahead of Jan 1 Pentagon ban & Jan 10 PRC truce expiry.',
    links: 'SC-02, SC-M01, SC-M02 | TH-05, TH-06',
    pillars: {
      policymaker: 'Coordinate allied heavy-RE refining & DFARS compliance waivers.',
      capital: 'High dispersion across REMX, MP, LYC vs. prime magnet-cost margins.',
      military: 'Protect Tier-2/3 actuator, guidance & SRM inventory buffers.'
    },
    source: 'https://www.usgs.gov/'
  },
  {
    id: 'ALT-02', sev: 'CRITICAL', assets: ['Equities/ETFs', 'Exchanges', 'FX'],
    title: 'S. 6088 Export Controls Veto-Signal Reversal (Dec 24)',
    nodeId: 'EV-DC', arcIds: ['SC-TW-US', 'SC-KR-US', 'SC-NL-TW'], stopKey: '24 DEC 26', dtg: '242340Z DEC 26',
    status: 'POLICY WATCH', tickers: 'SMH, TAIEX/TSM, KRX/SK Hynix, USD/CNH, USD/TWD',
    impact: 'Veto reversed (signing announced); tightens U.S./allied AI & semiconductor compute export controls.',
    links: 'FA-02, TH-14, SC-01',
    pillars: {
      policymaker: 'Track Presidential signature & BIS rulemaking window (10-yr statute).',
      capital: 'Monitor TAIEX/KRX compute beta and USD/CNH, USD/TWD hedging.',
      military: 'Accelerates trusted-foundry & allied defense-AI supply bifurcation.'
    },
    source: 'https://www.cbsnews.com/news/trump-says-he-will-sign-export-controls-bill-into-law/'
  },
  {
    id: 'ALT-03', sev: 'HIGH', assets: ['Equities/ETFs'],
    title: 'HII Ingalls Physical AI Blasting Pilot',
    nodeId: 'IN-HII', arcIds: ['MF-HII'], stopKey: '24 DEC 26', dtg: '240000Z DEC 26',
    status: 'VERIFIED SNAPSHOT MOVE', tickers: 'HII +1.76% ($322.90), ITA +0.70%, PPA +0.58%, XAR +0.55%',
    impact: 'Shipyard automation signal improving hull-throughput productivity across U.S. defense primes/ETFs.',
    links: 'CP-01 | HII, ITA, PPA, XAR',
    pillars: {
      policymaker: 'Supports domestic naval shipyard throughput & labor bottlenecks.',
      capital: 'Verified snapshot: HII +1.76% ($322.90); broad defense ETFs bid.',
      military: 'Accelerates destroyer/amphibious build & maintenance turnaround.'
    },
    source: 'https://www.hii.com/'
  },
  {
    id: 'ALT-04', sev: 'HIGH', assets: ['Exchanges', 'FX', 'Equities/ETFs'],
    title: 'Hanwha Systems ₩165.3B (~$124M, ~4.5% of 2025 rev) Cheongwang C-UAS',
    nodeId: 'IN-KR', arcIds: ['MF-KR'], stopKey: '24 DEC 26', dtg: '240000Z DEC 26',
    status: 'VERIFIED AWARD', tickers: 'KRX: Hanwha Systems, USD/KRW',
    impact: 'Domestic ROK C-UAS award reinforcing Korean defense-industrial momentum & export pipeline.',
    links: 'CP-05 | TH-20',
    pillars: {
      policymaker: 'Deepens allied interoperability on counter-UAS & laser/EW systems.',
      capital: '₩165.3B (~$124M) award equals ~4.5% of 2025 revenue; watch KRX/KRW.',
      military: 'Adds scalable layered C-UAS defense against drone swarms.'
    },
    source: 'https://www.sipri.org/'
  },
  {
    id: 'ALT-05', sev: 'HIGH', assets: ['Equities/ETFs', 'FX', 'Macro'],
    title: 'U.S.–Israel FMF Policy Shift Report ($3.8B/yr Ending 2 Yrs Early Watch)',
    nodeId: 'EV-IL', arcIds: ['MF-IL'], stopKey: '24 DEC 26', dtg: '241500Z DEC 26',
    status: 'POLICY WATCH', tickers: 'TASE, USD/ILS, LMT, RTX, ESLT',
    impact: 'Potential early restructuring of $3.8B/yr FMF package reshapes bilateral procurement & FX outlook.',
    links: 'TH-17, TH-20 | SC-04',
    pillars: {
      policymaker: 'Monitor Congressional authorization & coalition defense commitments.',
      capital: 'Watch TASE defense equities, USD/ILS & LMT/RTX FMF backlog mix.',
      military: 'Track multi-tier IAMD interceptor replenishment funding sources.'
    },
    source: 'https://understandingwar.org/'
  },
  {
    id: 'ALT-06', sev: 'HIGH', assets: ['Exchanges', 'FX', 'Commodities'],
    title: 'Bangladesh–China CATIC J-10CE G2G Deal',
    nodeId: 'EV-BD', arcIds: ['MF-BD'], stopKey: '24 DEC 26', dtg: '242340Z DEC 26',
    status: 'UNDISCLOSED / EST. ~$2.3B', tickers: 'BDT, INR, AVIC/CATIC (South Asia defense)',
    impact: 'Value undisclosed (prior rpt est. ~$2.3B qualitative only); shifts Bay of Bengal defense/FX dynamics.',
    links: 'ARC-006 | CP-02',
    pillars: {
      policymaker: 'Signals expanding PRC fighter-export footprint near India.',
      capital: 'Excluded from contract SUM until official figure confirmed.',
      military: 'Alters regional Indian Ocean littoral air-power balance.'
    },
    source: 'https://www.sipri.org/'
  },
  {
    id: 'ALT-07', sev: 'HIGH', assets: ['Commodities', 'FX', 'Macro'],
    title: 'Ukraine/Belarus Dec 24 Strikes & Hormuz/Red Sea Corridor Watch',
    nodeId: 'EV-IR', arcIds: [], stopKey: '24 DEC 26', dtg: '242340Z DEC 26',
    status: 'POLICY WATCH', tickers: 'Brent (BNO), TTF Gas, BWET, EUR/USD',
    impact: 'Dual theater risk sustains tanker war-risk premia, energy volatility & EU fiscal defense pressure.',
    links: 'TH-12, TH-16 | SC-03, SC-05',
    pillars: {
      policymaker: 'Balance maritime escort deterrence & Ukraine truce monitoring.',
      capital: 'Energy/shipping risk premia (Brent/TTF/BWET) & EUR/USD sensitivity.',
      military: 'Watch Gulf MCM/C-UAS posture and E. Europe air-raid tempo.'
    },
    source: 'https://apnews.com/article/russia-ukraine-war-ceasefire-trump-e3b92129ffc2db9cc4e56f2ef914c482'
  },
  {
    id: 'ALT-08', sev: 'CRITICAL', assets: ['Macro', 'Equities/ETFs'],
    title: 'CISA KEV / BOD 26-04 Deadline (262359Z DEC 26) & TH-23 ARTEX AI Cyber',
    nodeId: 'EV-DC', arcIds: [], stopKey: '26 DEC 26', dtg: '262359Z DEC 26',
    status: 'COUNTDOWN', tickers: 'CIBR, PANW, CRWD, NET, ZS, LDOS, BAH',
    impact: 'Mandatory federal remediation deadline amid automated multi-agent AI exploitation loops (TH-23).',
    links: 'FA-01, TH-23, TH-01, TH-02 | SC-06',
    pillars: {
      policymaker: 'Verify federal agency BOD 26-04 compliance & CISA reporting.',
      capital: 'Tailwind for ASM, WAF/RASP, MDR & zero-trust cybersecurity vendors.',
      military: 'Harden DIB/cloud perimeters; shorten n-day patch cycles <24h.'
    },
    source: 'https://github.com/cisagov/kev-data'
  },
  {
    id: 'ALT-09', sev: 'HIGH', assets: ['Macro', 'FX', 'Equities/ETFs'],
    title: 'Upcoming 261430Z JAN 27 NOC Earnings & 271900Z JAN 27 FOMC Decision',
    nodeId: 'IN-NOC', arcIds: [], stopKey: '26 JAN 27', dtg: '261430Z JAN 27',
    status: 'COUNTDOWN', tickers: 'NOC, LMT, RTX, DXY / USD, UST 10Y',
    impact: 'Back-to-back prime backlog/margin guide and rate decision set Q1 defense-equity valuation multiples.',
    links: 'FA-09 | CP-01',
    pillars: {
      policymaker: 'Sentinel/B-21 cost baseline & FY27 appropriations context.',
      capital: 'Key macro/rates (USD, UST) & defense-prime multiple catalyst.',
      military: 'Tracks strategic triad & space modernization delivery cadence.'
    },
    source: 'https://investor.northropgrumman.com/'
  }
];

const ALERT_CFG_KEY = 'gtrax_alert_cfg_v1';
function loadAlertCfg() {
  try {
    const raw = localStorage.getItem(ALERT_CFG_KEY);
    return raw ? JSON.parse(raw) : { sev: 'all', asset: 'all', badge: true, openCfg: false };
  } catch { return { sev: 'all', asset: 'all', badge: true, openCfg: false }; }
}
function saveAlertCfg(cfg) {
  try { localStorage.setItem(ALERT_CFG_KEY, JSON.stringify(cfg)); } catch {}
}
const alertCfg = loadAlertCfg();
let selectedAlertId = null;

function scoreByLens(text, lens) {
  if (!lens || lens === 'all') return 1;
  const t = String(text || '').toLowerCase();
  if (lens === 'policymaker') return /(fms|sanction|export|policy|treaty|statute|truce|veto|nato|congress|fomc|bod 26-04)/.test(t) ? 2 : 0;
  if (lens === 'capital') return /(earnings|m&a|%|\$|mineral|rare-earth|remx|mp|lmt|rtx|noc|hii|tsm|nvda|brent|fx|ust|etf|backlog)/.test(t) ? 2 : 0;
  if (lens === 'military') return /(strike|kinetic|blockade|hormuz|red sea|ukraine|belarus|missile|c-uas|iamd|cyber|artex|bod 26-04|shipyard|srm|f-35)/.test(t) ? 2 : 0;
  return 1;
}

function getFilteredAlerts() {
  const lens = state.lens || 'all';
  return CROSS_MARKET_ALERTS.filter(a => {
    if (alertCfg.sev === 'critical' && a.sev !== 'CRITICAL') return false;
    if (alertCfg.sev === 'high' && !['CRITICAL', 'HIGH'].includes(a.sev)) return false;
    if (alertCfg.asset !== 'all' && !a.assets.includes(alertCfg.asset)) return false;
    return true;
  }).map(a => ({ ...a, _lensMatch: scoreByLens(`${a.title} ${a.impact} ${a.tickers} ${a.assets.join(' ')}`, lens) }))
    .sort((x, y) => y._lensMatch - x._lensMatch);
}

function buildAlertRailHtml() {
  const list = getFilteredAlerts();
  const critCount = CROSS_MARKET_ALERTS.filter(a => a.sev === 'CRITICAL').length;
  const assets = ['all', 'Equities/ETFs', 'Exchanges', 'FX', 'Commodities', 'Macro'];
  return `
    <div id="gm-alert-rail" class="mt-2.5 bg-[#0D0D10] border border-[#1E1E24] p-2.5 space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <span class="text-[10px] font-mono uppercase tracking-[0.12em] font-semibold text-[#E8E8EC]">Cross-Market Impact Alerts</span>
          <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[9px] font-mono text-[#8E8E98]">SNAPSHOT ALERTS // PROXY-READY</span>
          ${alertCfg.badge ? `<span class="px-1.5 py-0.5 border border-[#9E3A41] bg-[#160B0C] text-[9px] font-mono text-[#9E3A41] tabular-nums">${critCount} CRIT / ${list.length} SHOWN</span>` : ''}
        </div>
        <div class="flex flex-wrap items-center gap-1 text-[10px] font-mono">
          <select id="gm-alert-sev" class="px-1.5 py-0.5 bg-[#08080A] border border-[#1E1E24] text-[#E8E8EC]">
            <option value="all" ${alertCfg.sev === 'all' ? 'selected' : ''}>Sev: All</option>
            <option value="critical" ${alertCfg.sev === 'critical' ? 'selected' : ''}>Sev: Critical</option>
            <option value="high" ${alertCfg.sev === 'high' ? 'selected' : ''}>Sev: High+</option>
          </select>
          <select id="gm-alert-asset" class="px-1.5 py-0.5 bg-[#08080A] border border-[#1E1E24] text-[#E8E8EC]">
            ${assets.map(a => `<option value="${a}" ${alertCfg.asset === a ? 'selected' : ''}>${a === 'all' ? 'Asset: All' : a}</option>`).join('')}
          </select>
          <button type="button" id="gm-alert-cfg-btn" class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#08080A] text-[#8E8E98] hover:text-[#E8E8EC]">Cfg</button>
        </div>
      </div>
      ${alertCfg.openCfg ? `
        <div class="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 border border-[#2A2A32] bg-[#08080A] text-[10px] font-mono text-[#8E8E98]">
          <label class="inline-flex items-center gap-1.5 cursor-pointer">
            <input id="gm-alert-badge-chk" type="checkbox" ${alertCfg.badge ? 'checked' : ''} />
            <span>Show soundless badge count (saved in localStorage)</span>
          </label>
          <span>Proxy sync hook active — refreshes automatically when Apps Script returns new rows.</span>
        </div>
      ` : ''}
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-1.5 max-h-[156px] overflow-y-auto thin-scroll pr-0.5">
        ${list.map(a => {
          const rule = a.sev === 'CRITICAL' ? 'border-l-[#9E3A41]' : 'border-l-[#9E7A38]';
          const isSel = selectedAlertId === a.id;
          return `
            <button type="button" data-alert-id="${a.id}" class="gm-alert-card text-left px-2.5 py-1.5 bg-[#08080A] border border-[#1E1E24] border-l-2 ${rule} ${isSel ? 'ring-1 ring-[#E8E8EC]' : ''} ${(state.lens && state.lens !== 'all' && a._lensMatch === 0) ? 'opacity-50' : ''} hover:bg-[#121216]">
              <div class="flex items-center justify-between gap-1 text-[9px] font-mono">
                <span class="${a.sev === 'CRITICAL' ? 'text-[#9E3A41]' : 'text-[#9E7A38]'} font-semibold">${a.id} • ${a.sev}</span>
                <span class="text-[#5E5E68] truncate">${esc(a.status)}</span>
              </div>
              <div class="text-[11px] text-[#E8E8EC] font-medium truncate mt-0.5" title="${esc(a.title)}">${esc(a.title)}</div>
              <div class="text-[9px] font-mono text-[#8E8E98] truncate mt-0.5">${esc(a.tickers)}</div>
            </button>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function bindAlertEvents(host) {
  document.getElementById('gm-alert-sev')?.addEventListener('change', e => {
    alertCfg.sev = e.target.value; saveAlertCfg(alertCfg); renderGeoMapCommand();
  });
  document.getElementById('gm-alert-asset')?.addEventListener('change', e => {
    alertCfg.asset = e.target.value; saveAlertCfg(alertCfg); renderGeoMapCommand();
  });
  document.getElementById('gm-alert-cfg-btn')?.addEventListener('click', () => {
    alertCfg.openCfg = !alertCfg.openCfg; saveAlertCfg(alertCfg); renderGeoMapCommand();
  });
  document.getElementById('gm-alert-badge-chk')?.addEventListener('change', e => {
    alertCfg.badge = !!e.target.checked; saveAlertCfg(alertCfg); renderGeoMapCommand();
  });
  host.querySelectorAll('.gm-alert-card').forEach(btn => btn.addEventListener('click', () => {
    trackEvent('alert', btn.dataset.aid || 'item');
    const al = CROSS_MARKET_ALERTS.find(x => x.id === btn.dataset.alertId);
    if (!al) return;
    selectedAlertId = al.id;
    const node = MAP_NODES.find(x => x.id === al.nodeId);
    if (node) {
      const preset = THEATERS.find(t => t.id === node.theater);
      if (preset) { geoState.theater = preset.id; geoState.vb = [...preset.vb]; }
    }
    const sIdx = TIMELINE_STOPS.findIndex(st => st.key === al.stopKey);
    if (sIdx > 0) geoState.scrubIdx = sIdx;
    // Open Spot Report populated with exact Alert fields
    geoState.selected = {
      id: al.id,
      name: al.title,
      lon: node?.lon ?? -77.04,
      lat: node?.lat ?? 38.90,
      dtg: al.dtg,
      layer: `ALERT / ${al.assets.join(' + ')}`,
      confidence: al.status,
      flow: al.tickers,
      impact: al.impact,
      links: al.links,
      pillars: al.pillars,
      source: al.source
    };
    renderGeoMapCommand();
  }));
}

export function renderGeoMapCommand() {
  const host = document.getElementById('geomap-command-root');
  if (!host || !state.data) return;
  const calItems = getUnifiedCalendarItems(state.data).map(it => ({ ...it, _lensMatch: scoreByLens(`${it.title} ${it.domain}`, state.lens || 'all') })).sort((a, b) => b._lensMatch - a._lensMatch);
  const snapTs = state.data.meta?.snapshotTimestamp || '—';
  const nucPlotted = ((state.data?.nuclearSites || []).filter(s => typeof s.lat === 'number' && typeof s.lon === 'number').length) +
    ((state.data?.nuclearAgencies || []).filter(a => typeof a.lat === 'number' && typeof a.lon === 'number').length);
  const cyberPlotted = ['cyberBlue', 'cyberRed', 'cyberWhite'].reduce((n, k) => n + (state.data?.[k] || []).filter(x => typeof x.lat === 'number' && typeof x.lon === 'number').length, 0);
  const nexusPlotted = ['robotics', 'researchPartners'].reduce((n, k) => n + (state.data?.[k] || []).filter(x => typeof x.lat === 'number' && typeof x.lon === 'number').length, 0);
  const zoomScale = (1000 / geoState.vb[2]).toFixed(1);
  const activeLayerCount = geoState.layer === 'all' ? 4 : 1;

  host.innerHTML = `
    <div class="grid grid-cols-1 xl:grid-cols-12 gap-2.5">
      <!-- LEFT: Animated Geostrategic World Map + Docked Spot Report & Stream (~67%) -->
      <div class="xl:col-span-8 flex flex-col gap-2 min-w-0">
      <div class="bg-[#050507] border border-[#1E1E24] flex flex-col">
        <!-- Tactical Top Bar -->
        <div class="flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-1.5 border-b border-[#1E1E24] bg-[#08080A]">
          <div class="flex flex-wrap items-center gap-1.5">
            <div class="inline-flex border border-[#2A2A32] bg-[#050507]" role="group" aria-label="Map mode switch">
              <button type="button" id="gm-mode-cop" aria-pressed="${!geoState.showTacticalMap}" class="px-2.5 py-0.5 text-[10px] font-mono uppercase tracking-wider transition ${!geoState.showTacticalMap ? 'bg-[#1B1D29] text-[#E8E8EC] font-semibold' : 'text-[#8E8E98] hover:text-[#E8E8EC]'}">Global COP</button>
              <button type="button" id="gm-mode-tactical" aria-pressed="${Boolean(geoState.showTacticalMap)}" class="px-2.5 py-0.5 text-[10px] font-mono uppercase tracking-wider transition border-l border-[#2A2A32] ${geoState.showTacticalMap ? 'bg-[#102019] text-[#54A47D] font-semibold' : 'text-[#8E8E98] hover:text-[#E8E8EC]'}">Tactical Zoom</button>
            </div>
            <div class="gm-theater-bar flex flex-wrap items-center gap-1" role="group" aria-label="Theater presets">
            ${THEATERS.map(t => `<button type="button" data-theater="${t.id}" class="gm-theater-btn px-1.5 py-0.5 text-[10px] font-mono border ${geoState.theater === t.id ? 'border-[#5D7F9E] bg-[#121A22] text-[#E8E8EC]' : 'border-[#1E1E24] bg-[#0D0D10] text-[#8E8E98] hover:text-[#E8E8EC]'}">${esc(t.label)}</button>`).join('')}
          </div>
          </div>
          <div class="gm-base-layer-bar flex flex-wrap items-center gap-1">
            ${[
              ['all', 'All'], ['events', 'Events'], ['money', 'Money Flows'], ['supply', 'Supply Chains'], ['chokepoints', 'Chokepoints']
            ].map(([k, lbl]) => `<button type="button" data-layer="${k}" class="gm-layer-btn px-1.5 py-0.5 text-[10px] font-mono border ${geoState.layer === k ? 'border-[#E8E8EC] bg-[#121216] text-[#E8E8EC]' : 'border-[#1E1E24] bg-[#0D0D10] text-[#8E8E98] hover:text-[#E8E8EC]'}">${lbl}</button>`).join('')}
          </div>
        </div>

        <!-- Secondary HUD Control Row -->
        <div class="flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-1 border-b border-[#1E1E24] bg-[#08080A] text-[10px] font-mono">
          <div class="flex items-center gap-2 text-[#8E8E98]">
            <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[#E8E8EC]">UNCLAS // OSINT COP</span>
            <span class="hidden sm:inline text-[#5E5E68]">SNAPSHOT ${esc(snapTs)} • ${state.syncMode === 'live' ? 'LIVE PROXY' : 'STATIC (NO FAKE TICKS)'}</span>
          </div>
          <div class="gm-tact-bar flex flex-wrap items-center gap-1">
            <button type="button" id="gm-toggle-conflicts" class="gm-tact-btn px-2 py-0.5 border ${geoState.showConflicts ? 'border-[#9E3A41] bg-[#1A0D0E] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#0D0D10] text-[#8E8E98]'}">Conflicts <span class="ml-1 text-[9px] text-[#9E3A41]">9 OSINT</span></button>
            <button type="button" id="gm-toggle-flowalerts" class="gm-tact-btn px-2 py-0.5 border ${geoState.showFlowAlerts ? 'border-[#D64550] bg-[#1E0C0F] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#0D0D10] text-[#8E8E98]'}">Flow Alerts <span class="ml-1 text-[9px] text-[#D64550]">${deriveFlowCompromiseAlerts(state.data).length} ACTIVE</span></button>
            <button type="button" id="gm-toggle-events" class="gm-tact-btn px-2 py-0.5 border ${geoState.showEvents ? 'border-[#E09F3E] bg-[#1D1508] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#0D0D10] text-[#8E8E98]'}">Events <span class="ml-1 text-[9px] text-[#E09F3E]">${parseEventSymbols(state.data).filter(e => isWithinRecency(e.ts, geoState.eventRecency)).length}</span></button>
            <span class="inline-flex border border-[#2A2A32] bg-[#0D0D10]">${['24H','7D','30D','ALL'].map(r => `<button type="button" data-rec="${r}" class="gm-rec-btn px-1.5 py-0.5 text-[9px] ${geoState.eventRecency === r ? 'bg-[#1D1508] text-[#E09F3E] font-semibold' : 'text-[#8E8E98] hover:text-[#E8E8EC]'}">${r}</button>`).join('')}</span>
            <button type="button" id="gm-toggle-airmil" class="gm-tact-btn px-2 py-0.5 border ${geoState.showAirMil ? 'border-[#9E7A38] bg-[#1A150B] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#0D0D10] text-[#8E8E98]'}">Air: Mil <span class="ml-1 text-[9px] ${geoState.airMilStatus === 'LIVE' ? 'text-[#2F7D57]' : 'text-[#9E7A38]'}">${geoState.airMilStatus === 'LIVE' ? 'LIVE' : 'HUBS'}</span></button>
            <button type="button" id="gm-toggle-airspace" class="gm-tact-btn px-2 py-0.5 border ${geoState.showAirspace ? 'border-[#54A47D] bg-[#102019] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#0D0D10] text-[#8E8E98]'}">Airspace (IP) <span class="ml-1 text-[9px] text-[#54A47D]">${geoState.showAirspace ? (getAirspaceLayerSnapshot().loading || getAirspaceLayerSnapshot().ipStatus === 'DETECTING' ? 'SYNC' : `${getAirspaceLayerSnapshot().filtered.length} LIVE`) : 'LOCAL'}</span></button>
            
            <button type="button" id="gm-toggle-nuclear" class="gm-tact-btn px-2 py-0.5 border ${geoState.showNuclear ? 'border-[#2F7D57] bg-[#0B1610] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#0D0D10] text-[#8E8E98]'}">Nuclear <span class="ml-1 text-[9px] text-[#2F7D57]">${nucPlotted} PLOTTED</span></button>
            <button type="button" id="gm-toggle-cyber" class="gm-tact-btn px-2 py-0.5 border ${geoState.showCyber ? 'border-[#5D7F9E] bg-[#0E161E] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#0D0D10] text-[#8E8E98]'}">Cyber <span class="ml-1 text-[9px] text-[#5D7F9E]">${cyberPlotted} HUBS</span></button>
            <button type="button" id="gm-toggle-regions" class="gm-tact-btn px-2 py-0.5 border ${geoState.showRegions ? 'border-[#5D7F9E] bg-[#0E161E] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#0D0D10] text-[#8E8E98]'}">Regions <span class="ml-1 text-[9px] text-[#5D7F9E]">${(state.data?.countryProfiles||[]).length} IC PROFILES</span></button>
            <button type="button" id="gm-toggle-intelhqs" class="gm-tact-btn px-2 py-0.5 border ${geoState.showIntelHqs ? 'border-[#C47E2C] bg-[#1A1208] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#0D0D10] text-[#8E8E98]'}">Intel HQs <span class="ml-1 text-[9px] text-[#C47E2C]">${INTEL_HQ_NODES.length} PUBLIC</span></button>
            <button type="button" id="gm-toggle-nexus" class="gm-tact-btn px-2 py-0.5 border ${geoState.showNexus ? 'border-[#9E7A38] bg-[#1A150B] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#0D0D10] text-[#8E8E98]'}">Nexus <span class="ml-1 text-[9px] text-[#9E7A38]">${nexusPlotted} HUBS</span></button>
            <button type="button" id="gm-toggle-labels" class="px-1.5 py-0.5 border ${geoState.showLabels ? 'border-[#5D7F9E] text-[#E8E8EC]' : 'border-[#1E1E24] text-[#5E5E68]'}">Labels</button>
            <button type="button" id="gm-toggle-zones" class="px-1.5 py-0.5 border ${geoState.showZones ? 'border-[#9E7A38] text-[#E8E8EC]' : 'border-[#1E1E24] text-[#5E5E68]'}">Zones</button>
            <button type="button" id="gm-toggle-rings" class="px-1.5 py-0.5 border ${geoState.showRings ? 'border-[#2F7D57] text-[#E8E8EC]' : 'border-[#1E1E24] text-[#5E5E68]'}">Rings</button>
            <button type="button" id="gm-toggle-play" class="px-1.5 py-0.5 border border-[#2A2A32] text-[#E8E8EC]">${geoState.playing ? 'Pause' : 'Play'}</button>
            <button type="button" id="gm-zoom-in" class="px-1.5 py-0.5 border border-[#1E1E24] text-[#8E8E98] hover:text-[#E8E8EC]">+</button>
            <button type="button" id="gm-zoom-out" class="px-1.5 py-0.5 border border-[#1E1E24] text-[#8E8E98] hover:text-[#E8E8EC]">−</button>
            <button type="button" id="gm-zoom-reset" class="px-1.5 py-0.5 border border-[#1E1E24] text-[#8E8E98] hover:text-[#E8E8EC]">Rst</button>
          </div>
        </div>

        <!-- Unified Map Viewport (Global COP SVG | Tactical Zoom Leaflet) -->
        <div class="relative w-full aspect-[2/1] min-h-[420px] bg-[#050507] overflow-hidden select-none">
          ${geoState.showTacticalMap ? `<div id="tactical-map-root" class="w-full h-full flex flex-col"></div>` : `
          <svg id="gm-svg" viewBox="${geoState.vb.join(' ')}" preserveAspectRatio="xMidYMid meet" class="w-full h-full cursor-grab active:cursor-grabbing block">
            ${renderMapSvgContent()}
          </svg>
          <!-- Tactical Layer Telemetry Strip (overlay on desktop, below SVG on mobile) -->
          <div id="gm-telemetry-strip" class="pointer-events-none flex flex-wrap gap-1 md:absolute md:top-1.5 md:left-2 font-mono text-[9px]">
            ${geoState.showConflicts ? `<span class="px-1.5 py-0.5 bg-[#08080A]/90 border border-[#9E3A41] text-[#E8E8EC]">CONFLICTS: ${CONFLICT_POINTS.length} OSINT</span>` : ''}
            ${geoState.showMaritime ? `<span class="px-1.5 py-0.5 bg-[#08080A]/90 border border-[#5D7F9E] text-[#E8E8EC]">MARITIME: ${geoState.aisStatus === 'LIVE AIS' ? `LIVE AIS (${geoState.aisVessels.size})` : geoState.aisStatus}</span>` : ''}
            ${geoState.showAirMil ? `<span class="px-1.5 py-0.5 bg-[#08080A]/90 border border-[#9E7A38] text-[#E8E8EC]">AIR-MIL: ${geoState.airMilStatus === 'LIVE' ? `LIVE (${geoState.airMilList.length})` : geoState.airMilStatus === 'FALLBACK' ? 'FEED UNAVAILABLE — HUBS' : geoState.airMilStatus}</span>` : ''}
            ${geoState.showAirspace ? `<span class="px-1.5 py-0.5 bg-[#08080A]/90 border border-[#54A47D] text-[#E8E8EC]">AIRSPACE: ${esc(getAirspaceLayerSnapshot().sectorLabel)} · ${getAirspaceLayerSnapshot().filtered.length} AC (${getAirspaceLayerSnapshot().dist} NM)</span>` : ''}
            ${geoState.showAirComm ? `<span class="px-1.5 py-0.5 bg-[#08080A]/90 border border-[#8E8E98] text-[#E8E8EC]">AIR-COMM: ${geoState.airCommStatus === 'FALLBACK' ? 'FEED UNAVAILABLE — CORRIDORS' : geoState.airCommStatus}</span>` : ''}
            ${geoState.showNuclear ? `<span class="px-1.5 py-0.5 bg-[#08080A]/90 border border-[#2F7D57] text-[#E8E8EC]">NUCLEAR: ${(state.data?.nuclearSites||[]).length} SITES · ${(state.data?.nuclearAgencies||[]).length} HQs</span>` : ''}
            ${geoState.showCyber ? `<span class="px-1.5 py-0.5 bg-[#08080A]/90 border border-[#5D7F9E] text-[#E8E8EC]">CYBER: 48 HUBS (NO FAKE ARCS)</span>` : ''}
            ${geoState.showRegions ? `<span class="px-1.5 py-0.5 bg-[#08080A]/90 border border-[#5D7F9E] text-[#E8E8EC]">REGIONS: ${(state.data?.countryProfiles||[]).length} IC PROFILES</span>` : ''}
            ${geoState.showIntelHqs ? `<span class="px-1.5 py-0.5 bg-[#08080A]/90 border border-[#C47E2C] text-[#E8E8EC]">INTEL HQs: ${INTEL_HQ_NODES.length} PUBLIC OFFICES (UNCLASSIFIED)</span>` : ''}
            ${geoState.showNexus ? `<span class="px-1.5 py-0.5 bg-[#08080A]/90 border border-[#9E7A38] text-[#E8E8EC]">NEXUS: 26 ROBOTICS · 26 LABS</span>` : ''}
            ${geoState.showFlowAlerts ? `<span class="px-1.5 py-0.5 bg-[#08080A]/90 border border-[#D64550] text-[#E8E8EC]">FLOW ALERTS: ${deriveFlowCompromiseAlerts(state.data).length} COMPROMISED / ELEVATED</span>` : ''}
            ${geoState.showEvents ? `<span class="px-1.5 py-0.5 bg-[#08080A]/90 border border-[#E09F3E] text-[#E8E8EC]">EVENTS (${geoState.eventRecency}): ${parseEventSymbols(state.data).filter(e => isWithinRecency(e.ts, geoState.eventRecency)).length}</span>` : ''}
            ${geoState.showMaritime && !localStorage.getItem(AIS_KEY_STORAGE) ? `<button type="button" id="gm-ais-cfg-jump" class="pointer-events-auto px-1.5 py-0.5 bg-[#141008] border border-[#9E7A38] text-[#9E7A38] hover:text-[#E8E8EC]">SET AIS KEY IN CFG →</button>` : ''}
          </div>
          ${renderSnapshotPopupHtml()}
          <!-- Center crosshair reticle (shown during drag) -->
          <div id="gm-reticle" class="hidden pointer-events-none absolute inset-0 flex items-center justify-center">
            <div class="w-5 h-5 border border-[#5D7F9E]/60"></div>
          </div>
          <!-- Bottom-left ATAK Coordinate HUD -->
          <div class="pointer-events-none absolute bottom-1.5 left-2 px-2 py-0.5 bg-[#08080A]/90 border border-[#1E1E24] font-mono text-[10px] text-[#8E8E98] tabular-nums">
            <span id="gm-coord">${geoState.selected && geoState.selected.lon !== undefined ? fmtCoord(geoState.selected.lon, geoState.selected.lat) : (geoState.selected && geoState.selected.from ? fmtCoord(geoState.selected.from[0], geoState.selected.from[1]) : '00.0000°N 000.0000°E')}</span> &nbsp;|&nbsp; Z:<span id="gm-zoom-val">${zoomScale}</span>x &nbsp;|&nbsp; L:${activeLayerCount}/4
          </div>
          <!-- Bottom-right Tactical Legend -->
          <div class="pointer-events-none hidden sm:flex items-center gap-2.5 absolute bottom-1.5 right-2 px-2 py-0.5 bg-[#08080A]/90 border border-[#1E1E24] font-mono text-[9px] text-[#8E8E98]">
            <span><span class="text-[#9E3A41]">△</span> Flashpoint</span>
            <span><span class="text-[#2F7D57]">□</span> Contract/Hub</span>
            <span><span class="text-[#9E7A38]">◇</span> Chokepoint</span>
            <span><span class="text-[#5D7F9E]">⬡</span> Policy</span>
          </div>
          `}
          ${renderCalendarOverlayHtml()}
        </div>

        <!-- Slim Bottom DTG Timeline Scrubber (Military Summary feel) -->
        <div class="flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-1.5 border-t border-[#1E1E24] bg-[#08080A]">
          <div class="flex items-center gap-1 overflow-x-auto no-scrollbar">
            ${TIMELINE_STOPS.map((st, idx) => `
              <button type="button" data-scrub="${idx}" class="gm-scrub-btn px-1.5 py-0.5 text-[10px] font-mono whitespace-nowrap border ${geoState.scrubIdx === idx ? 'border-[#9E7A38] bg-[#16120B] text-[#E8E8EC]' : 'border-[#1E1E24] bg-[#0D0D10] text-[#8E8E98] hover:text-[#E8E8EC]'}" title="${esc(st.sub)}">${esc(st.label)}</button>
            `).join('')}
          </div>
          <div class="flex items-center gap-1 text-[10px] font-mono">
            <button type="button" id="gm-scrub-step" class="px-1.5 py-0.5 border border-[#1E1E24] text-[#8E8E98] hover:text-[#E8E8EC]">Step</button>
            <button type="button" id="gm-scrub-reset" class="px-1.5 py-0.5 border border-[#1E1E24] text-[#8E8E98] hover:text-[#E8E8EC]">Reset</button>
          </div>
        </div>
        ${geoState.showAirspace || geoState.showTacticalMap ? `<div id="airspace-monitor-root" class="border-t border-[#1E1E24]"></div>` : ''}
      </div>

      <!-- Docked Spot-Report Inspector Panel -->
      <div id="gm-spot-report" class="${geoState.selected ? 'gm-spot-open' : ''}">${buildSpotReportHtml(geoState.selected)}</div>

      <!-- Docked Compact Live Catalyst Stream Bar -->
      <div class="border border-[#1E1E24] bg-[#08080A] px-3 py-1.5 flex items-center gap-3 overflow-x-auto no-scrollbar text-[10px] font-mono">
        <span class="text-[#9E7A38] shrink-0 font-semibold">STREAM:</span>
        <span class="text-[#E8E8EC] shrink-0">24 DEC // S. 6088 Veto Reversed</span>
        <span class="text-[#5E5E68] shrink-0">|</span>
        <span class="text-[#E8E8EC] shrink-0">24 DEC // BD/CATIC J-10CE (Est. ~$2.3B unconfirmed)</span>
        <span class="text-[#5E5E68] shrink-0">|</span>
        <span class="text-[#9E3A41] shrink-0">262359Z // BOD 26-04 Remediation Due</span>
        <span class="text-[#5E5E68] shrink-0">|</span>
        <span class="text-[#9E7A38] shrink-0">010500Z JAN 27 // DoW RE Magnet Ban</span>
        <span class="text-[#5E5E68] shrink-0">|</span>
        <span class="text-[#9E7A38] shrink-0">100001Z JAN 27 // PRC RE Truce Expiry</span>
      </div>
      </div>

      <!-- RIGHT: Height-Locked Live Catalyst DTG Calendar Rail (~33%) -->
      <div class="xl:col-span-4 xl:relative min-w-0">
      <aside class="bg-[#0D0D10] border border-[#1E1E24] flex flex-col max-h-[540px] xl:max-h-none xl:absolute xl:inset-0">
        <div class="flex items-center justify-between px-3 py-2 border-b border-[#1E1E24] bg-[#08080A] shrink-0">
          <div>
            <h2 class="text-[11px] font-semibold uppercase tracking-wider text-[#E8E8EC]">Catalyst DTG Calendar <span class="font-mono text-[9px] text-[#5E5E68] font-normal">(${calItems.length})</span></h2>
            <p class="text-[9px] font-mono text-[#5E5E68]">Click any DTG → Intel Overlay + Map Pan</p>
          </div>
          <button type="button" id="gm-open-full-cal" class="text-[10px] font-mono uppercase text-[#5D7F9E] hover:text-[#E8E8EC] underline whitespace-nowrap">Full Calendar →</button>
        </div>
        <div id="gm-cal-scroll" class="flex-1 min-h-0 overflow-y-auto thin-scroll divide-y divide-[#1E1E24]">
          ${calItems.map(it => {
            const cd = formatCountdown(it.ts);
            const dotCol = /critical/i.test(it.sev) ? 'bg-[#9E3A41]' : (/high/i.test(it.sev) ? 'bg-[#9E7A38]' : 'bg-[#5D7F9E]');
            const isCalSel = geoState.selectedCalendarItem?.calKey === it.calKey;
            return `
              <button type="button" class="w-full text-left px-3 py-2 transition-none gm-cal-item ${isCalSel ? 'bg-[#121923] border-l-2 border-l-[#00d4ff]' : 'hover:bg-[#121216]'}" data-cal-key="${esc(it.calKey)}" data-nid="${esc(it.nodeId)}" data-dtg="${esc(it.dtg)}">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-1.5 min-w-0">
                    <span class="w-1.5 h-1.5 shrink-0 ${dotCol}"></span>
                    <span class="font-mono text-[10px] ${isCalSel ? 'text-[#00d4ff] font-semibold' : 'text-[#E8E8EC]'} tabular-nums truncate">${esc(it.dtg)}</span>
                  </div>
                  <span class="font-mono text-[10px] tabular-nums dtg-countdown shrink-0 ${cd.tone}" data-dtg="${esc(it.dtg)}">${esc(cd.label)}</span>
                </div>
                <div class="text-[11px] text-[#E8E8EC] mt-0.5 leading-snug">${esc(it.title)}</div>
                <div class="flex items-center justify-between mt-0.5 font-mono text-[9px] text-[#5E5E68]">
                  <span>${esc(it.domain)}</span>
                  <span>NODE: ${esc(it.nodeId)}</span>
                </div>
              </button>
            `;
          }).join('')}
        </div>
      </aside>
      </div>
    </div>
    ${buildAlertRailHtml()}
  `;

  const calScrollEl = document.getElementById('gm-cal-scroll');
  if (calScrollEl && geoState.calScrollTop > 0) {
    calScrollEl.scrollTop = geoState.calScrollTop;
  }

  bindGeoMapEvents(host, calItems);
  bindAlertEvents(host);
}

function focusNode(nodeId) {
  const n = MAP_NODES.find(x => x.id === nodeId);
  if (!n) return;
  geoState.selected = n;
  const preset = THEATERS.find(t => t.id === n.theater);
  if (preset) {
    geoState.theater = preset.id;
    geoState.vb = [...preset.vb];
  }
  const sIdx = TIMELINE_STOPS.findIndex(st => st.key === n.stopKey);
  if (sIdx > 0) geoState.scrubIdx = sIdx;
  renderGeoMapCommand();
}

let calEscBound = false;
function bindGeoMapEvents(host, calItems = []) {
  if (!calEscBound) {
    calEscBound = true;
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape' && geoState.selectedCalendarItem) {
        const sc = document.getElementById('gm-cal-scroll');
        if (sc) geoState.calScrollTop = sc.scrollTop;
        geoState.selectedCalendarItem = null;
        renderGeoMapCommand();
      }
    });
  }
  host.querySelectorAll('.gm-theater-btn').forEach(btn => btn.addEventListener('click', () => {
    trackEvent('theater', btn.dataset.theater);
    const t = THEATERS.find(x => x.id === btn.dataset.theater);
    if (!t) return;
    geoState.theater = t.id;
    geoState.vb = [...t.vb];
    if (geoState.showTacticalMap) {
      const [vx, vy, vw, vh] = t.vb;
      const [lon, lat] = unproj(vx + vw / 2, vy + vh / 2);
      const z = vw >= 800 ? 3 : vw >= 260 ? 5 : vw >= 170 ? 6 : 7;
      host.querySelectorAll('.gm-theater-btn').forEach(b => {
        const active = b.dataset.theater === t.id;
        b.className = `gm-theater-btn px-1.5 py-0.5 text-[10px] font-mono border ${active ? 'border-[#5D7F9E] bg-[#121A22] text-[#E8E8EC]' : 'border-[#1E1E24] bg-[#0D0D10] text-[#8E8E98] hover:text-[#E8E8EC]'}`;
      });
      if (panTacticalMapToTheater(lat, lon, z, t.label)) return;
    }
    renderGeoMapCommand();
    if (geoState.showAirspace && getFollowMapView()) {
      scheduleSvgViewportAirSync(t.label, true);
    }
  }));
  host.querySelectorAll('.gm-layer-btn').forEach(btn => btn.addEventListener('click', () => {
    trackEvent('layer', `${btn.dataset.layer}:on`);
    geoState.layer = btn.dataset.layer;
    renderGeoMapCommand();
  }));
  document.getElementById('gm-toggle-conflicts')?.addEventListener('click', () => { geoState.showConflicts = !geoState.showConflicts; trackEvent('layer', `conflicts:${geoState.showConflicts ? 'on' : 'off'}`); renderGeoMapCommand(); });
  document.getElementById('gm-toggle-maritime')?.addEventListener('click', () => {
    geoState.showMaritime = !geoState.showMaritime;
    trackEvent('layer', `maritime:${geoState.showMaritime ? 'on' : 'off'}`);
    if (geoState.showMaritime) connectAisStreamIfConfigured();
    else disconnectAisStream();
    renderGeoMapCommand();
  });
  document.getElementById('gm-toggle-aircomm')?.addEventListener('click', () => {
    geoState.showAirComm = !geoState.showAirComm;
    trackEvent('layer', `air_comm:${geoState.showAirComm ? 'on' : 'off'}`);
    if (geoState.showAirComm) enableAirCommLayer();
    renderGeoMapCommand();
  });
  document.getElementById('gm-toggle-regions')?.addEventListener('click', () => {
    geoState.showRegions = !geoState.showRegions;
    trackEvent('layer', `regions:${geoState.showRegions ? 'on' : 'off'}`);
    renderGeoMapCommand();
  });
  document.getElementById('gm-toggle-flowalerts')?.addEventListener('click', () => {
    geoState.showFlowAlerts = !geoState.showFlowAlerts;
    trackEvent('layer', `flow_alerts:${geoState.showFlowAlerts ? 'on' : 'off'}`);
    renderGeoMapCommand();
  });
  document.getElementById('gm-toggle-events')?.addEventListener('click', () => {
    geoState.showEvents = !geoState.showEvents;
    trackEvent('layer', `events:${geoState.showEvents ? 'on' : 'off'}`);
    renderGeoMapCommand();
  });
  host.querySelectorAll('.gm-rec-btn').forEach(btn => btn.addEventListener('click', () => {
    geoState.eventRecency = btn.dataset.rec || 'ALL';
    trackEvent('map_recency', geoState.eventRecency);
    renderGeoMapCommand();
  }));
  document.getElementById('gm-popup-close')?.addEventListener('click', () => {
    geoState.popupItem = null;
    renderGeoMapCommand();
  });
  document.getElementById('gm-popup-jump')?.addEventListener('click', (ev) => {
    const tab = ev.currentTarget.dataset.tab || 'monitor';
    const sub = ev.currentTarget.dataset.sub || '';
    if (typeof window.__gtraxSwitchTab === 'function') window.__gtraxSwitchTab(tab, sub || undefined);
    else window.location.hash = sub ? `#${tab}/${sub}` : `#${tab}`;
  });
  document.getElementById('gm-toggle-intelhqs')?.addEventListener('click', () => {
    geoState.showIntelHqs = !geoState.showIntelHqs;
    trackEvent('layer', `intel_hqs:${geoState.showIntelHqs ? 'on' : 'off'}`);
    renderGeoMapCommand();
  });
  document.getElementById('gm-toggle-nexus')?.addEventListener('click', () => {
    geoState.showNexus = !geoState.showNexus;
    trackEvent('layer', `nexus:${geoState.showNexus ? 'on' : 'off'}`);
    renderGeoMapCommand();
  });
  document.getElementById('gm-toggle-cyber')?.addEventListener('click', () => {
    geoState.showCyber = !geoState.showCyber;
    trackEvent('layer', `cyber:${geoState.showCyber ? 'on' : 'off'}`);
    renderGeoMapCommand();
  });
  document.getElementById('gm-toggle-nuclear')?.addEventListener('click', () => {
    geoState.showNuclear = !geoState.showNuclear;
    trackEvent('layer', `nuclear:${geoState.showNuclear ? 'on' : 'off'}`);
    renderGeoMapCommand();
  });
  document.getElementById('gm-ais-cfg-jump')?.addEventListener('click', () => {
    document.getElementById('btn-sync-settings')?.click();
  });
  document.getElementById('gm-toggle-airmil')?.addEventListener('click', () => {
    geoState.showAirMil = !geoState.showAirMil;
    trackEvent('layer', `air_mil:${geoState.showAirMil ? 'on' : 'off'}`);
    if (geoState.showAirMil) fetchLiveAirMil();
    renderGeoMapCommand();
  });
  document.getElementById('gm-mode-cop')?.addEventListener('click', () => {
    if (!geoState.showTacticalMap) return;
    geoState.showTacticalMap = false;
    destroyTacticalMap();
    if (!geoState.showAirspace) deactivateAirspaceLayer();
    trackEvent('layer', 'map_mode:global_cop');
    renderGeoMapCommand();
  });
  window.__gtraxEnterTacticalZoom = () => {
    if (!geoState.showTacticalMap) {
      geoState.showTacticalMap = true;
      geoState.showAirspace = true;
      renderGeoMapCommand();
    }
  };
  document.getElementById('gm-mode-tactical')?.addEventListener('click', () => {
    if (geoState.showTacticalMap) return;
    geoState.showTacticalMap = true;
    geoState.showAirspace = true;
    activateAirspaceLayer({ panToSector: false });
    trackEvent('layer', 'map_mode:tactical_zoom');
    renderGeoMapCommand();
  });
  if (geoState.showTacticalMap) {
    renderTacticalMap('tactical-map-root');
  } else {
    destroyTacticalMap();
  }
  document.getElementById('gm-toggle-airspace')?.addEventListener('click', () => {
    geoState.showAirspace = !geoState.showAirspace;
    trackEvent('layer', `airspace_ip:${geoState.showAirspace ? 'on' : 'off'}`);
    if (geoState.showAirspace) {
      activateAirspaceLayer();
    } else if (!geoState.showTacticalMap) {
      deactivateAirspaceLayer();
    }
    renderGeoMapCommand();
  });
  if (geoState.showAirspace || geoState.showTacticalMap) {
    renderAirspaceMonitor({
      embedded: true,
      onCenterMap: (lon, lat, dist) => {
        if (geoState.showTacticalMap) {
          const z = dist <= 20 ? 11 : dist <= 45 ? 10 : dist <= 110 ? 8 : 6;
          panTacticalMapToTheater(lat, lon, z);
        } else {
          panGeoMapToCoords(lon, lat, dist);
          renderGeoMapCommand();
        }
      },
      onSelectAircraft: (hex) => {
        if (geoState.showTacticalMap && focusAircraftOnTacticalMap(hex)) return;
        selectAirspaceAircraftOnMap(hex);
      },
    });
  }
  host.querySelectorAll('.gm-tact-item').forEach(el => el.addEventListener('click', e => {
    e.stopPropagation();
    const kind = el.dataset.tkind;
    const tid = el.dataset.tid;
    const live = getTheaterLiveLinks();
    if (kind === 'flow_alert') {
      const fa = deriveFlowCompromiseAlerts(state.data).find(x => x.id === tid);
      if (fa) {
        geoState.popupItem = fa;
        trackEvent('map_select', `flow_alert:${fa.id}`);
        renderGeoMapCommand();
      }
      return;
    }
    if (kind === 'event_sym') {
      const evObj = parseEventSymbols(state.data).find(x => x.id === tid);
      if (evObj) {
        geoState.popupItem = evObj;
        trackEvent('map_select', `event:${evObj.id}`);
        renderGeoMapCommand();
      }
      return;
    }
    if (kind === 'intelhq') {
      const hq = INTEL_HQ_NODES.find(x => x.id === tid);
      if (hq) {
        geoState.selected = {
          id: hq.id,
          name: hq.name,
          theater: `${hq.country} (${hq.cpId})`,
          kind: `PUBLIC HQ // ${hq.type.toUpperCase()}`,
          city: hq.city,
          lat: hq.lat,
          lon: hq.lon,
          summary: `${hq.name} — ${hq.type} main office in ${hq.city}, ${hq.country} (${hq.cpId}). Strictly unclassified public office reference.`,
          source: hq.source,
          tickers: [],
        };
        trackEvent('map_select', `intelhq:${hq.id}`);
        renderGeoMapCommand();
      }
      return;
    }
    if (kind === 'region') {
      const cp = (state.data?.countryProfiles || []).find(x => x.id === tid);
      if (cp) {
        geoState.selected = {
          id: cp.id,
          name: `${cp.id} — ${cp.country}`,
          lon: cp.lon,
          lat: cp.lat,
          dtg: `POSTURE // ${cp.theater || 'GLOBAL'}`,
          layer: 'regions / ic profile',
          confidence: `Confidence: ${cp.confidence || 'OSINT'}`,
          flow: `Primary IC Agencies: ${cp.intelAgencies || 'Unverified'} | Leadership: ${cp.intelLeadership || 'Unverified'}`,
          impact: `HQ / Commands: ${cp.intelHq || 'Unverified'} • Oversight: ${cp.intelOversight || 'Unverified'} • Flashpoints: ${cp.flashpoints || '—'}`,
          links: `DIB / Primes: ${cp.dib || '—'} • ${cp.capabilities || '—'}`,
          countryJumpId: cp.id,
          countryJumpName: cp.country
        };
        renderGeoMapCommand();
      }
    } else if (kind === 'conflict') {
      const cf = CONFLICT_POINTS.find(x => x.id === tid);
      if (cf) {
        geoState.selected = {
          id: cf.id, name: cf.name, lon: cf.lon, lat: cf.lat,
          dtg: cf.dtg, layer: 'conflict', confidence: cf.status,
          flow: cf.flow, impact: cf.impact, links: cf.links, verify: cf.verify
        };
        renderGeoMapCommand();
      }
    } else if (kind === 'maritime') {
      const m = MARITIME_CORRIDORS.find(x => x.id === tid);
      if (m) {
        geoState.selected = {
          id: m.id, name: m.name, from: m.from, to: m.to,
          dtg: 'CORRIDOR // SNAPSHOT', layer: 'maritime', confidence: 'STATIC LANE',
          flow: m.note, impact: 'Optional live AIS available via Cfg → AISStream API Key (localStorage only).', links: 'MARITIME'
        };
        renderGeoMapCommand();
      }
    } else if (kind === 'ais') {
      const v = geoState.aisVessels.get(tid);
      if (v) {
        geoState.selected = {
          id: `AIS-${v.mmsi}`, name: v.name, lon: v.lon, lat: v.lat,
          dtg: v.ts, layer: 'maritime / live ais', confidence: 'LIVE AIS',
          flow: `MMSI ${v.mmsi} • COG ${v.cog}° • SOG ${v.sog} kt • NAV ${v.navStatus}`,
          impact: 'Live vessel position streamed via user-supplied aisstream.io key.', links: 'LIVE AIS'
        };
        renderGeoMapCommand();
      }
    } else if (kind === 'airhub') {
      const h = AIR_MIL_HUBS.find(x => x.id === tid);
      if (h) {
        geoState.selected = {
          id: h.id, name: h.name, lon: h.lon, lat: h.lat,
          dtg: 'HUB // FALLBACK', layer: 'air: mil', confidence: 'STATIC HUB',
          flow: h.note, impact: 'Live ADS-B feed unavailable or paused; use verified outbound trackers.',
          links: 'AIR-MIL', verify: [['ADSBexchange', live.adsbx], ['adsb.lol', live.adsblol]]
        };
        renderGeoMapCommand();
      }
    } else if (kind === 'airmil') {
      const a = geoState.airMilList.find(x => x.hex === tid);
      if (a) {
        geoState.selected = {
          id: `MIL-${a.hex}`, name: `${a.callsign} (${a.type})`, lon: a.lon, lat: a.lat,
          dtg: 'LIVE ADS-B', layer: 'air: mil', confidence: 'LIVE (adsb.lol)',
          flow: `HEX ${a.hex} • ALT ${a.alt} ft • GS ${a.gs} kt • HDG ${Math.round(a.hdg)}°`,
          impact: 'Public military squawk position from api.adsb.lol/v2/mil.',
          links: 'AIR-MIL', verify: [['ADSBexchange', live.adsbx], ['adsb.lol', live.adsblol]]
        };
        renderGeoMapCommand();
      }
    } else if (kind === 'airspace_ac') {
      selectAirspaceAircraftOnMap(tid);
    } else if (kind && kind.startsWith('nexus_')) {
      const sub = kind.split('_')[1];
      const list = sub === 'robotics' ? (state.data?.robotics || []) : (state.data?.researchPartners || []);
      const item = list.find(x => x.id === tid);
      if (item) {
        geoState.selected = {
          id: item.id, name: `${item.name} (${sub.toUpperCase()})`, lon: item.lon, lat: item.lat,
          dtg: item.verifiedDate || '2026-12-25', layer: `nexus / ${sub}`,
          confidence: item.reliability || 'OSINT',
          flow: item.contract || item.funding || item.programs || '—',
          impact: item.domain || item.domains || '—',
          links: item.hq || item.region || '—', source: item.url
        };
        renderGeoMapCommand();
      }
    } else if (kind && kind.startsWith('cyber_')) {
      const hat = kind.split('_')[1];
      const list = hat === 'blue' ? (state.data?.cyberBlue || []) : hat === 'red' ? (state.data?.cyberRed || []) : (state.data?.cyberWhite || []);
      const item = list.find(x => x.id === tid);
      if (item) {
        geoState.selected = {
          id: item.id, name: `${item.name} (${hat.toUpperCase()} HAT)`, lon: item.lon, lat: item.lat,
          dtg: item.verifiedDate || '2026-12-25', layer: `cyber / ${hat} hat`,
          confidence: item.reliability || 'OSINT',
          flow: item.revenue || item.oversight || item.program || item.ticker || '—',
          impact: item.capabilities || item.mandate || item.scope || '—',
          links: item.hq || item.region || '—', source: item.url
        };
        renderGeoMapCommand();
      }
    } else if (kind === 'nucsite') {
      const s = (state.data?.nuclearSites || []).find(x => x.id === tid);
      if (s) {
        geoState.selected = {
          id: s.id, name: s.name, lon: s.lon, lat: s.lat,
          dtg: s.verifiedDate || '2026-12-25', layer: `nuclear / ${s.category}`,
          confidence: `${s.status} (${s.reliability})`,
          flow: s.operator, impact: s.significance, links: s.region, source: s.url
        };
        renderGeoMapCommand();
      }
    } else if (kind === 'nucagency') {
      const a = (state.data?.nuclearAgencies || []).find(x => x.id === tid);
      if (a) {
        geoState.selected = {
          id: a.id, name: `${a.acronym} — ${a.name}`, lon: a.lon, lat: a.lat,
          dtg: a.verifiedDate || '2026-12-25', layer: `nuclear / ${a.type}`,
          confidence: `HQ (${a.reliability})`,
          flow: `Leadership: ${a.leadership}`, impact: a.mandate, links: a.hq, source: a.url
        };
        renderGeoMapCommand();
      }
    } else if (kind === 'aircomm') {
      const c = AIR_COMM_CORRIDORS.find(x => x.id === tid);
      if (c) {
        geoState.selected = {
          id: c.id, name: c.name, from: c.from, to: c.to,
          dtg: 'CORRIDOR // FALLBACK', layer: 'air: comm', confidence: 'STATIC TRUNK',
          flow: 'Major commercial trans-oceanic aviation corridor (no fake live tracks).',
          impact: 'Open Flightradar24 or ADSBexchange for live commercial tracks centered on this theater.',
          links: 'AIR-COMM', verify: [['Flightradar24', live.fr24], ['ADSBexchange', live.adsbx]]
        };
        renderGeoMapCommand();
      }
    }
  }));
  document.getElementById('gm-toggle-labels')?.addEventListener('click', () => { geoState.showLabels = !geoState.showLabels; renderGeoMapCommand(); });
  document.getElementById('gm-toggle-zones')?.addEventListener('click', () => { geoState.showZones = !geoState.showZones; renderGeoMapCommand(); });
  document.getElementById('gm-toggle-rings')?.addEventListener('click', () => { geoState.showRings = !geoState.showRings; renderGeoMapCommand(); });
  document.getElementById('gm-toggle-play')?.addEventListener('click', () => { geoState.playing = !geoState.playing; renderGeoMapCommand(); });

  const zoom = factor => {
    const [x, y, w, h] = geoState.vb;
    const nw = Math.max(20, Math.min(1000, w * factor)); // clamp 1x-50x consistently
    const nh = nw / 2;
    const nx = Math.max(0, Math.min(1000 - nw, x + (w - nw) / 2));
    const ny = Math.max(0, Math.min(500 - nh, y + (h - nh) / 2));
    geoState.vb = [nx, ny, nw, nh];
    renderGeoMapCommand();
  };
  document.getElementById('gm-zoom-in')?.addEventListener('click', () => zoom(0.7));
  document.getElementById('gm-zoom-out')?.addEventListener('click', () => zoom(1.4));
  document.getElementById('gm-zoom-reset')?.addEventListener('click', () => { geoState.theater = 'global'; geoState.vb = [0, 0, 1000, 500]; renderGeoMapCommand(); });

  host.querySelectorAll('.gm-scrub-btn').forEach(btn => btn.addEventListener('click', () => {
    geoState.scrubIdx = Number(btn.dataset.scrub) || 0;
    renderGeoMapCommand();
  }));
  document.getElementById('gm-scrub-step')?.addEventListener('click', () => {
    geoState.scrubIdx = (geoState.scrubIdx + 1) % TIMELINE_STOPS.length;
    renderGeoMapCommand();
  });
  document.getElementById('gm-scrub-reset')?.addEventListener('click', () => {
    geoState.scrubIdx = 0;
    renderGeoMapCommand();
  });
  document.querySelectorAll('#gm-spot-report [data-eq-chip]').forEach(btn => {
    btn.addEventListener('click', () => openEquityDeepDive(btn.dataset.eqChip));
  });
  document.getElementById('gm-spot-country-jump')?.addEventListener('click', (e) => {
    const id = e.currentTarget.dataset.cpId;
    if (id && state) {
      state.v2CpSearch = id;
      state.v2CpRegionPill = 'all';
    }
    if (window.__gtraxSwitchTab) window.__gtraxSwitchTab('countries');
  });
  document.getElementById('gm-spot-close')?.addEventListener('click', () => {
    geoState.selected = null;
    renderGeoMapCommand();
  });
  document.getElementById('gm-open-full-cal')?.addEventListener('click', () => {
    if (window.__gtraxSwitchTab) window.__gtraxSwitchTab('catalysts');
  });

  // Node & Arc click handlers
  host.querySelectorAll('.gm-node').forEach(el => el.addEventListener('click', e => {
    e.stopPropagation();
    const n = MAP_NODES.find(x => x.id === el.dataset.nid);
    if (n) { geoState.selected = n; renderGeoMapCommand(); }
  }));
  host.querySelectorAll('.gm-arc').forEach(el => el.addEventListener('click', e => {
    e.stopPropagation();
    const a = MAP_ARCS.find(x => x.id === el.dataset.aid);
    if (a) { geoState.selected = a; renderGeoMapCommand(); }
  }));

  // Bidirectional Calendar → Translucent Intel Overlay + Map Pan
  host.querySelectorAll('.gm-cal-item').forEach(el => el.addEventListener('click', () => {
    trackEvent('calendar', el.dataset.nid || 'item');
    const sc = document.getElementById('gm-cal-scroll');
    if (sc) geoState.calScrollTop = sc.scrollTop;
    const calItem = calItems.find(x => x.calKey === el.dataset.calKey) || calItems.find(x => x.dtg === el.dataset.dtg);
    if (!calItem) {
      focusNode(el.dataset.nid);
      return;
    }
    geoState.selectedCalendarItem = calItem;
    const node = MAP_NODES.find(x => x.id === calItem.nodeId);
    if (node) {
      const preset = THEATERS.find(t => t.id === node.theater);
      if (preset) {
        geoState.theater = preset.id;
        geoState.vb = [...preset.vb];
      }
    }
    geoState.selected = {
      id: calItem.dtg || 'CATALYST',
      name: calItem.title,
      lon: node?.lon ?? -77.04,
      lat: node?.lat ?? 38.90,
      dtg: calItem.dtg,
      layer: `CATALYST / ${calItem.domain || 'Cross-Domain'}`,
      confidence: `${calItem.status || 'Confirmed'} (${calItem.sev || 'High'})`,
      flow: calItem.affected || node?.flow || 'Cross-domain defense & market watch',
      impact: calItem.volatility || node?.impact || 'Scheduled catalyst risk window',
      links: calItem.affected || node?.links || calItem.nodeId,
      pillars: node?.pillars,
      source: calItem.sourceUrl || node?.source || '',
    };
    renderGeoMapCommand();
  }));

  // Translucent Catalyst Overlay interactions
  const closeCalOverlay = () => {
    const sc = document.getElementById('gm-cal-scroll');
    if (sc) geoState.calScrollTop = sc.scrollTop;
    geoState.selectedCalendarItem = null;
    renderGeoMapCommand();
  };
  document.getElementById('gm-cal-overlay-close')?.addEventListener('click', closeCalOverlay);
  document.getElementById('gm-cal-overlay-backdrop')?.addEventListener('click', e => {
    if (e.target && e.target.id === 'gm-cal-overlay-backdrop') closeCalOverlay();
  });
  document.getElementById('gm-cal-overlay-copy')?.addEventListener('click', async e => {
    const btn = e.currentTarget;
    const it = geoState.selectedCalendarItem;
    if (!it) return;
    const brief = [
      `GTRAX CATALYST BRIEF // ${it.dtg || 'N/A'}${it.localPT ? ` (${it.localPT})` : ''}`,
      `Status: ${it.status || 'Confirmed'} | Severity: ${it.sev || 'High'} | Domain: ${it.domain || 'Cross-Domain'}`,
      `Event: ${it.title}`,
      it.affected ? `Affected: ${it.affected}` : '',
      it.volatility ? `Volatility: ${it.volatility}` : '',
      it.sourceText || it.sourceUrl ? `Source: ${[it.sourceText, it.sourceUrl].filter(Boolean).join(' — ')}` : '',
    ].filter(Boolean).join('\n');
    try {
      await navigator.clipboard.writeText(brief);
      btn.textContent = 'COPIED ✓';
      setTimeout(() => { if (btn) btn.textContent = 'COPY BRIEF'; }, 1600);
    } catch {
      btn.textContent = 'SELECT TEXT TO COPY';
      setTimeout(() => { if (btn) btn.textContent = 'COPY BRIEF'; }, 1600);
    }
  });
  document.getElementById('gm-cal-overlay-pan')?.addEventListener('click', () => {
    const it = geoState.selectedCalendarItem;
    const sc = document.getElementById('gm-cal-scroll');
    if (sc) geoState.calScrollTop = sc.scrollTop;
    geoState.selectedCalendarItem = null;
    if (it?.nodeId) focusNode(it.nodeId);
    else renderGeoMapCommand();
  });
  document.getElementById('gm-cal-overlay-full')?.addEventListener('click', () => {
    geoState.selectedCalendarItem = null;
    if (window.__gtraxSwitchTab) window.__gtraxSwitchTab('catalysts');
  });
  host.querySelectorAll('#gm-cal-overlay [data-eq-chip]').forEach(btn => {
    btn.addEventListener('click', () => openEquityDeepDive(btn.dataset.eqChip));
  });
  host.querySelectorAll('.gm-cal-rel-jump').forEach(btn => {
    btn.addEventListener('click', () => {
      geoState.selectedCalendarItem = null;
      if (window.__gtraxSwitchTab && btn.dataset.tab) window.__gtraxSwitchTab(btn.dataset.tab);
    });
  });

  // Mouse pan/zoom & live Lat/Lon coordinate HUD
  const svg = document.getElementById('gm-svg');
  const coordEl = document.getElementById('gm-coord');
  const reticle = document.getElementById('gm-reticle');
  if (svg) {
    svg.addEventListener('mousemove', e => {
      const rect = svg.getBoundingClientRect();
      const [vx, vy, vw, vh] = geoState.vb;
      const sx = vx + ((e.clientX - rect.left) / rect.width) * vw;
      const sy = vy + ((e.clientY - rect.top) / rect.height) * vh;
      const [lon, lat] = unproj(sx, sy);
      if (coordEl) coordEl.textContent = fmtCoord(lon, lat);
      if (geoState.dragging && geoState.dragStart) {
        const dx = ((e.clientX - geoState.dragStart.cx) / rect.width) * vw;
        const dy = ((e.clientY - geoState.dragStart.cy) / rect.height) * vh;
        const nx = Math.max(0, Math.min(1000 - vw, geoState.dragStart.vx - dx));
        const ny = Math.max(0, Math.min(500 - vh, geoState.dragStart.vy - dy));
        geoState.vb = [nx, ny, vw, vh];
        svg.setAttribute('viewBox', geoState.vb.join(' '));
      }
    });
    svg.addEventListener('mousedown', e => {
      geoState.dragging = true;
      geoState.dragStart = { cx: e.clientX, cy: e.clientY, vx: geoState.vb[0], vy: geoState.vb[1] };
      reticle?.classList.remove('hidden');
    });
    const endDrag = () => {
      if (geoState.dragging) {
        geoState.dragging = false;
        geoState.dragStart = null;
        reticle?.classList.add('hidden');
        if (geoState.showAirspace && getFollowMapView()) {
          scheduleSvgViewportAirSync('Observed Map Area', false);
        }
      }
    };
    if (!window.__gtraxMouseUpBound) {
      window.__gtraxMouseUpBound = true;
      window.addEventListener('mouseup', () => {
        if (geoState.dragging) {
          geoState.dragging = false;
          geoState.dragStart = null;
          document.getElementById('gm-reticle')?.classList.add('hidden');
          if (geoState.showAirspace && getFollowMapView()) {
            scheduleSvgViewportAirSync('Observed Map Area', false);
          }
        }
      });
    }
    svg.addEventListener('mouseleave', endDrag);
    svg.addEventListener('wheel', e => {
      e.preventDefault();
      zoom(e.deltaY < 0 ? 0.85 : 1.18);
      if (geoState.showAirspace && getFollowMapView()) {
        scheduleSvgViewportAirSync('Observed Map Area', false);
      }
    }, { passive: false });

    // Touch controls: 1-finger drag-pan & 2-finger pinch-to-zoom (clamped 1x–8x)
    let touchState = null;
    const isCoarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const updateCoarseCoord = () => {
      if (!isCoarse || !coordEl) return;
      if (geoState.selected && geoState.selected.lon !== undefined) {
        coordEl.textContent = fmtCoord(geoState.selected.lon, geoState.selected.lat);
      } else if (geoState.selected && geoState.selected.from) {
        coordEl.textContent = fmtCoord(geoState.selected.from[0], geoState.selected.from[1]);
      }
    };
    updateCoarseCoord();

    const zoomValEl = document.getElementById('gm-zoom-val');
    const updateZoomHud = () => {
      if (zoomValEl) zoomValEl.textContent = (1000 / geoState.vb[2]).toFixed(1);
    };

    svg.addEventListener('touchstart', e => {
      if (e.touches.length === 1) {
        touchState = {
          mode: 'pan',
          moved: false,
          cx: e.touches[0].clientX,
          cy: e.touches[0].clientY,
          vb: [...geoState.vb]
        };
      } else if (e.touches.length === 2) {
        const dx = e.touches[1].clientX - e.touches[0].clientX;
        const dy = e.touches[1].clientY - e.touches[0].clientY;
        const dist = Math.hypot(dx, dy) || 1;
        touchState = {
          mode: 'pinch',
          moved: true,
          dist,
          midX: (e.touches[0].clientX + e.touches[1].clientX) / 2,
          midY: (e.touches[0].clientY + e.touches[1].clientY) / 2,
          vb: [...geoState.vb]
        };
      }
    }, { passive: true });

    svg.addEventListener('touchmove', e => {
      if (!touchState) return;
      const rect = svg.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      if (touchState.mode === 'pan' && e.touches.length === 1) {
        const rawDx = e.touches[0].clientX - touchState.cx;
        const rawDy = e.touches[0].clientY - touchState.cy;
        if (!touchState.moved && Math.hypot(rawDx, rawDy) < 6) return;
        touchState.moved = true;
        e.preventDefault();
        reticle?.classList.remove('hidden');
        const [vx, vy, vw, vh] = touchState.vb;
        const dx = (rawDx / rect.width) * vw;
        const dy = (rawDy / rect.height) * vh;
        const nx = Math.max(0, Math.min(1000 - vw, vx - dx));
        const ny = Math.max(0, Math.min(500 - vh, vy - dy));
        geoState.vb = [nx, ny, vw, vh];
        svg.setAttribute('viewBox', geoState.vb.join(' '));
      } else if (touchState.mode === 'pinch' && e.touches.length === 2) {
        e.preventDefault();
        const dx = e.touches[1].clientX - e.touches[0].clientX;
        const dy = e.touches[1].clientY - e.touches[0].clientY;
        const newDist = Math.hypot(dx, dy) || 1;
        const scale = touchState.dist / newDist;
        const [vx, vy, vw, vh] = touchState.vb;
        const nvw = Math.max(20, Math.min(1000, vw * scale)); // 1x..50x clamp
        const nvh = nvw * 0.5;
        const fx = (touchState.midX - rect.left) / rect.width;
        const fy = (touchState.midY - rect.top) / rect.height;
        const nx = Math.max(0, Math.min(1000 - nvw, vx + (vw - nvw) * fx));
        const ny = Math.max(0, Math.min(500 - nvh, vy + (vh - nvh) * fy));
        geoState.vb = [nx, ny, nvw, nvh];
        svg.setAttribute('viewBox', geoState.vb.join(' '));
        updateZoomHud();
      }
    }, { passive: false });

    const endTouch = () => {
      touchState = null;
      reticle?.classList.add('hidden');
      updateZoomHud();
      updateCoarseCoord();
    };
    svg.addEventListener('touchend', endTouch, { passive: true });
    svg.addEventListener('touchcancel', endTouch, { passive: true });
  }
}

export function getGeoMapCounts() {
  return {
    nodesTotal: MAP_NODES.length,
    events: MAP_NODES.filter(n => n.layer === 'events').length,
    moneyNodes: MAP_NODES.filter(n => n.layer === 'money').length,
    supplyNodes: MAP_NODES.filter(n => n.layer === 'supply').length,
    chokepoints: MAP_NODES.filter(n => n.layer === 'chokepoints').length,
    moneyArcs: MAP_ARCS.filter(a => a.layer === 'money').length,
    supplyArcs: MAP_ARCS.filter(a => a.layer === 'supply').length,
    tensionZones: TENSION_ZONES.length,
    timelineStops: TIMELINE_STOPS.length,
  };
}

window.__gtraxFocusNuclearOnMap = function(kind, id) {
  geoState.showNuclear = true;
  const list = kind === 'agency' ? (state.data?.nuclearAgencies || []) : (state.data?.nuclearSites || []);
  const item = list.find(x => x.id === id);
  if (item && typeof item.lat === 'number' && typeof item.lon === 'number') {
    const [cx, cy] = proj(item.lon, item.lat);
    const vw = 300, vh = 150;
    geoState.vb = [Math.max(0, Math.min(1000 - vw, cx - vw / 2)), Math.max(0, Math.min(500 - vh, cy - vh / 2)), vw, vh];
    geoState.selected = kind === 'agency'
      ? { id: item.id, name: `${item.acronym} — ${item.name}`, lon: item.lon, lat: item.lat, dtg: item.verifiedDate || '2026-12-25', layer: `nuclear / ${item.type}`, confidence: `HQ (${item.reliability})`, flow: `Leadership: ${item.leadership}`, impact: item.mandate, links: item.hq, source: item.url }
      : { id: item.id, name: item.name, lon: item.lon, lat: item.lat, dtg: item.verifiedDate || '2026-12-25', layer: `nuclear / ${item.category}`, confidence: `${item.status} (${item.reliability})`, flow: item.operator, impact: item.significance, links: item.region, source: item.url };
  }
  if (window.__gtraxSwitchTab) window.__gtraxSwitchTab('overview');
  renderGeoMapCommand();
};

window.__gtraxFocusCyberOnMap = function(hat, id) {
  geoState.showCyber = true;
  const list = hat === 'blue' ? (state.data?.cyberBlue || []) : hat === 'red' ? (state.data?.cyberRed || []) : (state.data?.cyberWhite || []);
  const item = list.find(x => x.id === id);
  if (item && typeof item.lat === 'number' && typeof item.lon === 'number') {
    const [cx, cy] = proj(item.lon, item.lat);
    const vw = 300, vh = 150;
    geoState.vb = [Math.max(0, Math.min(1000 - vw, cx - vw / 2)), Math.max(0, Math.min(500 - vh, cy - vh / 2)), vw, vh];
    geoState.selected = {
      id: item.id, name: `${item.name} (${hat.toUpperCase()} HAT)`, lon: item.lon, lat: item.lat,
      dtg: item.verifiedDate || '2026-12-25', layer: `cyber / ${hat} hat`,
      confidence: item.reliability || 'OSINT',
      flow: item.revenue || item.oversight || item.program || item.ticker || '—',
      impact: item.capabilities || item.mandate || item.scope || '—',
      links: item.hq || item.region || '—', source: item.url
    };
  }
  if (window.__gtraxSwitchTab) window.__gtraxSwitchTab('overview');
  renderGeoMapCommand();
};

window.__gtraxFocusNexusOnMap = function(sub, id) {
  geoState.showNexus = true;
  const list = sub === 'robotics' ? (state.data?.robotics || []) : (state.data?.researchPartners || []);
  const item = list.find(x => x.id === id);
  if (item && typeof item.lat === 'number' && typeof item.lon === 'number') {
    const [cx, cy] = proj(item.lon, item.lat);
    const vw = 300, vh = 150;
    geoState.vb = [Math.max(0, Math.min(1000 - vw, cx - vw / 2)), Math.max(0, Math.min(500 - vh, cy - vh / 2)), vw, vh];
    geoState.selected = {
      id: item.id, name: `${item.name} (${sub.toUpperCase()})`, lon: item.lon, lat: item.lat,
      dtg: item.verifiedDate || '2026-12-25', layer: `nexus / ${sub}`,
      confidence: item.reliability || 'OSINT',
      flow: item.contract || item.funding || item.programs || '—',
      impact: item.domain || item.domains || '—',
      links: item.hq || item.region || '—', source: item.url
    };
  }
  if (window.__gtraxSwitchTab) window.__gtraxSwitchTab('overview');
  renderGeoMapCommand();
};


window.__gtraxFocusScenarioOnMap = function(id) {
  const list = state.data?.scenarios || [];
  const item = list.find(x => x.id === id);
  if (item && typeof item.lat === 'number' && typeof item.lon === 'number') {
    geoState.showConflicts = true;
    const [cx, cy] = proj(item.lon, item.lat);
    const vw = 340, vh = 170;
    geoState.vb = [Math.max(0, Math.min(1000 - vw, cx - vw / 2)), Math.max(0, Math.min(500 - vh, cy - vh / 2)), vw, vh];
    geoState.selected = {
      id: item.id,
      name: `${item.id} — ${item.title}`,
      lon: item.lon,
      lat: item.lat,
      dtg: item.lastDtg || '252135Z DEC 26',
      layer: `scenario / ${item.horizon || '—'} / ${item.primaryLens || 'Cross-Lens'}`,
      confidence: `${item.severityLabel || '—'} • ${Math.round((Number(item.probability) || 0) * 100)}% ${item.trend || ''} (Adm ${item.confidence || '—'})`,
      flow: item.tickers || '—',
      impact: item.escalation || item.baseline || '—',
      links: `${item.region || '—'} • ${item.linkedVectors || '—'}`,
      source: item.xUrl || item.bskyUrl || ''
    };
  }
  if (window.__gtraxSwitchTab) window.__gtraxSwitchTab('overview');
  renderGeoMapCommand();
};

export function applyLensToGeoMap(lens) {
  const l = (lens || 'all').toLowerCase();
  if (l === 'policymaker') {
    geoState.showConflicts = true;
    geoState.showNuclear = true;
    geoState.showCyber = true;
    geoState.showRegions = true;
    geoState.showMaritime = false;
    geoState.showAirMil = false;
    geoState.showAirComm = false;
    geoState.showNexus = false;
  } else if (l === 'capital') {
    geoState.showMaritime = true;
    geoState.showNexus = true;
    geoState.showConflicts = false;
    geoState.showAirMil = false;
    geoState.showAirComm = false;
    geoState.showNuclear = false;
    geoState.showCyber = false;
    geoState.showRegions = false;
  } else if (l === 'military') {
    geoState.showConflicts = true;
    geoState.showAirMil = true;
    geoState.showMaritime = true;
    geoState.showNuclear = true;
    geoState.showAirComm = false;
    geoState.showCyber = false;
    geoState.showNexus = false;
    geoState.showRegions = false;
  } else {
    geoState.showConflicts = false;
    geoState.showMaritime = false;
    geoState.showAirMil = false;
    geoState.showAirComm = false;
    geoState.showNuclear = false;
    geoState.showCyber = false;
    geoState.showNexus = false;
    geoState.showRegions = true;
  }
}

export function getGeoMapLayerState() {
  return {
    showConflicts: geoState.showConflicts,
    showMaritime: geoState.showMaritime,
    showAirMil: geoState.showAirMil,
    showAirspace: geoState.showAirspace,
    showAirComm: geoState.showAirComm,
    showNuclear: geoState.showNuclear,
    showCyber: geoState.showCyber,
    showNexus: geoState.showNexus,
    showRegions: geoState.showRegions,
  };
}

function panGeoMapToCoords(lon, lat, distNm = 25) {
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) return;
  const [cx, cy] = proj(lon, lat);
  // Frame the monitoring radius comfortably on the 1000x500 SVG viewport
  const vw = Math.max(40, Math.min(180, (Number(distNm) || 25) * 2.2));
  const vh = vw / 2;
  geoState.vb = [
    Math.max(0, Math.min(1000 - vw, cx - vw / 2)),
    Math.max(0, Math.min(500 - vh, cy - vh / 2)),
    vw,
    vh,
  ];
}

function selectAirspaceAircraftOnMap(hex) {
  const amSnap = getAirspaceLayerSnapshot();
  const a = amSnap.allAircraft.find(x => x.hex === hex);
  if (!a) return;
  const lat = a.lat ?? amSnap.lat;
  const lon = a.lon ?? amSnap.lon;
  const flags = [
    a.isSquawkAlert ? 'SQUAWK ALERT' : '',
    a.isMil ? 'MIL/GOV' : '',
    a.isLow ? 'LOW <5,000 ft' : '',
    a.isSlow ? 'SLOW/ORBIT <140 kt' : '',
  ].filter(Boolean).join(' • ') || 'PUBLIC ADS-B';
  const z = amSnap.dist <= 20 ? 11 : 10;
  geoState.selected = {
    id: `ADSB-${a.hex}`,
    name: `${a.callsign} (${a.type})`,
    lon,
    lat,
    dtg: amSnap.lastFetchUtc ? `LIVE ADS-B • ${amSnap.lastFetchUtc}` : 'LIVE ADS-B',
    layer: `airspace (ip) / ${amSnap.sectorLabel}`,
    confidence: flags,
    flow: `REG ${a.reg} • HEX ${a.hex} • ALT ${a.altLabel} ft • GS ${a.gsKt ?? '—'} kt • HDG ${a.track !== null ? `${a.track}°` : '—'} • SQK ${a.squawk} • DIST ${a.distNm !== null ? `${a.distNm.toFixed(1)} nm` : '—'}`,
    impact: 'Public ADS-B transponder broadcast only — cannot identify active, covert, or non-public law enforcement operations or distinguish routine patrols from non-transponder/LADD aircraft.',
    links: amSnap.sectorLabel,
    verify: [
      ['adsb.fi', `https://globe.adsb.fi/?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}&zoom=${z}`],
      ['airplanes.live', `https://globe.airplanes.live/?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}&zoom=${z}`],
      ['ADSBexchange', `https://globe.adsbexchange.com/?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}&zoom=${z}`],
    ],
  };
  if (a.lat !== null && a.lon !== null) {
    panGeoMapToCoords(a.lon, a.lat, Math.min(amSnap.dist, 30));
  }
  renderGeoMapCommand();
}

let _svgAirSyncTimer = null;
function scheduleSvgViewportAirSync(label = 'Observed Map Area', force = false) {
  if (!geoState.showAirspace || geoState.showTacticalMap) return;
  if (_svgAirSyncTimer) clearTimeout(_svgAirSyncTimer);
  _svgAirSyncTimer = setTimeout(() => {
    _svgAirSyncTimer = null;
    if (!geoState.showAirspace || geoState.showTacticalMap) return;
    const [vx, vy, vw, vh] = geoState.vb;
    const [lon, lat] = unproj(vx + vw / 2, vy + vh / 2);
    // Estimate visible half-span in nm (1 deg lat ~ 60 nm), clamped 15..250 nm
    const [lon2, lat2] = unproj(vx + vw, vy);
    const dLatNm = Math.abs(lat2 - lat) * 60;
    const dLonNm = Math.abs(lon2 - lon) * 60 * Math.max(0.25, Math.cos(lat * Math.PI / 180));
    const distNm = Math.min(250, Math.max(15, Math.round(Math.hypot(dLatNm, dLonNm) / 5) * 5));
    syncAirspaceToViewport(lat, lon, distNm, { label, force });
  }, force ? 120 : 650);
}

registerAirspaceChangeListener((meta) => {
  if (!geoState.showAirspace && !geoState.showTacticalMap) return;
  if (geoState.showTacticalMap) {
    // Keep the live Leaflet map intact — only refresh the Airspace panel & toolbar badge
    renderAirspaceMonitor({
      embedded: true,
      onCenterMap: (lon, lat, dist) => {
        const z = dist <= 20 ? 11 : dist <= 45 ? 10 : dist <= 110 ? 8 : 6;
        panTacticalMapToTheater(lat, lon, z);
      },
      onSelectAircraft: (hex) => {
        if (geoState.showTacticalMap && focusAircraftOnTacticalMap(hex)) return;
        selectAirspaceAircraftOnMap(hex);
      },
    });
    const btn = document.getElementById('gm-toggle-airspace');
    if (btn) {
      const snap = getAirspaceLayerSnapshot();
      const span = btn.querySelector('span');
      if (span) span.textContent = (snap.loading || snap.ipStatus === 'DETECTING') ? 'SYNC' : `${snap.filtered.length} LIVE`;
    }
    return;
  }
  if (meta && meta.panToSector && !meta.fromViewport) {
    const snap = getAirspaceLayerSnapshot();
    panGeoMapToCoords(snap.lon, snap.lat, snap.dist);
  }
  renderGeoMapCommand();
});
