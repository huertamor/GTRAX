// GTRAX v2.36 — Data-Driven Event Symbols & Flow-Compromise Alert Engine
// Strictly unclassified, open-source snapshot-driven intelligence.
// Auto-updates on every Sheet sync with zero manual JS edits required.

export const EVENT_DOMAIN_META = {
  'Kinetic / Military': { shape: 'triangle', color: '#D64550', short: 'KIN' },
  'Maritime': { shape: 'diamond', color: '#4FA3D1', short: 'MAR' },
  'Airspace': { shape: 'chevron', color: '#E09F3E', short: 'AIR' },
  'Space / Strategic': { shape: 'hex', color: '#B280D9', short: 'SPC' },
  'Cyber / Financial': { shape: 'square', color: '#2F9E6E', short: 'CYB' },
  'Policy / Sanctions': { shape: 'circle', color: '#9EB8D4', short: 'POL' },
};

export const FLOW_TYPE_META = {
  'Capital / Cyber-Financial': { color: '#2F9E6E', dash: '4 3', w: 1.9, short: 'CAP/CYB' },
  'Energy / Maritime Chokepoint': { color: '#D64550', dash: '6 3', w: 2.1, short: 'NRG/MAR' },
  'Aviation / Airspace': { color: '#E09F3E', dash: '2 3', w: 1.7, short: 'AIR' },
  'Trade / Sanctions': { color: '#C47E2C', dash: '5 2', w: 1.8, short: 'TRD/SAN' },
  'Comms / Space Infrastructure': { color: '#B280D9', dash: '4 2 1 2', w: 1.8, short: 'COM/SPC' },
};

