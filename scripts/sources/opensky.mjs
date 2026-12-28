// GTRAX OSINT Adapter — OpenSky Network Public Aviation Watch-Box (Pure ESM, Node 22+)
// Keyless anonymous REST endpoint with tight timeout & defensive fallback.
// License note: Original clean-room ESM implementation (zero AGPL code).

export const SOURCE_ID = 'opensky';
export const SOURCE_LABEL = 'OpenSky Watch-Box';
const FL_CUBA_URL = 'https://opensky-network.org/api/states/all?lamin=19.5&lomin=-85.5&lamax=26.5&lomax=-74.0';

export async function fetchOpenSky({ timeoutMs = 10000 } = {}) {
  const checkedAtUtc = new Date().toISOString();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const resp = await fetch(FL_CUBA_URL, {
      signal: ctrl.signal,
      headers: { 'User-Agent': 'GTRAX-OSINT-Sweep/1.0', Accept: 'application/json' },
    });
    if (!resp.ok) {
      return {
        sourceId: SOURCE_ID,
        label: SOURCE_LABEL,
        status: resp.status === 429 ? 'rate_limited' : 'degraded',
        note: `OpenSky returned HTTP ${resp.status}.`,
        configured: true,
        checkedAtUtc,
        items: [],
      };
    }
    const data = await resp.json();
    const states = Array.isArray(data?.states) ? data.states : [];
    const airborne = states.filter(s => s && s[8] === false).length;
    return {
      sourceId: SOURCE_ID,
      label: SOURCE_LABEL,
      status: 'ok',
      note: `FL Straits / Cuba box: ${airborne} airborne (${states.length} total tracks).`,
      configured: true,
      checkedAtUtc,
      items: [
        {
          id: `opensky-fl-cuba-${checkedAtUtc.slice(0, 13)}`,
          source: SOURCE_ID,
          theater: 'Florida Straits / Cuba',
          title: `OpenSky FL/Cuba watch-box: ${airborne} airborne tracks`,
          summary: `Anonymous state-vector snapshot (${states.length} total reported; absence != clear).`,
          severity: airborne < 15 ? 'PRIORITY' : 'ROUTINE',
          url: 'https://opensky-network.org/',
          detectedAtUtc: checkedAtUtc,
        },
      ],
    };
  } catch (err) {
    return {
      sourceId: SOURCE_ID,
      label: SOURCE_LABEL,
      status: 'degraded',
      note: err?.name === 'AbortError' ? 'Timeout fetching OpenSky watch-box.' : String(err?.message || err),
      configured: true,
      checkedAtUtc,
      items: [],
    };
  } finally {
    clearTimeout(timer);
  }
}
