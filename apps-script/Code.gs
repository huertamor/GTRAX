/**
 * GTRAX v2.38 — Read-Only Private Google Apps Script Web App Proxy (13 Tabs, ARC-040)
 *
 * SECURITY & PROVENANCE:
 * - Zero hardcoded private Sheet IDs, Drive IDs, API keys, tokens, or emails.
 * - Configure Script Properties in Apps Script:
 *     Project Settings -> Script Properties:
 *       1. SHEET_ID               = your private Google Sheet ID (from the Sheet URL)
 *       2. SHARED_SECRET          = long random secret string (must match GitHub Secret GTRAX_PROXY_KEY)
 *       3. GITHUB_DISPATCH_TOKEN  = (optional) fine-grained GitHub PAT scoped to huertamor/GTRAX
 *                                   with Contents: Read and write (for instant menu-triggered sync)
 *       4. GITHUB_REPO            = (optional) defaults to "huertamor/GTRAX"
 *       5. SEARCH_API_KEY         = (optional) Google Programmable Search API key for action=searchPublic
 *       6. SEARCH_ENGINE_ID       = (optional) Google Programmable Search Engine ID (cx) for action=searchPublic
 *       7. SEARCH_TOKEN           = (optional) dedicated least-privilege token for action=searchPublic only
 * - Strictly READ-ONLY on the spreadsheet: only calls getDataRange().getDisplayValues().
 * - NEVER writes to any cell and NEVER touches Start Here!B5:D5.
 * - Explicit schema versioning: schemaVersion = "2.38.0" (13-tab consolidated architecture).
 *
 * ONE-TIME SECRET ROTATION (SHARED_SECRET / GTRAX_PROXY_KEY):
 *   1. Generate a fresh 32+ char random secret (e.g. `openssl rand -hex 32`).
 *   2. Save it in Apps Script -> Project Settings -> Script Properties -> `SHARED_SECRET`.
 *   3. Save the exact same value in GitHub Repo -> Settings -> Secrets and variables -> Actions -> `GTRAX_PROXY_KEY`.
 *   4. Re-verify `GTRAX_PROXY_URL` matches the deployed Web App `/exec` URL (Deploy -> Manage deployments).
 *   5. Run the "Sync GTRAX Snapshot" workflow once via Actions -> Run workflow to confirm HTTP 200 & clean merge.
 *
 * DEPLOYMENT SETTINGS (Web App):
 * - Execute as: Me
 * - Who has access: Anyone (required so GitHub Actions & browser fetch can reach /exec;
 *   every request is authenticated by the SHARED_SECRET query parameter `key`).
 *
 * ENDPOINTS:
 * - GET ?key=<SHARED_SECRET>                 -> all 13 allowlisted tabs ({ updatedAt, tabCount, sheets })
 * - GET ?key=<SHARED_SECRET>&sheet=<TabName> -> single tab ({ sheet, values })
 * - GET ?key=<SHARED_SECRET>&action=snapshot -> structured v2.38 snapshot payload for GitHub Actions
 * - GET ?key=<SEARCH_TOKEN_OR_SHARED_SECRET>&action=searchPublic&q=<query> -> optional Programmable Search proxy (disabled by default)
 *
 * OPTIONAL INSTANT GITHUB PUBLISH MENU:
 * - Open the Sheet -> menu "GTRAX" -> "Publish Snapshot to GitHub (Instant)"
 * - Fires GitHub `repository_dispatch` (`event_type: "sync-snapshot"`), which triggers
 *   `.github/workflows/sync-snapshot.yml` -> strict validation -> commit -> GitHub Pages deploy.
 */

const ALLOWED_TABS = [
  'Start Here',
  'Weekday Monitor Feed',
  'Nuclear & Strategic Capital',
  'Strategic Scenario Modeling',
  'Country & Regional Intelligence',
  'Intelligence Archive & Change H',
  'Executive Brief (PDB)',
  'Markets & Budgets',
  'Catalysts & Forecasts',
  'Actors & Influence',
  'Threats & Cyber',
  'Tech, AI & Supply Chain',
  'Sources & OSINT Hub'
];

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function getConfig_() {
  const props = PropertiesService.getScriptProperties();
  return {
    sheetId: String(props.getProperty('SHEET_ID') || '').trim(),
    sharedSecret: String(props.getProperty('SHARED_SECRET') || '').trim(),
    searchToken: String(props.getProperty('SEARCH_TOKEN') || '').trim()
  };
}

function cleanStr_(val) {
  return val === null || val === undefined ? '' : String(val).trim();
}