// Deterministic keyword -> [lon, lat, label, cpId] lookup table for auto-geocoding synced rows
export const GEOCODE_TABLE = [
  ['playa covarrubias', [-76.76, 21.48, 'Playa Covarrubias, Cuba', 'CP-36']],
  ['guantánamo', [-75.10, 19.90, 'Guantánamo Bay, Cuba', 'CP-36']],
  ['guantanamo', [-75.10, 19.90, 'Guantánamo Bay, Cuba', 'CP-36']],
  ['havana', [-82.37, 23.11, 'Havana, Cuba', 'CP-36']],
  ['cuba', [-77.78, 21.52, 'Cuba / Caribbean', 'CP-36']],
  ['south florida', [-80.19, 25.76, 'South Florida / Straits', 'CP-01']],
  ['florida', [-80.19, 25.76, 'South Florida Corridor', 'CP-01']],
  ['hormuz', [56.25, 26.56, 'Strait of Hormuz', 'CP-18']],
  ['bab el-mandeb', [43.33, 12.58, 'Bab el-Mandeb / Red Sea', 'CP-51']],
  ['red sea', [40.20, 18.00, 'Red Sea Corridor', 'CP-51']],
  ['houthi', [44.19, 15.37, 'Yemen / Red Sea', 'CP-51']],
  ['yemen', [44.19, 15.37, 'Yemen', 'CP-51']],
  ['suez', [32.55, 29.97, 'Suez Canal', 'CP-20']],
  ['finland', [24.94, 60.17, 'Gulf of Finland / Helsinki', 'CP-27']],
  ['baltic', [21.00, 58.20, 'Baltic Sea / Gulf of Finland', 'CP-27']],
  ['kh-101', [25.10, 59.95, 'Gulf of Finland Airspace', 'CP-27']],
  ['ukraine', [30.52, 50.45, 'Kyiv / Ukraine', 'CP-09']],
  ['kyiv', [30.52, 50.45, 'Kyiv, Ukraine', 'CP-09']],
  ['starlink', [31.20, 49.00, 'Ukraine (Starlink Comms)', 'CP-09']],
  ['coinbase', [-122.42, 37.77, 'San Francisco, CA (Coinbase)', 'CP-01']],
  ['south korea', [126.98, 37.57, 'Seoul, South Korea', 'CP-06']],
  ['korea', [126.98, 37.57, 'South Korea', 'CP-06']],
  ['north korea', [125.76, 39.04, 'Pyongyang, DPRK', 'CP-48']],
  ['dprk', [125.76, 39.04, 'Pyongyang, DPRK', 'CP-48']],
  ['debian', [8.54, 47.37, 'Global / Linux Ecosystem (EU)', 'CP-39']],
  ['anacron', [8.54, 47.37, 'Global / Debian Linux', 'CP-39']],
  ['taiwan', [121.56, 25.03, 'Taiwan Strait', 'CP-05']],
  ['south china sea', [114.50, 14.50, 'South China Sea', 'CP-02']],
  ['china', [116.41, 39.90, 'Beijing, China (PRC)', 'CP-02']],
  ['prc', [116.41, 39.90, 'Beijing, China (PRC)', 'CP-02']],
  ['russia', [37.62, 55.76, 'Moscow, Russia', 'CP-03']],
  ['moscow', [37.62, 55.76, 'Moscow, Russia', 'CP-03']],
  ['belarus', [27.56, 53.90, 'Minsk, Belarus', 'CP-43']],
  ['iran', [51.39, 35.69, 'Tehran, Iran', 'CP-18']],
  ['israel', [35.21, 31.77, 'Israel / Levant', 'CP-17']],
  ['syria', [36.28, 33.51, 'Damascus, Syria', 'CP-50']],
  ['poland', [21.01, 52.23, 'Warsaw, Poland', 'CP-12']],
  ['nato', [4.43, 50.88, 'NATO HQ (Brussels)', 'CP-11']],
  ['eu', [4.35, 50.85, 'Brussels / EU', 'CP-11']],
  ['europe', [10.00, 50.50, 'Europe', 'CP-39']],
  ['germany', [13.41, 52.52, 'Berlin, Germany', 'CP-39']],
  ['france', [2.35, 48.86, 'Paris, France', 'CP-38']],
  ['united kingdom', [-0.13, 51.51, 'London, UK', 'CP-37']],
  ['uk', [-0.13, 51.51, 'London, UK', 'CP-37']],
  ['italy', [12.50, 41.90, 'Rome, Italy', 'CP-40']],
  ['japan', [139.69, 35.69, 'Tokyo, Japan', 'CP-07']],
  ['philippines', [120.98, 14.60, 'Manila, Philippines', 'CP-10']],
  ['india', [77.21, 28.61, 'New Delhi, India', 'CP-08']],
  ['pakistan', [73.05, 33.68, 'Islamabad, Pakistan', 'CP-42']],
  ['uae', [54.38, 24.45, 'Abu Dhabi, UAE', 'CP-41']],
  ['saudi', [46.68, 24.71, 'Riyadh, Saudi Arabia', 'CP-19']],
  ['turkey', [32.86, 39.93, 'Ankara, Türkiye', 'CP-16']],
  ['türkiye', [32.86, 39.93, 'Ankara, Türkiye', 'CP-16']],
  ['egypt', [31.24, 30.04, 'Cairo, Egypt', 'CP-20']],
  ['panama', [-79.52, 8.98, 'Panama Canal', 'CP-47']],
  ['colombia', [-74.07, 4.71, 'Bogotá, Colombia', 'CP-46']],
  ['venezuela', [-66.90, 10.48, 'Caracas, Venezuela', 'CP-28']],
  ['brazil', [-47.93, -15.79, 'Brasília, Brazil', 'CP-25']],
  ['mexico', [-99.13, 19.43, 'Mexico City, Mexico', 'CP-26']],
  ['nicaragua', [-86.24, 12.12, 'Managua, Nicaragua', 'CP-49']],
  ['myanmar', [96.08, 19.76, 'Naypyidaw, Myanmar', 'CP-52']],
  ['afghanistan', [69.21, 34.56, 'Kabul, Afghanistan', 'CP-55']],
  ['sudan', [32.56, 15.50, 'Khartoum, Sudan', 'CP-53']],
  ['ethiopia', [38.75, 9.02, 'Addis Ababa, Ethiopia', 'CP-45']],
  ['eritrea', [38.93, 15.32, 'Asmara, Eritrea', 'CP-54']],
  ['nigeria', [7.40, 9.08, 'Abuja, Nigeria', 'CP-44']],
  ['australia', [149.13, -35.28, 'Canberra, Australia', 'CP-14']],
  ['canada', [-75.70, 45.42, 'Ottawa, Canada', 'CP-13']],
  ['arctic', [15.00, 74.00, 'Arctic / High North', 'CP-27']],
  ['pentagon', [-77.06, 38.87, 'Washington, D.C. / Pentagon', 'CP-01']],
  ['congress', [-77.01, 38.89, 'Washington, D.C.', 'CP-01']],
  ['white house', [-77.04, 38.90, 'Washington, D.C.', 'CP-01']],
  ['united states', [-77.04, 38.90, 'United States (Washington, D.C.)', 'CP-01']],
  ['u.s.', [-77.04, 38.90, 'United States (Washington, D.C.)', 'CP-01']],
  ['us ', [-77.04, 38.90, 'United States (Washington, D.C.)', 'CP-01']],
  ['global', [-15.00, 32.00, 'Global / Multi-Theater', 'CP-01']],
];

