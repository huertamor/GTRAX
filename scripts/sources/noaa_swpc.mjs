// GTRAX OSINT Adapter — NOAA SWPC Space-Weather Alerts (Pure ESM, Node 22+)
// Keyless public JSON endpoint for SATCOM/GPS/HF interference context.
// License note: Original clean-room ESM implementation (zero AGPL code).

export const SOURCE_ID = 'noaa_swpc';
export const SOURCE_LABEL = 'NOAA SWPC Alerts';
const SWPC_URL = 'https://services.swpc.noaa.gov/products/alerts.json';

export async function fetchNoaaSwpc({ timeoutMs = 10000 } = {}) {
  const checkedAtUtc = new Date().toISOString();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const resp = await fetch(SWPC_URL, {
      signal: ctrl.signal,
      headers: { 'User-Agent': 'GTRAX-OSINT-Sweep/1.0', Accept: 'application/json' },
    });
    if (!resp.ok) {
      return {
        sourceId: SOURCE_ID,
        label: SOURCE_LABEL,
        status: 'degraded',
        note: `NOAA SWPC returned HTTP ${resp.status}.`,
        configured: true,
        checkedAtUtc,
        items: [],
      };
    }
    const alerts = await resp.json();
    const recent = (Array.isArray(alerts) ? alerts : []).slice(0, 5);
    const items = recent.map(a => {
      const msg = String(a?.message || '');
      const isFlash = /\b(G4|G5|S4|S5|R4|R5|EXTREME|SEVERE)\b/i.test(msg);
      const isPriority = !isFlash && /\b(G3|S3|R3|STRONG|WARNING)\b/i.test(msg);
      const firstLine = msg.split('\n').map(l => l.trim()).filter(Boolean).slice(0, 2).join(' — ');
      return {
        id: `swpc-${String(a?.product_id || '')}-${String(a?.issue_datetime || checkedAtUtc).replace(/\W+/g, '')}`,
        source: SOURCE_ID,
        theater: 'Space Weather / C4ISR',
        title: firstLine || `SWPC Alert ${a?.product_id || ''}`,
        summary: `Product ${a?.product_id || 'N/A'} issued ${a?.issue_datetime || checkedAtUtc} (HF/GPS/SATCOM context).`,
        severity: isFlash ? 'FLASH' : isPriority ? 'PRIORITY' : 'ROUTINE',
        url: 'https://www.swpc.noaa.gov/products/alerts-watches-and-warnings',
        detectedAtUtc: a?.issue_datetime || checkedAtUtc,
      };
    });
    return {
      sourceId: SOURCE_ID,
      label: SOURCE_LABEL,
      status: 'ok',
      note: `Fetched ${items.length} recent SWPC space-weather alert(s).`,
      configured: true,
      checkedAtUtc,
      items,
    };
  } catch (err) {
    return {
      sourceId: SOURCE_ID,
      label: SOURCE_LABEL,
      status: 'degraded',
      note: err?.name === 'AbortError' ? 'Timeout fetching NOAA SWPC alerts.' : String(err?.message || err),
      configured: true,
      checkedAtUtc,
      items: [],
    };
  } finally {
    clearTimeout(timer);
  }
}