function redactPrivateIds_(text) {
  return String(text || '')
    .replace(/\(ID:\s*[A-Za-z0-9_-]{25,}\)/g, '(ID: [redacted])')
    .replace(/https?:\/\/docs\.google\.com\/spreadsheets\/d\/[A-Za-z0-9_-]{20,}[^\s)"]*/gi, '[redacted-sheet-url]')
    .replace(/[a-zA-Z0-9._%+-]+@gmail\.com/gi, '[redacted-email]');
}

function firstUrl_(text) {
  const m = String(text || '').match(/https?:\/\/[^\s)>"']+/i);
  return m ? m[0].replace(/[.,;]+$/, '') : '';
}

function findSheet_(ss, tabName) {
  var exact = ss.getSheetByName(tabName);
  if (exact) return exact;
  var want = cleanStr_(tabName).toLowerCase();
  var sheets = ss.getSheets();
  for (var i = 0; i < sheets.length; i++) {
    var nm = cleanStr_(sheets[i].getName()).toLowerCase();
    if (nm === want || nm.indexOf(want) === 0 || want.indexOf(nm) === 0) return sheets[i];
  }
  if (want.indexOf('country') !== -1 && want.indexOf('regional') !== -1) {
    for (var j = 0; j < sheets.length; j++) {
      var cn = cleanStr_(sheets[j].getName()).toLowerCase();
      if (cn.indexOf('country') !== -1 && (cn.indexOf('regional') !== -1 || cn.indexOf('intel') !== -1 || cn.indexOf('profile') !== -1)) return sheets[j];
    }
  }
  if (want.indexOf('archive') !== -1) {
    for (var k = 0; k < sheets.length; k++) {
      var an = cleanStr_(sheets[k].getName()).toLowerCase();
      if (an.indexOf('archive') !== -1 && (an.indexOf('change') !== -1 || an.indexOf('history') !== -1 || an.indexOf('log') !== -1 || an.indexOf('intel') !== -1)) return sheets[k];
    }
  }
  return null;
}

function readTabRows_(ss, tabName) {
  const ws = findSheet_(ss, tabName);
  return ws ? ws.getDataRange().getDisplayValues() : [];
}

function findIdCol_(r, regex, maxCol) {
  var limit = Math.min(r.length, (maxCol || 2) + 1);
  for (var i = 0; i < limit; i++) {
    if (regex.test(cleanStr_(r[i]))) return i;
  }
  return -1;
}

function buildSnapshotPayload_(ss) {
  const nowIso = new Date().toISOString();

  // Tab 2: Weekday Monitor Feed (31 alerts incl. R39 Finland, R40 Hormuz, R41 Cuba)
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

  // Tab 4: Strategic Scenario Modeling (23 scenarios incl. SC-23 Cuba)
  const scenarios = [];
  readTabRows_(ss, 'Strategic Scenario Modeling').forEach(function (r) {
    const c0 = cleanStr_(r[0]);
    if (!/^SC-\d+/i.test(c0)) return;
    scenarios.push({
      id: c0,
      title: cleanStr_(r[1]),
      region: cleanStr_(r[2]),
      linkedVectors: cleanStr_(r[3]),
      severityLabel: cleanStr_(r[4]),
      probability: cleanStr_(r[5]),
      marketOdds: cleanStr_(r[6]),
      trend: cleanStr_(r[7]),
      horizon: cleanStr_(r[8]),
      confidence: cleanStr_(r[9]),
      primaryLens: cleanStr_(r[10]),
      status: cleanStr_(r[11]),
      deescalation: cleanStr_(r[12]),
      baseline: cleanStr_(r[13]),
      escalation: cleanStr_(r[14]),
      tickers: cleanStr_(r[15]),
      mapTheater: cleanStr_(r[16]),
      xUrl: cleanStr_(r[17]),
      bskyUrl: cleanStr_(r[18]),
      newsTerms: cleanStr_(r[19]),
      hubRefs: cleanStr_(r[20]),
      conflictTier: cleanStr_(r[21]),
      evidenceGrade: cleanStr_(r[22])
    });
  });

  // Tab 5: Country & Regional Intelligence (CP-01..CP-55+; resilient to Col A/B offset & >31-char tab names)
  const countryProfiles = [];
  readTabRows_(ss, 'Country & Regional Intelligence').forEach(function (r) {
    const off = findIdCol_(r, /^CP-\d+/i, 2);
    if (off === -1) return;
    countryProfiles.push({
      id: cleanStr_(r[off]),
      country: cleanStr_(r[off + 1]),
      theater: cleanStr_(r[off + 2]),
      stability: cleanStr_(r[off + 3]),
      dib: cleanStr_(r[off + 4]),
      capabilities: cleanStr_(r[off + 5]),
      alliances: cleanStr_(r[off + 6]),
      armsTrade: cleanStr_(r[off + 7]),
      supplyChain: cleanStr_(r[off + 8]),
      cyberSpace: cleanStr_(r[off + 9]),
      energy: cleanStr_(r[off + 10]),
      sanctions: cleanStr_(r[off + 11]),
      flashpoints: cleanStr_(r[off + 12]),
      priorities: cleanStr_(r[off + 13]),
      confidence: cleanStr_(r[off + 14]),
      intelAgencies: cleanStr_(r[off + 15]),
      intelLeadership: cleanStr_(r[off + 16]),
      intelHq: cleanStr_(r[off + 17]),
      intelOversight: cleanStr_(r[off + 18])
    });
  });

  // Tab 6: Intelligence Archive & Change History (ARC-001..ARC-039+; resilient to Col A/B offset & >31-char tab names)
  const archive = [];
  readTabRows_(ss, 'Intelligence Archive & Change H').forEach(function (r) {
    const off = findIdCol_(r, /^ARC-\d+/i, 2);
    if (off === -1) return;
    archive.push({
      id: cleanStr_(r[off]),
      dtg: cleanStr_(r[off + 1]),
      tab: cleanStr_(r[off + 2]),
      type: cleanStr_(r[off + 3]),
      before: redactPrivateIds_(cleanStr_(r[off + 4])),
      after: redactPrivateIds_(cleanStr_(r[off + 5])),
      reason: redactPrivateIds_(cleanStr_(r[off + 6])),
      source: redactPrivateIds_(cleanStr_(r[off + 7]))
    });
  });

  // Tab 8: Markets & Budgets (30 Defense Budgets + optional 37-state Factbook Macro Baselines table)
  const defenseBudgets = [];
  const macroBaselines = [];
  let factbookMacroNote = '';
  let budSection = '';
  const seenBudCountries = {};
  readTabRows_(ss, 'Markets & Budgets').forEach(function (r) {
    const c0 = cleanStr_(r[0]);
    const c1 = cleanStr_(r[1]);
    if (!c0) return;
    if (/^Source\s*&|^Source:/i.test(c0)) {
      if (!factbookMacroNote) factbookMacroNote = c0;
      budSection = '';
      return;
    }
    if (/^SECTION/i.test(c0)) { budSection = ''; return; }
    if (c0 === 'Country / Bloc' || c0 === 'Entity / Country') { budSection = 'budgets'; return; }
    if (c0 === 'Country' && /FIPS|ISO|Code/i.test(c1)) { budSection = 'macro'; return; }
    if (c0 === 'Country' && !budSection) { budSection = 'budgets'; return; }
    if (/^Note:|^Total/i.test(c0) || c0.length > 65) return;
    if (budSection === 'macro' || (/^[A-Z]{2}$/.test(c1) && /\b(?:trillion|billion|million)\b/i.test(cleanStr_(r[2])))) {
      macroBaselines.push({
        country: c0,
        fips: c1,
        gdpPpp: cleanStr_(r[2]),
        realGrowth: cleanStr_(r[3]),
        inflation: cleanStr_(r[4]),
        debtPctGdp: cleanStr_(r[5]),
        currentAccount: cleanStr_(r[6])
      });
      return;
    }
    if (budSection !== 'budgets') return;
    const ck = c0.toLowerCase();
    if (seenBudCountries[ck]) return;
    seenBudCountries[ck] = true;
    defenseBudgets.push({
      country: c0,
      region: c1,
      budget: cleanStr_(r[2]),
      gdpPct: cleanStr_(r[3]),
      yoy: cleanStr_(r[4]),
      priority: cleanStr_(r[5]),
      notes: cleanStr_(r[6])
    });
  });

  // Tab 9: Catalysts & Forecasts (40 items incl. 14 DTG Calendar rows)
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

  // Tab 11: Threats & Cyber (141 records incl. 10 2026 Incidents INC-2026-01..10)
  const threats = [];
  const seenThreats = {};
  const cyberIncidents = [];
  let inTh = false;
  readTabRows_(ss, 'Threats & Cyber').forEach(function (r) {
    const c0 = cleanStr_(r[0]);
    if (c0 === 'Threat ID') { inTh = true; return; }
    if (inTh && /^TH-\d+/i.test(c0) && !seenThreats[c0.toUpperCase()]) {
      seenThreats[c0.toUpperCase()] = true;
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
        sectors: cleanStr_(r[3]),
        actor: cleanStr_(r[4]),
        conflictTier: cleanStr_(r[5]),
        evidenceGrade: cleanStr_(r[6]),
        url: firstUrl_(r[7]) || cleanStr_(r[7])
      });
    }
  });

  // Tab 13: Sources & OSINT Hub (Global Sources + Unified OSINT incl. OS-*, BP-*, TG-*)
  const sources = [];
  const unifiedHub = [];
  readTabRows_(ss, 'Sources & OSINT Hub').forEach(function (r) {
    const c0 = cleanStr_(r[0]);
    const c1 = cleanStr_(r[1]);
    // Unified OSINT entries (OS-*, BP-*, TG-*) may sit in col A or col B
    const hubOff = findIdCol_(r, /^(OS|BP|TG)-\d+/i, 1);
    if (hubOff !== -1) {
      unifiedHub.push({
        id: cleanStr_(r[hubOff]),
        name: cleanStr_(r[hubOff + 1]),
        sourceGroup: cleanStr_(r[hubOff + 2]),
        domain: cleanStr_(r[hubOff + 3]),
        coveredDomains: cleanStr_(r[hubOff + 4]),
        sphere: cleanStr_(r[hubOff + 5]),
        channelType: cleanStr_(r[hubOff + 6]),
        platform: cleanStr_(r[hubOff + 7]),
        discipline: cleanStr_(r[hubOff + 8]),
        region: cleanStr_(r[hubOff + 9]),
        accessTier: cleanStr_(r[hubOff + 10]),
        verification: cleanStr_(r[hubOff + 11]),
        biasTier: cleanStr_(r[hubOff + 12]),
        url: firstUrl_(r[hubOff + 13]) || cleanStr_(r[hubOff + 13]),
        notes: cleanStr_(r[hubOff + 14]),
        reliability: cleanStr_(r[hubOff + 15]),
        credibility: cleanStr_(r[hubOff + 16])
      });
      return;
    }
    const url = firstUrl_(r[3]) || cleanStr_(r[3]);
    if (c0 && c1 && c0 !== 'Region / Pole' && /^https?:/i.test(url)) {
      sources.push({
        region: c0,
        name: c1,
        type: cleanStr_(r[2]),
        url: url,
        frequency: cleanStr_(r[4]),
        lagRisk: cleanStr_(r[5]),
        signals: cleanStr_(r[6])
      });
    }
  });


  // Tab 7: Executive Brief (PDB) — metadata, delta, BLUF, Administration Principals, domains, COAs, watchlist
  const pdbRows = readTabRows_(ss, 'Executive Brief (PDB)');
  const pdbMeta = {};
  const pdbDelta = [];
  const pdbBluf = [];
  const adminPrincipals = [];
  const pdbDomains = [];
  const pdbCoas = [];
  const pdbWatchlist = [];
  if (pdbRows.length > 6) {
    pdbMeta.disclaimer = cleanStr_(pdbRows[0][0]);
    pdbMeta.headline = cleanStr_(pdbRows[1][0]);
    pdbMeta.livingBanner = cleanStr_(pdbRows[2][0]);
    pdbMeta.editionId = cleanStr_(pdbRows[6][0]);
    pdbMeta.dtg = cleanStr_(pdbRows[6][1]);
    pdbMeta.audience = cleanStr_(pdbRows[6][2]);
    pdbMeta.priorityLevel = cleanStr_(pdbRows[6][4]);
    pdbMeta.openCriticalCatalysts = cleanStr_(pdbRows[6][5]);
    pdbMeta.openForecasts = cleanStr_(pdbRows[6][6]);
  }
  let pdbSec = '';
  pdbRows.forEach(function (r) {
    const c0 = cleanStr_(r[0]);
    if (!c0) return;
    if (c0.indexOf('PRIOR EDITION DELTA') === 0) { pdbSec = 'delta'; return; }
    if (c0.indexOf('SECTION 1 — BLUF') === 0) { pdbSec = 'bluf'; return; }
    if (c0.indexOf('SECTION 2 — ADMINISTRATION PRINCIPALS') === 0) { pdbSec = 'principals'; return; }
    if (c0.indexOf('SECTION 3 — DOMAIN BRIEFS') === 0) { pdbSec = 'domains'; return; }
    if (c0.indexOf('SECTION 4 — EXECUTIVE DECISION MATRIX') === 0) { pdbSec = 'coas'; return; }
    if (c0.indexOf('SECTION 5 — 24–72H') === 0) { pdbSec = 'watch'; return; }
    if (/^(Prior Edition Ref|Priority|Principal \/ Role|Domain|Issue \/ Priority|DTG \(UTC\)|BLUF Summary|Watchlist Summary)$/.test(c0)) return;
    if (pdbSec === 'delta') pdbDelta.push({ priorRef: c0, item: cleanStr_(r[1]), disposition: cleanStr_(r[2]), priorAssessment: cleanStr_(r[3]), updatedPicture: cleanStr_(r[4]), reason: cleanStr_(r[5]), dtgUpdated: cleanStr_(r[6]) });
    else if (pdbSec === 'bluf') pdbBluf.push({ priority: c0, headline: cleanStr_(r[1]), domain: cleanStr_(r[2]), impact: cleanStr_(r[3]), confidence: cleanStr_(r[4]), sourceRef: cleanStr_(r[5]), dtg: cleanStr_(r[6]) });
    else if (pdbSec === 'principals') adminPrincipals.push({ principal: c0, dateCategory: cleanStr_(r[1]), observation: cleanStr_(r[2]), source: cleanStr_(r[4]), evidenceGrade: cleanStr_(r[6]) });
    else if (pdbSec === 'domains') pdbDomains.push({ domain: c0, posture: cleanStr_(r[1]), metrics: cleanStr_(r[3]), trigger: cleanStr_(r[4]), conflictEvidence: cleanStr_(r[5]), sourceTab: cleanStr_(r[6]) });
    else if (pdbSec === 'coas') pdbCoas.push({ issue: c0, recommended: cleanStr_(r[1]), optionA: cleanStr_(r[2]), optionB: cleanStr_(r[3]), optionC: cleanStr_(r[4]), deadline: cleanStr_(r[5]), stakeholder: cleanStr_(r[6]) });
    else if (pdbSec === 'watch') pdbWatchlist.push({ dtg: c0, localTime: cleanStr_(r[1]), event: cleanStr_(r[2]), tickers: cleanStr_(r[3]), signalType: cleanStr_(r[4]), status: cleanStr_(r[5]), source: cleanStr_(r[6]) });
  });

  return {
    meta: {
      title: 'Global Defense & Cross-Market Intelligence Tracker',
      spreadsheetId: '<YOUR_PRIVATE_SHEET_ID>',
      updatedAt: nowIso,
      snapshotTimestamp: nowIso,
      schemaVersion: '2.38.0',
      modelVersion: 'v2.38',
      versionBadge: '13T // v2.38 // COP',
      tabsRead: ALLOWED_TABS.length,
      sheetTabs: ALLOWED_TABS,
      factbookMacroNote: factbookMacroNote
    },
    monitorFeed: enrichGeoIntel_(monitorFeed),
    scenarios: scenarios,
    countryProfiles: countryProfiles,
    archive: archive,
    defenseBudgets: defenseBudgets,
    macroBaselines: macroBaselines,
    catalysts: catalysts,
    powerPlayers: powerPlayers,
    threats: threats,
    cyberIncidents: enrichGeoIntel_(cyberIncidents),
    sources: sources,
    unifiedHub: unifiedHub,
    pdbMeta: pdbMeta,
    pdbDelta: pdbDelta,
    pdbBluf: pdbBluf,
    adminPrincipals: adminPrincipals,
    pdbDomains: pdbDomains,
    pdbCoas: pdbCoas,
    pdbWatchlist: pdbWatchlist,
    innovationPortfolio: (function () {
      try {
        const items = [];
        readTabRows_(ss, 'Tech, AI & Supply Chain').forEach(function (r) {
          const id = cleanStr_(r[0]);
          if (!/^INN-\d+/i.test(id)) return;
          const posture = cleanStr_(r[9]);
          const postureTags = [];
          const pl = posture.toLowerCase();
          if (pl.indexOf('off') !== -1) postureTags.push('OFFENSIVE');
          if (pl.indexOf('def') !== -1) postureTags.push('DEFENSIVE');
          if (pl.indexOf('dual') !== -1 || !postureTags.length) postureTags.push('DUAL-USE');
          const scRaw = cleanStr_(r[6]);
          items.push({
            innId: id.toUpperCase(),
            name: cleanStr_(r[1]),
            domain: cleanStr_(r[10]) || cleanStr_(r[2]),
            countryCode: cleanStr_(r[2]),
            project: cleanStr_(r[3]),
            stage: cleanStr_(r[4]),
            timeline: cleanStr_(r[5]),
            linkedScenarios: scRaw ? scRaw.split(/[,;\s]+/).filter(Boolean) : [],
            portalUrl: cleanStr_(r[7]),
            evidenceGrade: cleanStr_(r[8]) || 'Documented',
            posture: posture || 'Dual-Use',
            postureTags: postureTags,
            briefDescription: cleanStr_(r[11]),
            sourceUrl: cleanStr_(r[12]) || cleanStr_(r[7]),
            lastUpdated: nowIso
          });
        });
        return items;
      } catch (e) {
        return [];
      }
    })()
  };
}