function extractFirstUrl(text) {
  const m = String(text || '').match(/https?:\/\/[^\s)>,]+/);
  return m ? m[0].replace(/[.,;]+$/, '') : '';
}

function extractEvidenceGrade(text) {
  const s = String(text || '');
  const m = s.match(/Evidence Grade:\s*([^\]|;]+)/i);
  if (m) return m[1].trim();
  if (/documented/i.test(s)) return 'Documented';
  if (/corroborated/i.test(s)) return 'Corroborated Inference';
  if (/claimed/i.test(s)) return 'Claimed / Unverified';
  return 'OSINT Verified';
}

function extractSourceLabel(text) {
  const s = String(text || '').trim();
  if (!s) return 'Source link';
  const before = s.split('(')[0].trim();
  return (before || 'Primary Source').slice(0, 46);
}

function parseEventTimestamp(dtg, dateStr) {
  const d = String(dtg || '').trim().toUpperCase();
  const dm = d.match(/^(\d{2})(\d{2})(\d{2})Z\s+([A-Z]{3})\s+(\d{2})$/);
  if (dm) {
    const months = { JAN:0, FEB:1, MAR:2, APR:3, MAY:4, JUN:5, JUL:6, AUG:7, SEP:8, OCT:9, NOV:10, DEC:11 };
    const mo = months[dm[4]];
    if (mo !== undefined) {
      return Date.UTC(2000 + Number(dm[5]), mo, Number(dm[1]), Number(dm[2]), Number(dm[3]));
    }
  }
  const iso = String(dateStr || '').trim();
  const parsed = Date.parse(iso);
  return Number.isFinite(parsed) ? parsed : Date.UTC(2026, 11, 20);
}

export function geocodeText(text, explicitLat, explicitLon) {
  const latN = Number(explicitLat);
  const lonN = Number(explicitLon);
  if (explicitLat !== '' && explicitLat != null && explicitLon !== '' && explicitLon != null && Number.isFinite(latN) && Number.isFinite(lonN)) {
    return { lon: lonN, lat: latN, location: `${latN.toFixed(2)}°, ${lonN.toFixed(2)}°`, cpId: '' };
  }
  const hay = ` ${String(text || '').toLowerCase()} `;
  for (const [kw, [lon, lat, label, cpId]] of GEOCODE_TABLE) {
    if (hay.includes(kw)) return { lon, lat, location: label, cpId };
  }
  return { lon: -40.0, lat: 30.0, location: 'Global / Multi-Theater', cpId: 'CP-01' };
}

