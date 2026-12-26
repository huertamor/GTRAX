/**
 * GTRAX v2.30 — Read-Only Private Google Apps Script Web App Proxy (13 Tabs, ARC-032)
 *
 * SECURITY & PROVENANCE:
 * - Zero hardcoded private Sheet IDs, Drive IDs, API keys, tokens, or emails.
 * - Configure Script Properties in Apps Script:
 *     Project Settings -> Script Properties:
 *       1. SHEET_ID       = your private Google Sheet ID (from the Sheet URL)
 *       2. SHARED_SECRET  = long random secret string (match GitHub Secret GTRAX_PROXY_KEY)
 * - Strictly READ-ONLY: only calls getDataRange().getDisplayValues().
 * - NEVER writes to any cell and NEVER touches Start Here!B5:D5.
 * - Explicit schema versioning: schemaVersion = "2.30.0" (13-tab consolidated architecture).
 *
 * DEPLOYMENT SETTINGS (Web App):
 * - Execute as: Me
 * - Who has access: Anyone (required so GitHub Actions & browser fetch can reach /exec;
 *   every request is authenticated by the SHARED_SECRET query parameter `key`).
 *
 * ENDPOINTS:
 * - GET ?key=<SHARED_SECRET>                 -> all 13 allowlisted tabs ({ updatedAt, tabCount, sheets })
 * - GET ?key=<SHARED_SECRET>&sheet=<TabName> -> single tab ({ sheet, values })
 * - GET ?key=<SHARED_SECRET>&action=snapshot -> structured v2.30 snapshot payload for GitHub Actions
 */

const ALLOWED_TABS = [
  'Start Here',
  'Weekday Monitor Feed',
  'Nuclear & Strategic Capital',
  'Strategic Scenario Modeling',
  'Country & Regional Intelligence Profiles',
  'Intelligence Archive & Change History',
  'Executive Brief (PDB)',
  'Markets & Budgets',
  'Catalysts & Forecasts',
  'Actors & Influence',
  'Threats & Cyber',
  'Tech, AI & Supply Chain',
  'Sources & OSINT Hub'
];

function getConfig_() {
  const props = PropertiesService.getScriptProperties();
  return {
    sheetId: String(props.getProperty('SHEET_ID') || '').trim(),
    sharedSecret: String(props.getProperty('SHARED_SECRET') || '').trim()
  };
}

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function cleanStr_(val) {
  return val === null || val === undefined ? '' : String(val).trim();
}

function redactPrivateIds_(text) {
  return String(text || '').replace(/\bID:\s*[A-Za-z0-9_-]{25,}/g, 'ID: [redacted]');
}