function doGet(e) {
  const params = (e && e.parameter) || {};
  const cfg = getConfig_();
  const action = cleanStr_(params.action).toLowerCase();
  const reqKey = String(params.key || '');

  // Fast-path for action=searchPublic: does not open the private Sheet,
  // and accepts either dedicated SEARCH_TOKEN (recommended) or SHARED_SECRET.
  if (action === 'searchpublic') {
    const validKeys = [cfg.searchToken, cfg.sharedSecret].filter(Boolean);
    if (!validKeys.length) {
      return jsonResponse({ results: [], error: 'Set SEARCH_TOKEN (or SHARED_SECRET) in Apps Script Project Settings -> Script Properties.' });
    }
    if (validKeys.indexOf(reqKey) === -1) {
      return jsonResponse({ results: [], error: 'Unauthorized' });
    }
    return jsonResponse(searchPublicWeb_(cleanStr_(params.q || params.query)));
  }

  // Fast-path for action=adsbPoint: public ADS-B proxy (never opens the private Sheet).
  // Enabled by default unless Script Property ADSB_PROXY_ENABLED is explicitly set to 'false'.
  // Rejects invalid keys when a key is supplied; accepts SEARCH_TOKEN or SHARED_SECRET.
  if (action === 'adsbpoint') {
    const validKeys = [cfg.searchToken, cfg.sharedSecret].filter(Boolean);
    if (validKeys.length && reqKey && validKeys.indexOf(reqKey) === -1) {
      return jsonResponse({ ac: [], error: 'Unauthorized' });
    }
    return jsonResponse(fetchAdsbPoint_(params));
  }

  // Fast-path for action=adsbMil: public military ADS-B feed (never opens the private Sheet).
  if (action === 'adsbmil') {
    const validKeys = [cfg.searchToken, cfg.sharedSecret].filter(Boolean);
    if (validKeys.length && reqKey && validKeys.indexOf(reqKey) === -1) {
      return jsonResponse({ ac: [], error: 'Unauthorized' });
    }
    return jsonResponse(fetchAdsbMil_());
  }

  // Fast-path for action=aisVessels: public Open Waters AIS proxy fallback (never opens the private Sheet).
  if (action === 'aisvessels') {
    const validKeys = [cfg.searchToken, cfg.sharedSecret].filter(Boolean);
    if (validKeys.length && reqKey && validKeys.indexOf(reqKey) === -1) {
      return jsonResponse({ type: 'FeatureCollection', features: [], error: 'Unauthorized' });
    }
    return fetchAisVessels_(params);
  }

  if (!cfg.sheetId || !cfg.sharedSecret) {
    return jsonResponse({ error: 'Set SHEET_ID and SHARED_SECRET in Apps Script Project Settings -> Script Properties.' });
  }
  if (reqKey !== cfg.sharedSecret) {
    return jsonResponse({ error: 'Unauthorized' });
  }

  try {
    const ss = SpreadsheetApp.openById(cfg.sheetId);

    if (action === 'snapshot') {
      return jsonResponse(buildSnapshotPayload_(ss));
    }

    const reqSheet = cleanStr_(params.sheet);
    if (reqSheet) {
      if (ALLOWED_TABS.indexOf(reqSheet) === -1) {
        return jsonResponse({ error: 'Not allowlisted' });
      }
      const ws = findSheet_(ss, reqSheet);
      return ws
        ? jsonResponse({ sheet: reqSheet, values: ws.getDataRange().getDisplayValues() })
        : jsonResponse({ error: 'Not found' });
    }

    const sheets = {};
    ALLOWED_TABS.forEach(function (tabName) {
      const ws = findSheet_(ss, tabName);
      if (ws) sheets[tabName] = ws.getDataRange().getDisplayValues();
    });
    return jsonResponse({
      updatedAt: new Date().toISOString(),
      schemaVersion: '2.38.0',
      modelVersion: 'v2.38',
      versionBadge: '13T // v2.38 // COP',
      tabCount: Object.keys(sheets).length,
      sheets: sheets
    });
  } catch (err) {
    return jsonResponse({ error: String((err && err.message) || err || 'Unknown read-only proxy error') });
  }
}