export function classifyEventDomain(text) {
  const s = String(text || '').toLowerCase();
  if (/coinbase|cyber|ransomware|apt|cve-|breach|hack|exploit|deposit|anacron|malware|phish|ddos|ics|scada|typhoon|customs/.test(s)) return 'Cyber / Financial';
  if (/starlink|satellite|space|launch|orbit|gps|jamming|ballistic|icbm|nuclear|sentinel/.test(s)) return 'Space / Strategic';
  if (/kh-101|faa|notam|tanker|airspace|reroute|jet|fighter|airlift|c-130|c-17|aviation|flight/.test(s)) return 'Airspace';
  if (/hormuz|red sea|maritime|naval|ship|vessel|uss |hershel|blockade|strait|port|subsea|cable|suez|panama/.test(s)) return 'Maritime';
  if (/strike|troop|missile|drone|uas|artillery|kinetic|combat|military|mobilization|surge|air defense|raid/.test(s)) return 'Kinetic / Military';
  return 'Policy / Sanctions';
}

function jitterCoord(lon, lat, idx, bucketKey, seen) {
  const n = seen.get(bucketKey) || 0;
  seen.set(bucketKey, n + 1);
  if (n === 0) return [lon, lat];
  const angle = (n * 137.5 * Math.PI) / 180;
  const radius = 1.1 + Math.floor(n / 6) * 0.9;
  return [lon + Math.cos(angle) * radius * 1.15, lat + Math.sin(angle) * radius * 0.85];
}

export function parseEventSymbols(data) {
  if (!data) return [];
  const events = [];
  const seen = new Map();

  // 1. Weekday Monitor Feed rows
  (data.monitorFeed || []).forEach((row, idx) => {
    const rowNum = 11 + idx;
    const blob = `${row.region || ''} ${row.entity || ''} ${row.signalType || ''} ${row.headline || ''} ${row.takeaway || ''}`;
    const geo = geocodeText(`${row.region || ''} ${row.headline || ''} ${row.entity || ''}`, row.lat, row.lon);
    const key = `${geo.lon.toFixed(1)},${geo.lat.toFixed(1)}`;
    const [lon, lat] = jitterCoord(geo.lon, geo.lat, idx, key, seen);
    const domain = (row.eventDomain && EVENT_DOMAIN_META[row.eventDomain])
      ? row.eventDomain
      : classifyEventDomain(`${row.signalType || ''} ${row.headline || ''} ${row.entity || ''}`);
    const url = extractFirstUrl(row.source || row.takeaway);
    events.push({
      id: `MF-R${rowNum}`,
      rowRef: `R${rowNum}`,
      kind: 'event',
      sourceType: 'Monitor Feed',
      headline: row.headline || 'Monitor Feed Alert',
      dtg: row.dtg || row.date || '—',
      ts: parseEventTimestamp(row.dtg, row.date),
      domain,
      lon,
      lat,
      location: row.region || geo.location,
      cpId: geo.cpId,
      takeaway: String(row.takeaway || row.keyFigures || '').replace(/^\[Evidence Grade:[^\]]+\]\s*/i, '').slice(0, 260),
      evidenceGrade: extractEvidenceGrade(`${row.takeaway || ''} ${row.signalType || ''}`),
      sourceLabel: extractSourceLabel(row.source),
      url,
      targetTab: 'monitor',
      entity: row.entity || '',
      keyFigures: row.keyFigures || '',
    });
  });

  // 2. Threats & Cyber — 2026 Incidents
  (data.cyberIncidents || []).forEach((inc, idx) => {
    const blob = `${inc.title || ''} ${inc.sectors || ''} ${inc.actor || ''}`;
    const geo = geocodeText(blob, inc.lat, inc.lon);
    const key = `${geo.lon.toFixed(1)},${geo.lat.toFixed(1)}`;
    const [lon, lat] = jitterCoord(geo.lon, geo.lat, idx, key, seen);
    const url = extractFirstUrl(inc.url);
    events.push({
      id: inc.id || `INC-${idx + 1}`,
      rowRef: inc.id || `INC-${idx + 1}`,
      kind: 'event',
      sourceType: '2026 Cyber Incident',
      headline: inc.title || inc.id,
      dtg: inc.date || '2026',
      ts: parseEventTimestamp('', inc.date),
      domain: (inc.eventDomain && EVENT_DOMAIN_META[inc.eventDomain]) ? inc.eventDomain : 'Cyber / Financial',
      lon,
      lat,
      location: inc.sectors || geo.location,
      cpId: geo.cpId,
      takeaway: `Actor: ${inc.actor || 'Unattributed'} · Tier: ${inc.conflictTier || 'Gray-Zone Warfare'} · Sectors: ${inc.sectors || 'Critical Infra'}`,
      evidenceGrade: inc.evidenceGrade || 'Corroborated Inference',
      sourceLabel: inc.actor ? `${inc.id} (${inc.actor.slice(0, 28)})` : (inc.id || 'Advisory'),
      url,
      targetTab: 'threats_cyber',
      targetSub: 'incidents',
      entity: inc.actor || '',
      keyFigures: inc.conflictTier || '',
    });
  });

  return events;
}

