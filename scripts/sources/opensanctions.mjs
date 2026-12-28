// GTRAX OSINT Adapter — OpenSanctions US OFAC SDN Public Metadata / Lookup (Pure ESM, Node 22+)
// Keyless public catalog check; supports optional OPENSANCTIONS_API_KEY for entity search API.
// License note: Original clean-room ESM implementation (zero AGPL code).

export const SOURCE_ID = 'opensanctions';
export const SOURCE_LABEL = 'OpenSanctions (OFAC SDN)';
const PUBLIC_CATALOG_URL = 'https://data.opensanctions.org/datasets/latest/us_ofac_sdn/index.json';

export async function fetchOpenSanctions({ apiKey = process.env.OPENSANCTIONS_API_KEY || '', timeoutMs = 10000 } = {}) {
  const checkedAtUtc = new Date().toISOString();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const resp = await fetch(PUBLIC_CATALOG_URL, {
      signal: ctrl.signal,
      headers: { 'User-Agent': 'GTRAX-OSINT-Sweep/1.0', Accept: 'application/json' },
    });
    if (!resp.ok) {
      return {
        sourceId: SOURCE_ID,
        label: SOURCE_LABEL,
        status: 'degraded',
        note: `Catalog returned HTTP ${resp.status}.`,
        configured: Boolean(apiKey.trim()),
        checkedAtUtc,
        items: [],
      };
    }
    const meta = await resp.json();
    const targetCount = Number(meta?.target_count || 0);
    const updated = meta?.last_export || meta?.updated_at || checkedAtUtc;
    return {
      sourceId: SOURCE_ID,
      label: SOURCE_LABEL,
      status: 'ok',
      note: apiKey.trim()
        ? `OFAC SDN catalog live (${targetCount.toLocaleString()} entities) · API key configured.`
        : `OFAC SDN keyless catalog live (${targetCount.toLocaleString()} entities) · screening API pending key.`,
      configured: Boolean(apiKey.trim()),
      checkedAtUtc,
      items: [
        {
          id: `ofac-sdn-${String(updated).slice(0, 10)}`,
          source: SOURCE_ID,
          theater: 'Global Sanctions / OFAC',
          title: `US OFAC SDN dataset refreshed (${targetCount.toLocaleString()} entities)`,
          summary: `Latest OpenSanctions export timestamp: ${updated}. Public dataset: us_ofac_sdn.`,
          severity: 'ROUTINE',
          url: 'https://www.opensanctions.org/datasets/us_ofac_sdn/',
          detectedAtUtc: updated,
        },
      ],
    };
  } catch (err) {
    return {
      sourceId: SOURCE_ID,
      label: SOURCE_LABEL,
      status: 'degraded',
      note: err?.name === 'AbortError' ? 'Timeout fetching OpenSanctions catalog.' : String(err?.message || err),
      configured: Boolean(apiKey.trim()),
      checkedAtUtc,
      items: [],
    };
  } finally {
    clearTimeout(timer);
  }
}