// GTRAX v2.35 — Deterministic event domain & flow-compromise enrichment on sync
function enrichGeoIntel_(rows) {
  return (rows || []).map(function(row) {
    var txt = [row.signalType || '', row.headline || '', row.entity || '', row.takeaway || '', row.title || '', row.sectors || ''].join(' ').toLowerCase();
    var domain = 'Policy / Sanctions';
    if (/coinbase|cyber|ransomware|apt|cve-|breach|hack|exploit|deposit|anacron|malware|phish|ddos|ics|scada|typhoon|customs/.test(txt)) domain = 'Cyber / Financial';
    else if (/starlink|satellite|space|launch|orbit|gps|jamming|ballistic|icbm|nuclear|sentinel/.test(txt)) domain = 'Space / Strategic';
    else if (/kh-101|faa|notam|tanker|airspace|reroute|jet|fighter|airlift|c-130|c-17|aviation|flight/.test(txt)) domain = 'Airspace';
    else if (/hormuz|red sea|maritime|naval|ship|vessel|uss |hershel|blockade|strait|port|subsea|cable|suez|panama/.test(txt)) domain = 'Maritime';
    else if (/strike|troop|missile|drone|uas|artillery|kinetic|combat|military|mobilization|surge|air defense|raid/.test(txt)) domain = 'Kinetic / Military';
    row.eventDomain = row.eventDomain || domain;
    if (/exploit|breach|ransomware|deposit bug|settlement|customs/.test(txt)) { row.flowType = row.flowType || 'Capital / Cyber-Financial'; row.flowStatus = row.flowStatus || 'Compromised'; }
    else if (/hormuz|red sea|houthi|bab el-mandeb|suez|blockade|shipping halt/.test(txt)) { row.flowType = row.flowType || 'Energy / Maritime Chokepoint'; row.flowStatus = row.flowStatus || 'Elevated Risk'; }
    else if (/airspace|faa|notam|kh-101|tanker.*florida|reroute/.test(txt)) { row.flowType = row.flowType || 'Aviation / Airspace'; row.flowStatus = row.flowStatus || 'Elevated Risk'; }
    else if (/embargo|export ban|magnet|rare earth|sanctions wave|mineral truce/.test(txt)) { row.flowType = row.flowType || 'Trade / Sanctions'; row.flowStatus = row.flowStatus || 'Elevated Risk'; }
    else if (/starlink|satcom|throttl|subsea cable|gps jamming/.test(txt)) { row.flowType = row.flowType || 'Comms / Space Infrastructure'; row.flowStatus = row.flowStatus || 'Compromised'; }
    return row;
  });
}

