// GTRAX OSINT Adapter — NASA FIRMS Active Thermal Hotspots (Pure ESM, Node 22+ native fetch)
// Zero heavy dependencies. Optional FIRMS_MAP_KEY env var; gracefully reports "pending_key" when unset.
// License note: Original clean-room ESM implementation (zero AGPL code).

export const SOURCE_ID = 'nasa_firms';
export const SOURCE_LABEL = 'NASA FIRMS';
export const THEATER_BBOXES = [
  { id: 'cuba_havana', label: 'Cuba / Port of Havana', bbox: '-85.5,19.5,-74.0,23.5' },
  { id: 'hormuz', label: 'Strait of Hormuz', bbox: '54.0,25.0,58.5,28.0' },
  { id: 'ukraine', label: 'Ukraine Theater', bbox: '22.0,44.0,40.5,52.5' },
  { id: 'red_sea', label: 'Red Sea / Bab el-Mandeb', bbox: '32.0,12.0,44.5,22.0' },
];

export async function fetchNasaFirms({ mapKey = process.env.FIRMS_MAP_KEY || '', timeoutMs = 10000 } = {}) {
  const checkedAtUtc = new Date().toISOString();
  if (!mapKey.trim()) {
    return {
      sourceId: SOURCE_ID,
      label: SOURCE_LABEL,
      status: 'pending_key',
      note: 'FIRMS_MAP_KEY not configured — pending key (no live feed yet).',
      configured: false,
      checkedAtUtc,
      items: [],
    };
  }

  const items = [];
  const errors = [];
  for (const theater of THEATER_BBOXES) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const url = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${encodeURIComponent(mapKey.trim())}/VIIRS_SNPP_NRT/${theater.bbox}/1`;
      const resp = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': 'GTRAX-OSINT-Sweep/1.0' } });
      if (!resp.ok) {
        errors.push(`${theater.id}: HTTP ${resp.status}`);
        continue;
      }
      const csv = await resp.text();
      const lines = csv.trim().split('\n');
      const hotspotCount = Math.max(0, lines.length - 1);
      if (hotspotCount > 0) {
        items.push({
          id: `firms-${theater.id}-${checkedAtUtc.slice(0, 10)}`,
          source: SOURCE_ID,
          theater: theater.label,
          title: `${hotspotCount} VIIRS thermal hotspot(s) detected — ${theater.label}`,
          summary: `NASA FIRMS 24h NRT scan returned ${hotspotCount} active fire/thermal detection(s) in bbox ${theater.bbox}.`,
          severity: hotspotCount >= 25 ? 'PRIORITY' : 'ROUTINE',
          url: 'https://firms.modaps.eosdis.nasa.gov/map/',
          detectedAtUtc: checkedAtUtc,
        });
      }
    } catch (err) {
      errors.push(`${theater.id}: ${err?.name === 'AbortError' ? 'timeout' : String(err?.message || err)}`);
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    sourceId: SOURCE_ID,
    label: SOURCE_LABEL,
    status: errors.length === THEATER_BBOXES.length ? 'degraded' : 'ok',
    note: errors.length ? `Partial errors: ${errors.join('; ')}` : `Scanned ${THEATER_BBOXES.length} theater boxes.`,
    configured: true,
    checkedAtUtc,
    items,
  };
}
