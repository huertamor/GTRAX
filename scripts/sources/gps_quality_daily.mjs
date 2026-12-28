// GTRAX OSINT Adapter — Daily ADS-B GPS/GNSS Integrity Check (Pure ESM, Node 22+)
// Source: adsb.lol keyless v2 area API (volunteer-run, ODbL 1.0) — OS-284 (Admiralty B / 2).
// Attribution: Data derived from adsb.lol contributors (https://adsb.lol/), Open Database License (ODbL) 1.0.
// Clean-room 5 noise-filtering rules (non-attributive; never name perpetrators):
//   1. Drop persistently degraded single aircraft (requires >= 2 distinct degraded aircraft in cluster).
//   2. Drop steep-turn antenna shadowing (skip aircraft reporting |roll| > 20° or |track_rate| > 1.5°/s).
//   3. Cluster into ~28x28 km (0.25° x 0.25°) cells; IGNORE cells with < 10 total aircraft.
//      Score: 100 * max(0, degraded - 1) / total -> High (>10%), Med (2-10%), Low (<2%).
//   4. Cross-check Kp index (pair with NOAA SWPC feed in this sweep) & active GNSS NOTAMs.
//   5. Flag large position/speed mismatches as spoofingCandidates WITHOUT attributing a perpetrator.

export const SOURCE_ID = 'gps_quality_daily';
export const SOURCE_LABEL = 'GNSS Integrity (adsb.lol, ODbL 1.0)';
export const LICENSE = 'ODbL-1.0';
export const ATTRIBUTION = 'Contains information derived from adsb.lol contributors (https://adsb.lol/), made available under ODbL 1.0.';

const MIN_AIRCRAFT_PER_CELL = 10;
const MIN_DEGRADED_PER_CLUSTER = 2;
const CELL_DEG = 0.25; // ~28 x 28 km at equator/mid-latitudes
const MAX_ROLL_DEG = 20;
const MAX_TRACK_RATE_DPS = 1.5;

const WATCH_BOXES = [
  { id: 'cuba-fl', theater: 'Florida Straits / Cuba', lat: 23.0, lon: -81.0, distNm: 250 },
  { id: 'baltic-fi', theater: 'Baltic / Gulf of Finland', lat: 59.5, lon: 24.5, distNm: 250 },
  { id: 'hormuz', theater: 'Strait of Hormuz / Gulf of Oman', lat: 26.2, lon: 56.2, distNm: 250 },
];

function isSteepTurnShadowing(ac) {
  if (!ac) return false;
  if (typeof ac.roll === 'number' && Math.abs(ac.roll) > MAX_ROLL_DEG) return true;
  if (typeof ac.track_rate === 'number' && Math.abs(ac.track_rate) > MAX_TRACK_RATE_DPS) return true;
  return false;
}

function isAircraftDegraded(ac) {
  if (!ac) return false;
  const nacP = typeof ac.nac_p === 'number' ? ac.nac_p : null;
  const nic = typeof ac.nic === 'number' ? ac.nic : null;
  if (nacP === null && nic === null) return false;
  if (typeof ac.gpsOkBefore === 'number' && ac.gpsOkBefore > 0) return true;
  if (nacP !== null && nacP < 8) return true;
  if (nic !== null && nic < 7 && !(nic === 0 && nacP !== null && nacP >= 10)) return true;
  return false;
}

function isSpoofingCandidate(ac) {
  // Rule 5: heuristic speed/position inconsistency only — NO perpetrator attribution
  if (!ac) return false;
  const gs = typeof ac.gs === 'number' ? ac.gs : null;
  const ias = typeof ac.ias === 'number' ? ac.ias : null;
  const tas = typeof ac.tas === 'number' ? ac.tas : null;
  if (gs !== null && tas !== null && Math.abs(gs - tas) > 220) return true;
  if (gs !== null && ias !== null && Math.abs(gs - ias) > 320 && ac.alt_baro !== 'ground') return true;
  if (typeof ac.gpsOkBefore === 'number' && ac.gpsOkBefore > 0 && typeof ac.nac_p === 'number' && ac.nac_p >= 10) return true;
  return false;
}

function scoreAndBinAircraft(aircraftList) {
  const cells = new Map();
  let evaluated = 0;
  let skippedSteepTurn = 0;
  let totalDegraded = 0;
  let spoofingCandidates = 0;

  for (const ac of aircraftList) {
    if (!ac || typeof ac.lat !== 'number' || typeof ac.lon !== 'number') continue;
    const hasQuality = typeof ac.nic === 'number' || typeof ac.nac_p === 'number';
    if (!hasQuality) continue;
    const hex = String(ac.hex || '').trim().toLowerCase();
    if (!hex) continue;

    // Rule 2: drop steep-turn antenna shadowing
    if (isSteepTurnShadowing(ac)) {
      skippedSteepTurn += 1;
      continue;
    }

    evaluated += 1;
    const degraded = isAircraftDegraded(ac);
    if (degraded) totalDegraded += 1;
    if (isSpoofingCandidate(ac)) spoofingCandidates += 1;

    const cLat = Math.floor(ac.lat / CELL_DEG) * CELL_DEG;
    const cLon = Math.floor(ac.lon / CELL_DEG) * CELL_DEG;
    const key = `${cLat.toFixed(2)},${cLon.toFixed(2)}`;
    let cell = cells.get(key);
    if (!cell) {
      cell = { lat: cLat, lon: cLon, seen: new Set(), degraded: new Set() };
      cells.set(key, cell);
    }
    cell.seen.add(hex);
    if (degraded) cell.degraded.add(hex);
  }

  let suppressedCells = 0;
  const elevatedCells = [];

  for (const cell of cells.values()) {
    const n = cell.seen.size;
    const d = cell.degraded.size;
    // Rules 1 & 3: ignore cells < 10 aircraft and require >= 2 distinct degraded aircraft
    if (n < MIN_AIRCRAFT_PER_CELL || d < MIN_DEGRADED_PER_CLUSTER) {
      suppressedCells += 1;
      continue;
    }
    const pct = (100 * Math.max(0, d - 1)) / n;
    const level = pct > 10 ? 'high' : pct >= 2 ? 'medium' : 'low';
    if (pct >= 2) {
      elevatedCells.push({
        lat: Number(cell.lat.toFixed(2)),
        lon: Number(cell.lon.toFixed(2)),
        aircraft: n,
        degraded: d,
        scorePct: Number(pct.toFixed(1)),
        level,
      });
    }
  }

  return { evaluated, skippedSteepTurn, totalDegraded, spoofingCandidates, suppressedCells, elevatedCells };
}