// Optional Sheet Menu: instant trigger for `.github/workflows/sync-snapshot.yml` via repository_dispatch.
// Requires Script Property `GITHUB_DISPATCH_TOKEN` (fine-grained PAT with Contents: Read and write on huertamor/GTRAX).
function onOpen() {
  try {
    SpreadsheetApp.getUi()
      .createMenu('GTRAX')
      .addItem('Publish Snapshot to GitHub (Instant)', 'triggerGitHubSync')
      .addItem('Show Web App /exec URL', 'printExecUrl')
      .addToUi();
  } catch (err) {
    // Headless / Web App context without UI — ignore safely
  }
}

function printExecUrl() {
  var url = ScriptApp.getService().getUrl() || '(Not yet deployed — click Deploy -> New deployment -> Web app)';
  Logger.log('GTRAX Web App /exec URL: ' + url);
  try {
    SpreadsheetApp.getUi().alert('GTRAX Web App /exec URL:\n\n' + url);
  } catch (err) {
    // Editor execution log context without Sheet UI
  }
  return url;
}

function triggerGitHubSync() {
  const props = PropertiesService.getScriptProperties();
  const token = String(props.getProperty('GITHUB_DISPATCH_TOKEN') || '').trim();
  const repo = String(props.getProperty('GITHUB_REPO') || 'huertamor/GTRAX').trim();
  if (!token) {
    throw new Error('Set GITHUB_DISPATCH_TOKEN in Project Settings -> Script Properties first.');
  }
  const url = 'https://api.github.com/repos/' + repo + '/dispatches';
  const resp = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    headers: {
      Authorization: 'Bearer ' + token,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    },
    payload: JSON.stringify({ event_type: 'sync-snapshot' }),
    muteHttpExceptions: true
  });
  const code = resp.getResponseCode();
  if (code !== 204) {
    throw new Error('GitHub repository_dispatch failed (HTTP ' + code + '): ' + resp.getContentText().slice(0, 200));
  }
  try {
    SpreadsheetApp.getUi().alert('GTRAX snapshot sync triggered on GitHub Actions (' + repo + ').');
  } catch (err) {
    // Non-UI invocation
  }
  return { ok: true, status: code, repo: repo };
}