function firstUrl_(text) {
  const m = String(text || '').match(/https?:\/\/[^\s)>"']+/i);
  return m ? m[0].replace(/[.,;]+$/, '') : '';
}

function findSheet_(ss, tabName) {
  const exact = ss.getSheetByName(tabName);
  if (exact) return exact;
  const norm = function (s) {
    return String(s || '').replace(/[\u00A0\s]+/g, ' ').trim().toLowerCase();
  };
  const target = norm(tabName);
  const sheets = ss.getSheets();
  for (let i = 0; i < sheets.length; i++) {
    if (norm(sheets[i].getName()) === target) return sheets[i];
  }
  const prefix = target.slice(0, Math.min(25, target.length));
  const matches = sheets.filter(function (ws) {
    return norm(ws.getName()).indexOf(prefix) === 0;
  });
  return matches.length === 1 ? matches[0] : null;
}

function readTabRows_(ss, tabName) {
  const ws = findSheet_(ss, tabName);
  return ws ? ws.getDataRange().getDisplayValues() : [];
}

function buildSnapshotPayload_(ss) {
  const nowIso = new Date().toISOString();

  // Tab 2: Weekday Monitor Feed (29 alerts incl. Finland Kh-101, exact A:K order)
  const monitorFeed = [];
  let inFeed = false;
  readTabRows_(ss, 'Weekday Monitor Feed').forEach(function (r) {
    if (cleanStr_(r[0]) === 'Date' && cleanStr_(r[1]).indexOf('DTG') !== -1) {
      inFeed = true;
      return;
    }
    if (!inFeed) return;
    if (!cleanStr_(r[6]) && !cleanStr_(r[4])) return;
    monitorFeed.push({
      date: cleanStr_(r[0]).slice(0, 10),
      dtg: cleanStr_(r[1]),
      section: cleanStr_(r[2]),
      region: cleanStr_(r[3]),
      entity: cleanStr_(r[4]),
      signalType: cleanStr_(r[5]),
      headline: cleanStr_(r[6]),
      keyFigures: cleanStr_(r[7]),
      source: cleanStr_(r[8]),
      takeaway: cleanStr_(r[9]),
      reviewed: String(r[10] || '').toUpperCase() === 'TRUE'
    });
  });

  // Tab 4: Strategic Scenario Modeling (22 scenarios + Conflict Tier / Evidence Grade)
  const scenarios = [];
  let inSc = false;
  readTabRows_(ss, 'Strategic Scenario Modeling').forEach(function (r) {
    const c0 = cleanStr_(r[0]);
    if (c0 === 'Scenario ID') { inSc = true; return; }
    if (!inSc || !/^SC-\d+/i.test(c0)) return;
    scenarios.push({
      id: c0,
      title: cleanStr_(r[1]),
      theater: cleanStr_(r[2]),
      linkedThreats: cleanStr_(r[3]),
      severity: cleanStr_(r[4]),
      probability: cleanStr_(r[5]),
      oddsAnchor: cleanStr_(r[6]),
      trend: cleanStr_(r[7]),
      horizon: cleanStr_(r[8]),
      admiralty: cleanStr_(r[9]),
      primaryLens: cleanStr_(r[10]),
      status: cleanStr_(r[11]),
      deescalation: cleanStr_(r[12]),
      baseline: cleanStr_(r[13]),
      escalation: cleanStr_(r[14]),
      impactedTickers: cleanStr_(r[15]),
      mapTheater: cleanStr_(r[16]),
      xQueryUrl: cleanStr_(r[17]),
      bskyQueryUrl: cleanStr_(r[18]),
      searchTerms: cleanStr_(r[19]),
      telegramRefs: cleanStr_(r[20]),
      conflictTier: cleanStr_(r[21]),
      evidenceGrade: cleanStr_(r[22])
    });
  });

  // Tab 5: Country & Regional Intelligence Profiles (CP-01..CP-36+; Row 6 header: Profile ID | Country / Region | Theater / Bloc | ...)
  const countryProfiles = [];
  let inCp = false;
  readTabRows_(ss, 'Country & Regional Intelligence Profiles').forEach(function (r) {
    const c0 = cleanStr_(r[0]);
    if (/^(Profile ID|Country|Country \/ Region)$/i.test(c0)) { inCp = true; return; }
    if (!/^CP-\d+/i.test(c0)) return;
    if (!inCp && !cleanStr_(r[1])) return;
    countryProfiles.push({
      id: c0,
      country: cleanStr_(r[1]),
      theater: cleanStr_(r[2]),
      stability: cleanStr_(r[3]),
      dib: cleanStr_(r[4]),
      capabilities: cleanStr_(r[5]),
      alliances: cleanStr_(r[6]),
      armsTrade: cleanStr_(r[7]),
      supplyChain: cleanStr_(r[8]),
      cyberSpace: cleanStr_(r[9]),
      energy: cleanStr_(r[10]),
      sanctions: cleanStr_(r[11]),
      flashpoints: cleanStr_(r[12]),
      priorities: cleanStr_(r[13]),
      confidence: cleanStr_(r[14]),
      intelAgencies: cleanStr_(r[15]),
      intelLeadership: cleanStr_(r[16]),
      intelHq: cleanStr_(r[17]),
      intelOversight: cleanStr_(r[18])
    });
  });

  // Tab 6: Intelligence Archive & Change History (ARC-001..ARC-032+; Row 6 header: Record ID | Date Modified (DTG) | ...)
  const archive = [];
  let inArc = false;
  readTabRows_(ss, 'Intelligence Archive & Change History').forEach(function (r) {
    const c0 = cleanStr_(r[0]);
    if (/^(Record ID|Archive ID|Entry ID|Change ID|Rev ID|ID)$/i.test(c0)) { inArc = true; return; }
    if (!/^ARC-\d+/i.test(c0)) return;
    if (!inArc && !cleanStr_(r[1])) return;
    archive.push({
      id: c0,
      dtg: cleanStr_(r[1]),
      tab: cleanStr_(r[2]),
      type: cleanStr_(r[3]),
      before: redactPrivateIds_(cleanStr_(r[4])),
      after: redactPrivateIds_(cleanStr_(r[5])),
      reason: redactPrivateIds_(cleanStr_(r[6])),
      source: redactPrivateIds_(cleanStr_(r[7]))
    });
  });

  // Tab 8: Markets & Budgets (89 rows: 12 Primes + 33 Global/Tech + 14 Adjacent + 30 Budgets)
  const defenseBudgets = [];
  let inBud = false;
  readTabRows_(ss, 'Markets & Budgets').forEach(function (r) {
    const c0 = cleanStr_(r[0]);
    if (c0 === 'Country / Bloc' || c0 === 'Entity / Country') { inBud = true; return; }
    if (!inBud || !c0 || /^Note:|^Total|^SECTION/i.test(c0)) return;
    defenseBudgets.push({
      country: c0,
      region: cleanStr_(r[1]),
      budget: cleanStr_(r[2]),
      gdpPct: cleanStr_(r[3]),
      yoy: cleanStr_(r[4]),
      priority: cleanStr_(r[5]),
      notes: cleanStr_(r[6])
    });
  });

  // Tab 9: Catalysts & Forecasts (40 items: 12 Contracts + 14 DTG Calendar + 14 Forecasts)
  const catalysts = [];
  let inCat = false;
  readTabRows_(ss, 'Catalysts & Forecasts').forEach(function (r) {
    const c0 = cleanStr_(r[0]);
    if (c0.indexOf('DTG (UTC)') !== -1) { inCat = true; return; }
    if (/^SECTION|^Forecast ID|^Date$/i.test(c0)) { inCat = false; return; }
    if (!inCat || !c0) return;
    const srcRaw = cleanStr_(r[6]);
    catalysts.push({
      dtg: c0,
      localPT: cleanStr_(r[1]),
      date: cleanStr_(r[2]),
      event: cleanStr_(r[3]),
      affected: cleanStr_(r[4]),
      volatility: cleanStr_(r[5]),
      sourceText: srcRaw.replace(/\s*\(https?:\/\/[^)]+\)/g, '').trim(),
      sourceUrl: firstUrl_(srcRaw),
      status: cleanStr_(r[7]),
      reviewed: String(r[8] || '').toUpperCase() === 'TRUE'
    });
  });

  // Tab 10: Actors & Influence (276 actors: 212 Power Players w/ ARC-029 splits + 34 Lobbying + 30 Think Tanks)
  const powerPlayers = [];
  let inPP = false;
  readTabRows_(ss, 'Actors & Influence').forEach(function (r) {
    const c0 = cleanStr_(r[0]);
    if (c0 === 'Company' && cleanStr_(r[1]).indexOf('Ticker') !== -1) { inPP = true; return; }
    if (/^SECTION|^Organization|^Think Tank/i.test(c0)) { inPP = false; return; }
    if (!inPP || !c0) return;
    powerPlayers.push({
      company: c0,
      ticker: cleanStr_(r[1]),
      region: cleanStr_(r[2]),
      alignment: cleanStr_(r[3]),
      tier: cleanStr_(r[4]),
      defRev: cleanStr_(r[5]),
      irUrl: cleanStr_(r[6]),
      newsUrl: cleanStr_(r[7]),
      alertNotes: cleanStr_(r[8]),
      subscribed: String(r[9] || '').toUpperCase() === 'TRUE'
    });
  });

  // Tab 11: Threats & Cyber (139 records + 10 CISA items + 6 linked vectors)
  const threats = [];
  const cyberIncidents = [];
  let inTh = false;
  readTabRows_(ss, 'Threats & Cyber').forEach(function (r) {
    const c0 = cleanStr_(r[0]);
    if (c0 === 'Threat ID') { inTh = true; return; }
    if (inTh && /^TH-\d+/i.test(c0)) {
      const ref = cleanStr_(r[10]).replace(/`/g, '').trim();
      threats.push({
        id: c0,
        sector: cleanStr_(r[1]),
        vector: cleanStr_(r[2]),
        probability: cleanStr_(r[3]),
        severity: cleanStr_(r[4]),
        horizon: cleanStr_(r[5]),
        affected: cleanStr_(r[6]),
        indicator: cleanStr_(r[7]),
        mitigation: cleanStr_(r[8]),
        upside: cleanStr_(r[9]),
        reference: ref,
        refUrl: firstUrl_(ref),
        status: cleanStr_(r[11]),
        conflictTier: cleanStr_(r[24]),
        evidenceGrade: cleanStr_(r[25])
      });
    } else if (/^INC-\d{4}-\d+/i.test(c0)) {
      cyberIncidents.push({
        id: c0,
        date: cleanStr_(r[1]),
        title: cleanStr_(r[2]),
        actor: cleanStr_(r[3]),
        target: cleanStr_(r[4]),
        impact: cleanStr_(r[5]),
        status: cleanStr_(r[6]),
        url: firstUrl_(r[7]) || cleanStr_(r[7])
      });
    }
  });

  // Tab 13: Sources & OSINT Hub (485: 248 Global Sources + 237 Unified OSINT incl. 121 Telegram)
  const sources = [];
  readTabRows_(ss, 'Sources & OSINT Hub').forEach(function (r) {
    const region = cleanStr_(r[0]);
    const name = cleanStr_(r[1]);
    const url = cleanStr_(r[3]);
    if (!region || !name || region === 'Region / Pole' || !/^https?:/i.test(url)) return;
    sources.push({
      region: region,
      name: name,
      type: cleanStr_(r[2]),
      url: url,
      frequency: cleanStr_(r[4]),
      lagRisk: cleanStr_(r[5]),
      signals: cleanStr_(r[6])
    });
  });

  return {
    meta: {
      title: 'Global Defense & Cross-Market Intelligence Tracker',
      spreadsheetId: '<YOUR_PRIVATE_SHEET_ID>',
      updatedAt: nowIso,
      snapshotTimestamp: nowIso,
      tabsRead: ALLOWED_TABS.length,
      schemaVersion: '2.30.0',
      modelVersion: 'v2.30',
      versionBadge: '13T // v2.30 // COP',
      sheetTabs: ALLOWED_TABS
    },
    monitorFeed: monitorFeed,
    scenarios: scenarios,
    countryProfiles: countryProfiles,
    archive: archive,
    defenseBudgets: defenseBudgets,
    catalysts: catalysts,
    powerPlayers: powerPlayers,
    threats: threats,
    cyberIncidents: cyberIncidents,
    sources: sources
  };
}

function doGet(e) {
  const params = (e && e.parameter) || {};
  const cfg = getConfig_();

  if (!cfg.sheetId || !cfg.sharedSecret) {
    return jsonResponse({ error: 'Set SHEET_ID and SHARED_SECRET in Apps Script Project Settings -> Script Properties.' });
  }
  if (String(params.key || '') !== cfg.sharedSecret) {
    return jsonResponse({ error: 'Unauthorized' });
  }

  try {
    const ss = SpreadsheetApp.openById(cfg.sheetId);
    const action = cleanStr_(params.action).toLowerCase();

    if (action === 'snapshot') {
      return jsonResponse(buildSnapshotPayload_(ss));
    }

    const reqSheet = cleanStr_(params.sheet);
    if (reqSheet) {
      if (ALLOWED_TABS.indexOf(reqSheet) === -1) {
        return jsonResponse({ error: 'Not allowlisted' });
      }
      const ws = ss.getSheetByName(reqSheet);
      return ws
        ? jsonResponse({ sheet: reqSheet, values: ws.getDataRange().getDisplayValues() })
        : jsonResponse({ error: 'Not found' });
    }

    const sheets = {};
    ALLOWED_TABS.forEach(function (tabName) {
      const ws = ss.getSheetByName(tabName);
      if (ws) sheets[tabName] = ws.getDataRange().getDisplayValues();
    });
    return jsonResponse({
      updatedAt: new Date().toISOString(),
      schemaVersion: '2.30.0',
      modelVersion: 'v2.30',
      tabCount: Object.keys(sheets).length,
      sheets: sheets
    });
  } catch (err) {
    return jsonResponse({ error: 'Read-only proxy error. Verify SHEET_ID and spreadsheet access.' });
  }
}