async function fetchBox(box, timeoutMs) {
  const url = `https://api.adsb.lol/v2/lat/${box.lat}/lon/${box.lon}/dist/${box.distNm}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      signal: ctrl.signal,
      headers: { 'User-Agent': 'GTRAX-OSINT-Sweep/1.0 (ODbL-1.0)', Accept: 'application/json' },
    });
    if (!resp.ok) {
      return { box, ok: false, status: resp.status, error: `HTTP ${resp.status}` };
    }
    const json = await resp.json();
    const ac = Array.isArray(json?.ac) ? json.ac : [];
    const stats = scoreAndBinAircraft(ac);
    return { box, ok: true, status: 200, stats };
  } catch (err) {
    return {
      box,
      ok: false,
      status: 0,
      error: err?.name === 'AbortError' ? 'timeout' : String(err?.message || err),
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchGpsQualityDaily({ timeoutMs = 10000 } = {}) {
  const checkedAtUtc = new Date().toISOString();
  const dayKey = checkedAtUtc.slice(0, 10);
  const results = [];

  for (const box of WATCH_BOXES) {
    const res = await fetchBox(box, timeoutMs);
    results.push(res);
    if (res.status === 429) break;
  }

  const okResults = results.filter(r => r.ok);
  const items = [];

  for (const r of okResults) {
    const { elevatedCells, evaluated, skippedSteepTurn, spoofingCandidates, suppressedCells } = r.stats;
    if (elevatedCells.length === 0 && spoofingCandidates === 0) continue;
    const highCount = elevatedCells.filter(c => c.level === 'high').length;
    const top = [...elevatedCells].sort((a, b) => b.scorePct - a.scorePct)[0];
    items.push({
      id: `gps-quality-${r.box.id}-${dayKey}`,
      source: SOURCE_ID,
      sourceRef: 'OS-284',
      admiralty: 'B / 2',
      license: LICENSE,
      attribution: ATTRIBUTION,
      crossCheck: 'Cross-check NOAA SWPC Kp index and active GNSS NOTAMs before assessing interference.',
      theater: r.box.theater,
      title: top
        ? `ADS-B GNSS quality anomaly: ${r.box.theater} (${elevatedCells.length} cell${elevatedCells.length === 1 ? '' : 's'} ≥2%)`
        : `ADS-B spoofing candidate flag: ${r.box.theater} (${spoofingCandidates} AC)`,
      summary: `${top ? `Peak ~28×28 km cell ${top.scorePct}% [${top.level.toUpperCase()}] (${top.degraded}/${top.aircraft} AC degraded). ` : ''}${evaluated} AC evaluated (${skippedSteepTurn} steep-turn skipped, ${suppressedCells} sparse/single-AC cells suppressed; ${spoofingCandidates} spoofing candidate flag${spoofingCandidates === 1 ? '' : 's'}). Cross-check Kp index & GNSS NOTAMs — NO perpetrator attribution. ${ATTRIBUTION}`,
      severity: highCount > 0 ? 'PRIORITY' : 'ROUTINE',
      url: 'https://adsb.lol/',
      detectedAtUtc: checkedAtUtc,
    });
  }

  if (okResults.length === 0) {
    const rateLimited = results.some(r => r.status === 429);
    return {
      sourceId: SOURCE_ID,
      label: SOURCE_LABEL,
      license: LICENSE,
      attribution: ATTRIBUTION,
      status: rateLimited ? 'rate_limited' : 'degraded',
      configured: true,
      note: `adsb.lol watch-boxes unavailable (${results.map(r => `${r.box.id}:${r.error}`).join(', ')}). ODbL 1.0.`,
      checkedAtUtc,
      items: [],
    };
  }

  const totalEval = okResults.reduce((s, r) => s + r.stats.evaluated, 0);
  const totalSuppressed = okResults.reduce((s, r) => s + r.stats.suppressedCells, 0);
  const totalTurns = okResults.reduce((s, r) => s + r.stats.skippedSteepTurn, 0);
  return {
    sourceId: SOURCE_ID,
    label: SOURCE_LABEL,
    license: LICENSE,
    attribution: ATTRIBUTION,
    status: okResults.length === WATCH_BOXES.length ? 'ok' : 'partial',
    configured: true,
    note: `${okResults.length}/${WATCH_BOXES.length} boxes · ${totalEval} AC eval · ${totalTurns} steep-turn skipped · ${totalSuppressed} sparse/single-AC cells suppressed (min ${MIN_AIRCRAFT_PER_CELL} AC, ≥${MIN_DEGRADED_PER_CLUSTER} degraded) · ODbL 1.0`,
    checkedAtUtc,
    items,
  };
}