// GTRAX v2.38 — Optional disabled-by-default server-side public search proxy
// Requires Script Properties: SEARCH_API_KEY and SEARCH_ENGINE_ID
// (Google Programmable Search JSON API). Zero hardcoded keys.
function searchPublicWeb_(query) {
  var q = cleanStr_(query);
  if (!q) {
    return { results: [], error: 'Missing query parameter (?q=...).' };
  }
  var props = PropertiesService.getScriptProperties();
  var apiKey = cleanStr_(props.getProperty('SEARCH_API_KEY'));
  var cx = cleanStr_(props.getProperty('SEARCH_ENGINE_ID'));
  if (!apiKey || !cx) {
    return {
      results: [],
      configured: false,
      error: 'Search proxy disabled: set SEARCH_API_KEY and SEARCH_ENGINE_ID in Apps Script Project Settings -> Script Properties.'
    };
  }
  try {
    var url = 'https://www.googleapis.com/customsearch/v1?key=' +
      encodeURIComponent(apiKey) +
      '&cx=' + encodeURIComponent(cx) +
      '&num=8&q=' + encodeURIComponent(q);
    var resp = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
    var code = resp.getResponseCode();
    var bodyText = resp.getContentText() || '{}';
    var payload = {};
    try {
      payload = JSON.parse(bodyText);
    } catch (_) {
      payload = {};
    }
    if (code < 200 || code >= 300) {
      var detail = payload && payload.error && payload.error.message
        ? ' — ' + cleanStr_(payload.error.message)
        : '';
      return { results: [], configured: true, error: 'Upstream search returned HTTP ' + code + detail };
    }
    var items = Array.isArray(payload.items) ? payload.items : [];
    var results = items.map(function(item) {
      return {
        title: cleanStr_(item.title),
        url: cleanStr_(item.link),
        snippet: cleanStr_(item.snippet),
        source: cleanStr_(item.displayLink || 'Programmable Search')
      };
    });
    return { results: results, configured: true };
  } catch (err) {
    return { results: [], error: String((err && err.message) || err || 'Search proxy error') };
  }
}