export function deriveFlowCompromiseAlerts(data) {
  if (!data) return [];
  const mf = data.monitorFeed || [];
  const incs = data.cyberIncidents || [];
  const alerts = [];

  const findMf = (re) => {
    for (let i = mf.length - 1; i >= 0; i--) {
      const r = mf[i];
      if (re.test(`${r.headline || ''} ${r.region || ''} ${r.entity || ''}`)) return r;
    }
    for (let i = mf.length - 1; i >= 0; i--) {
      const r = mf[i];
      if (re.test(`${r.takeaway || ''}`)) return r;
    }
    return undefined;
  };
  const findMfIdx = (row) => row ? `R${11 + mf.indexOf(row)}` : '';

  const pushFlow = (cfg, matchedRow, fallbackInc) => {
    const src = matchedRow || fallbackInc;
    if (!src) return;
    const isInc = !matchedRow && !!fallbackInc;
    alerts.push({
      id: cfg.id,
      kind: 'flow_alert',
      flowType: cfg.flowType,
      status: cfg.status,
      title: cfg.title,
      from: cfg.from,
      to: cfg.to,
      dtg: isInc ? (src.date || '2026') : (src.dtg || src.date || '—'),
      ts: parseEventTimestamp(isInc ? '' : src.dtg, src.date),
      rowRef: isInc ? src.id : findMfIdx(matchedRow),
      headline: isInc ? src.title : src.headline,
      marketCorollary: cfg.marketCorollary,
      evidenceGrade: isInc ? (src.evidenceGrade || 'Corroborated Inference') : extractEvidenceGrade(src.takeaway),
      sourceLabel: isInc ? (src.id || 'Cyber Advisory') : extractSourceLabel(src.source),
      url: isInc ? extractFirstUrl(src.url) : extractFirstUrl(src.source),
      targetTab: isInc ? 'threats_cyber' : 'monitor',
      targetSub: isInc ? 'incidents' : undefined,
      cpId: cfg.cpId || '',
    });
  };

  // 1. Strait of Hormuz — Energy / Maritime Chokepoint
  pushFlow({
    id: 'FA-HORMUZ',
    flowType: 'Energy / Maritime Chokepoint',
    status: 'Elevated Risk',
    title: 'Strait of Hormuz Transit & War-Risk Exposure',
    from: [50.10, 27.10],
    to: [62.20, 23.60],
    marketCorollary: 'Brent/WTI crude, tanker rates (BWET/FRO), marine war-risk insurance premia',
    cpId: 'CP-18',
  }, findMf(/hormuz/i));

  // 2. Cuba / Caribbean — Trade / Sanctions & Blockade
  pushFlow({
    id: 'FA-CUBA-TRADE',
    flowType: 'Trade / Sanctions',
    status: 'Compromised',
    title: 'Cuba Coercive Oil Blockade & Nickel/Cobalt Export Flow',
    from: [-80.19, 25.76],
    to: [-75.10, 19.90],
    marketCorollary: 'Sherritt (S.TO) nickel/cobalt, Gulf fuel oil & Caribbean freight insurance',
    cpId: 'CP-36',
  }, findMf(/cuba.*(blockade|military|hershel|guant|blackout)|guantánamo/i));

  // 3. South Florida / Cuba — Aviation / Airspace
  pushFlow({
    id: 'FA-CUBA-AIR',
    flowType: 'Aviation / Airspace',
    status: 'Elevated Risk',
    title: 'South Florida / Cuba Tanker Staging & FAA Reroutes',
    from: [-82.37, 23.11],
    to: [-79.20, 27.40],
    marketCorollary: 'Regional airline rerouting fuel burn, Caribbean cargo capacity',
    cpId: 'CP-36',
  }, findMf(/faa|tanker.*florida|florida.*cuba|south florida/i));

  // 4. Red Sea / Yemen — Energy / Maritime Chokepoint
  pushFlow({
    id: 'FA-REDSEA',
    flowType: 'Energy / Maritime Chokepoint',
    status: 'Compromised',
    title: 'Red Sea / Bab el-Mandeb Maritime Rerouting Risk',
    from: [32.55, 29.97],
    to: [44.20, 12.20],
    marketCorollary: 'Container freight (ZIM/Maersk), Suez tolls, Cape of Good Hope transit lag',
    cpId: 'CP-51',
  }, findMf(/red sea|houthi|bab el-mandeb|suez/i));

  // 5. Finland / Baltic — Aviation / Airspace
  pushFlow({
    id: 'FA-BALTIC-AIR',
    flowType: 'Aviation / Airspace',
    status: 'Elevated Risk',
    title: 'Gulf of Finland / Baltic Kh-101 Airspace Friction',
    from: [30.30, 59.93],
    to: [23.80, 60.15],
    marketCorollary: 'Nordic air-defense primes (SAAB/KOG), Baltic overflight & NATO Art. 4/5 risk',
    cpId: 'CP-27',
  }, findMf(/finland|kh-101|gulf of finland/i));

  // 6. Ukraine Starlink — Comms / Space Infrastructure
  pushFlow({
    id: 'FA-STARLINK-UA',
    flowType: 'Comms / Space Infrastructure',
    status: 'Compromised',
    title: 'SpaceX Starlink Ukraine Comms-Flow Restriction',
    from: [-80.60, 28.50],
    to: [30.52, 50.45],
    marketCorollary: 'Private LEO sovereignty risk, EU IRIS² / OneWeb / ASTS defense comms demand',
    cpId: 'CP-09',
  }, findMf(/starlink.*ukraine|throttling.*starlink|spacex.*ukraine/i));

  // 7. Coinbase Christmas Day Exploit — Capital / Cyber-Financial
  pushFlow({
    id: 'FA-COINBASE-CAP',
    flowType: 'Capital / Cyber-Financial',
    status: 'Compromised',
    title: 'Coinbase Deposit-Bug Exploit — Capital Settlement Integrity',
    from: [-122.42, 37.77],
    to: [-74.01, 40.71],
    marketCorollary: 'COIN equity, crypto liquidity/exchange trust, cyber-insurance loss ratios',
    cpId: 'CP-01',
  }, findMf(/coinbase.*(exploit|bug|deposit)/i), incs.find(i => /coinbase/i.test(i.title || '')));

  // 8. South Korea Customs Breach — Capital / Cyber-Financial
  pushFlow({
    id: 'FA-KR-CUSTOMS',
    flowType: 'Capital / Cyber-Financial',
    status: 'Compromised',
    title: 'South Korea Customs Suspected AI-Assisted Breach',
    from: [126.98, 37.57],
    to: [121.47, 31.23],
    marketCorollary: 'Northeast Asia customs/trade clearing integrity & AI cyber-defense spend',
    cpId: 'CP-06',
  }, findMf(/customs.*korea|korea.*customs/i), incs.find(i => /customs/i.test(i.title || '')));

  // 9. Critical Minerals / Magnet Export Controls — Trade / Sanctions
  pushFlow({
    id: 'FA-REE-MAGNET',
    flowType: 'Trade / Sanctions',
    status: 'Elevated Risk',
    title: 'Critical Minerals & Rare-Earth Magnet Export Controls',
    from: [116.41, 39.90],
    to: [-118.24, 34.05],
    marketCorollary: 'MP Materials (MP), defense SRM/actuator supply chains, NdFeB/Ga/Ge spot pricing',
    cpId: 'CP-02',
  }, findMf(/magnet|rare earth|mineral truce|gallium|germanium|ndfeb/i));

  // Auto-detect any future synced Monitor Feed row with explicit compromise keywords not covered above
  const coveredRefs = new Set(alerts.map(a => a.rowRef));
  mf.forEach((row, idx) => {
    const ref = `R${11 + idx}`;
    if (coveredRefs.has(ref) || /hormuz|strait of hormuz|red sea|houthi|bab el-mandeb|coinbase|starlink.*ukraine|cuba.*blockade/i.test(row.headline || '')) return;
    const txt = `${row.headline || ''} ${row.signalType || ''}`;
    let flowType = (row.flowType && FLOW_TYPE_META[row.flowType]) ? row.flowType : null;
    if (!flowType) {
      if (/exploit|(?:cyber|data|network|customs|system|security)\s+breach|ransomware|deposit bug|SWIFT|settlement|outage.*bank/i.test(txt)) flowType = 'Capital / Cyber-Financial';
      else if (/blockade|closure|strait.*(closed|attack)|shipping halt|cable cut/i.test(txt)) flowType = 'Energy / Maritime Chokepoint';
      else if (/airspace closed|notam.*ban|reroute.*air/i.test(txt)) flowType = 'Aviation / Airspace';
      else if (/embargo|export ban|sanctions wave|tariff.*shock/i.test(txt)) flowType = 'Trade / Sanctions';
      else if (/satcom.*(outage|jam|throttl)|subsea cable|internet shutdown/i.test(txt)) flowType = 'Comms / Space Infrastructure';
    }
    if (!flowType) return;
    const geo = geocodeText(`${row.region || ''} ${row.headline || ''}`, row.lat, row.lon);
    alerts.push({
      id: `FA-AUTO-${ref}`,
      kind: 'flow_alert',
      flowType,
      status: row.flowStatus || (/compromised|breach|exploit|halt|closed|throttl/i.test(txt) ? 'Compromised' : 'Elevated Risk'),
      title: (row.headline || 'Flow-Compromise Alert').slice(0, 72),
      from: [geo.lon, geo.lat],
      to: [geo.lon + 8, geo.lat + 3.5],
      dtg: row.dtg || row.date || '—',
      ts: parseEventTimestamp(row.dtg, row.date),
      rowRef: ref,
      headline: row.headline || '',
      marketCorollary: row.keyFigures || 'Monitor linked equities, commodities & freight.',
      evidenceGrade: extractEvidenceGrade(row.takeaway),
      sourceLabel: extractSourceLabel(row.source),
      url: extractFirstUrl(row.source),
      targetTab: 'monitor',
      cpId: geo.cpId,
    });
  });

  return alerts;
}