// GTRAX v2.53 — Server-side public ADS-B proxy (action=adsbPoint / action=adsbMil)
// Enabled by default (set Script Property ADSB_PROXY_ENABLED = 'false' to disable).
// Zero hardcoded keys, zero private Sheet reads, compact trimmed records for fast 15s caching.
function isAdsbProxyDisabled_() {
  return cleanStr_(PropertiesService.getScriptProperties().getProperty('ADSB_PROXY_ENABLED')).toLowerCase() === 'false';
}

function trimAdsbRecord_(a) {
  return {
    hex: a.hex || '',
    flight: a.flight || '',
    r: a.r || '',
    t: a.t || '',
    desc: a.desc || '',
    ownOp: a.ownOp || '',
    lat: a.lat,
    lon: a.lon,
    alt_baro: a.alt_baro !== undefined ? a.alt_baro : a.alt_geom,
    gs: a.gs,
    track: a.track !== undefined ? a.track : a.nav_heading,
    squawk: a.squawk || '',
    dbFlags: a.dbFlags || 0
  };
}

function fetchAdsbPoint_(params) {
  if (isAdsbProxyDisabled_()) {
    return {
      ac: [],
      configured: false,
      error: 'ADS-B proxy disabled: remove ADSB_PROXY_ENABLED=false (or set to true) in Apps Script Script Properties.'
    };
  }
  var lat = Number(params.lat);
  var lon = Number(params.lon);
  var dist = Math.min(250, Math.max(5, Math.round(Number(params.dist) || 25)));
  if (!isFinite(lat) || lat < -90 || lat > 90 || !isFinite(lon) || lon < -180 || lon > 180) {
    return { ac: [], error: 'Invalid lat/lon parameters.' };
  }
  var cache = CacheService.getScriptCache();
  var cacheKey = 'adsb2_' + lat.toFixed(1) + '_' + lon.toFixed(1) + '_' + dist;
  try {
    var cachedStr = cache.get(cacheKey);
    if (cachedStr) {
      var cachedObj = JSON.parse(cachedStr);
      cachedObj.cached = true;
      return cachedObj;
    }
  } catch (_) {}

  var latStr = encodeURIComponent(lat.toFixed(4));
  var lonStr = encodeURIComponent(lon.toFixed(4));
  var distStr = encodeURIComponent(dist);
  var endpoints = [
    { name: 'opendata.adsb.fi', kind: 'v2', url: 'https://opendata.adsb.fi/api/v2/lat/' + latStr + '/lon/' + lonStr + '/dist/' + distStr },
    { name: 'api.adsb.lol', kind: 'v2', url: 'https://api.adsb.lol/v2/lat/' + latStr + '/lon/' + lonStr + '/dist/' + distStr }
  ];

  // OpenSky bounding-box fallback (clamped to ~6° box to stay within anonymous rate/area limits)
  var dLat = Math.min(4.2, Math.max(0.25, dist / 60));
  var cosLat = Math.max(0.25, Math.cos(lat * Math.PI / 180));
  var dLon = Math.min(5.0, Math.max(0.25, dist / (60 * cosLat)));
  var lamin = Math.max(-90, lat - dLat).toFixed(3);
  var lamax = Math.min(90, lat + dLat).toFixed(3);
  var lomin = Math.max(-180, lon - dLon).toFixed(3);
  var lomax = Math.min(180, lon + dLon).toFixed(3);
  endpoints.push({
    name: 'opensky-network.org',
    kind: 'opensky',
    url: 'https://opensky-network.org/api/states/all?lamin=' + lamin + '&lomin=' + lomin + '&lamax=' + lamax + '&lomax=' + lomax
  });

  var lastErr = 'No upstream ADS-B provider responded.';
  for (var i = 0; i < endpoints.length; i++) {
    try {
      var resp = UrlFetchApp.fetch(endpoints[i].url, {
        muteHttpExceptions: true,
        headers: { 'User-Agent': 'GTRAX-OSINT/2.53' }
      });
      var code = resp.getResponseCode();
      if (code >= 200 && code < 300) {
        var payload = JSON.parse(resp.getContentText() || '{}');
        var rawList = [];
        if (endpoints[i].kind === 'opensky') {
          var states = Array.isArray(payload.states) ? payload.states : [];
          for (var s = 0; s < states.length; s++) {
            var sv = states[s];
            if (!sv || sv[5] === null || sv[6] === null) continue;
            rawList.push({
              hex: String(sv[0] || '').trim(),
              flight: String(sv[1] || '').trim(),
              r: '',
              t: '',
              desc: sv[2] ? String(sv[2]) : '',
              ownOp: '',
              lon: Number(sv[5]),
              lat: Number(sv[6]),
              alt_baro: sv[8] ? 'ground' : (sv[7] !== null && isFinite(sv[7]) ? Math.round(Number(sv[7]) * 3.28084) : null),
              gs: sv[9] !== null && isFinite(sv[9]) ? Math.round(Number(sv[9]) * 1.94384) : null,
              track: sv[10] !== null && isFinite(sv[10]) ? Math.round(Number(sv[10])) : null,
              squawk: sv[14] ? String(sv[14]).trim() : '',
              dbFlags: 0
            });
          }
        } else {
          var acArr = Array.isArray(payload.ac) ? payload.ac : (Array.isArray(payload.aircraft) ? payload.aircraft : []);
          for (var j = 0; j < acArr.length; j++) {
            if (acArr[j] && isFinite(Number(acArr[j].lat)) && isFinite(Number(acArr[j].lon))) {
              rawList.push(trimAdsbRecord_(acArr[j]));
            }
          }
        }
        // Keep priority (squawk/mil) first and cap at 450 to stay fast & cacheable (<95KB)
        rawList.sort(function (a, b) {
          var aSq = (a.squawk === '7500' || a.squawk === '7600' || a.squawk === '7700') ? 1 : 0;
          var bSq = (b.squawk === '7500' || b.squawk === '7600' || b.squawk === '7700') ? 1 : 0;
          if (aSq !== bSq) return bSq - aSq;
          var aMil = (Number(a.dbFlags) & 1) ? 1 : 0;
          var bMil = (Number(b.dbFlags) & 1) ? 1 : 0;
          return bMil - aMil;
        });
        var trimmed = rawList.slice(0, 450);
        var result = { ac: trimmed, totalAvailable: rawList.length, configured: true, provider: endpoints[i].name };
        try {
          var serialized = JSON.stringify(result);
          if (serialized.length < 95000) cache.put(cacheKey, serialized, 15);
        } catch (_) {}
        return result;
      }
      lastErr = endpoints[i].name + ' returned HTTP ' + code;
    } catch (err) {
      lastErr = endpoints[i].name + ': ' + String((err && err.message) || err || 'fetch error');
    }
  }
  return { ac: [], configured: true, error: 'Upstream ADS-B error (' + lastErr + ').' };
}

function fetchAdsbMil_() {
  if (isAdsbProxyDisabled_()) {
    return { ac: [], configured: false, error: 'ADS-B proxy disabled in Script Properties.' };
  }
  var cache = CacheService.getScriptCache();
  var cacheKey = 'adsb_mil_v1';
  try {
    var cachedStr = cache.get(cacheKey);
    if (cachedStr) {
      var cachedObj = JSON.parse(cachedStr);
      cachedObj.cached = true;
      return cachedObj;
    }
  } catch (_) {}

  var endpoints = [
    { name: 'api.adsb.lol', url: 'https://api.adsb.lol/v2/mil' },
    { name: 'opendata.adsb.fi', url: 'https://opendata.adsb.fi/api/v2/mil' }
  ];
  var lastErr = 'No upstream military ADS-B provider responded.';
  for (var i = 0; i < endpoints.length; i++) {
    try {
      var resp = UrlFetchApp.fetch(endpoints[i].url, {
        muteHttpExceptions: true,
        headers: { 'User-Agent': 'GTRAX-OSINT/2.53' }
      });
      var code = resp.getResponseCode();
      if (code >= 200 && code < 300) {
        var payload = JSON.parse(resp.getContentText() || '{}');
        var acArr = Array.isArray(payload.ac) ? payload.ac : (Array.isArray(payload.aircraft) ? payload.aircraft : []);
        var trimmed = [];
        for (var j = 0; j < acArr.length && trimmed.length < 250; j++) {
          if (acArr[j] && isFinite(Number(acArr[j].lat)) && isFinite(Number(acArr[j].lon))) {
            trimmed.push(trimAdsbRecord_(acArr[j]));
          }
        }
        var result = { ac: trimmed, configured: true, provider: endpoints[i].name };
        try {
          var serialized = JSON.stringify(result);
          if (serialized.length < 95000) cache.put(cacheKey, serialized, 20);
        } catch (_) {}
        return result;
      }
      lastErr = endpoints[i].name + ' returned HTTP ' + code;
    } catch (err) {
      lastErr = endpoints[i].name + ': ' + String((err && err.message) || err || 'fetch error');
    }
  }
  return { ac: [], configured: true, error: 'Upstream military ADS-B error (' + lastErr + ').' };
}

// GTRAX v2.54 — Server-side public Open Waters AIS proxy fallback (action=aisVessels)
// Never opens the private Sheet; sends compliant User-Agent header and caches for 15s.
function fetchAisVessels_(params) {
  var bbox = cleanStr_(params.bbox);
  var maxAge = cleanStr_(params.max_age || '30m');
  if (!/^-?\d+(\.\d+)?,-?\d+(\.\d+)?,-?\d+(\.\d+)?,-?\d+(\.\d+)?$/.test(bbox)) {
    return jsonResponse({ type: 'FeatureCollection', features: [], error: 'Invalid bbox (expected south,west,north,east).' });
  }
  if (!/^\d{1,3}[mh]$/.test(maxAge)) {
    maxAge = '30m';
  }
  var cache = CacheService.getScriptCache();
  var cacheKey = 'ais_' + bbox.split(',').map(function (n) { return Number(n).toFixed(1); }).join('_') + '_' + maxAge;
  try {
    var cachedStr = cache.get(cacheKey);
    if (cachedStr) {
      return ContentService.createTextOutput(cachedStr).setMimeType(ContentService.MimeType.JSON);
    }
  } catch (_) {}

  try {
    var url = 'https://ais.openwaters.io/v1/vessels?bbox=' + encodeURIComponent(bbox) +
      '&max_age=' + encodeURIComponent(maxAge) + '&kind=vessel';
    var resp = UrlFetchApp.fetch(url, {
      muteHttpExceptions: true,
      headers: { 'User-Agent': 'GTRAX/2.54 (https://github.com/huertamor/GTRAX)' }
    });
    var code = resp.getResponseCode();
    var body = resp.getContentText() || '';
    if (code === 429) {
      return jsonResponse({ type: 'FeatureCollection', features: [], error: 'Open Waters AIS rate limit (429). Retry shortly.' });
    }
    if (code < 200 || code >= 300) {
      return jsonResponse({ type: 'FeatureCollection', features: [], error: 'Open Waters AIS returned HTTP ' + code + ': ' + body.slice(0, 120) });
    }
    try {
      if (body.length < 95000) cache.put(cacheKey, body, 15);
    } catch (_) {}
    return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return jsonResponse({ type: 'FeatureCollection', features: [], error: 'Open Waters AIS proxy error: ' + String((err && err.message) || err) });
  }
}
