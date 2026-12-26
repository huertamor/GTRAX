/**
 * GTRAX v2.14 — Read-Only Private Google Apps Script Web App Proxy (24 Tabs)
 * Replace PLACEHOLDER values or use Project Settings -> Script Properties.
 */
const SHEET_ID = '<YOUR_PRIVATE_SHEET_ID>';
const SHARED_SECRET = 'REPLACE_WITH_LONG_RANDOM_SECRET';

const ALLOWED_TABS = [
  'Start Here',
  'Dashboard',
  'Core Primes & ETFs',
  'Global & Defense-Tech',
  'Adjacent Layers & Macro',
  'Contract & Catalyst Log',
  'Global Source Directory',
  'Power Players & Mailing Lists',
  'Catalyst DTG Calendar',
  'Weekday Monitor Feed',
  'Threat Summaries',
  'Unified Intel & OSINT Hub',
  'Nuclear & Strategic Capital',
  'AI, Tech & IC Nexus',
  'Strategic Scenario Modeling',
  'Defense Industrial Supply Chain',
  'Forecast Audit & Validation',
  'Global Defense Budgets & Procur',
  'Country & Regional Intelligence',
  'Intelligence Archive & Change H',
  'Academia & Think Tanks',
  'Lobbying & Influence Groups',
  'Cyber Operations & Threat Ecosystem',
  'Gov Grants, Robotics & Academic Nexus',
  'Executive Brief (PDB)'
];

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  const params = (e && e.parameter) || {};
  if (!SHARED_SECRET || SHARED_SECRET === 'REPLACE_WITH_LONG_RANDOM_SECRET') {
    return jsonResponse({ error: 'Configure SHARED_SECRET before deploying.' });
  }
  if (String(params.key || '') !== SHARED_SECRET) {
    return jsonResponse({ error: 'Unauthorized' });
  }
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const reqSheet = params.sheet ? String(params.sheet).trim() : '';
  if (reqSheet) {
    if (ALLOWED_TABS.indexOf(reqSheet) === -1) return jsonResponse({ error: 'Not allowlisted' });
    const ws = ss.getSheetByName(reqSheet);
    return ws ? jsonResponse({ sheet: reqSheet, values: ws.getDataRange().getDisplayValues() }) : jsonResponse({ error: 'Not found' });
  }
  const sheets = {};
  ALLOWED_TABS.forEach(function (t) {
    const ws = ss.getSheetByName(t);
    if (ws) sheets[t] = ws.getDataRange().getDisplayValues();
  });
  return jsonResponse({ updatedAt: new Date().toISOString(), tabCount: Object.keys(sheets).length, sheets: sheets });
}
// v2.24 schema note: preserve Conflict Tier / Evidence Grade cols on Tab 11 (Threat Summaries Y:Z) & Tab 15 (Scenarios V:W), and Tab 23 Sections 5–6 (INC-2026-01..08, CISA feeds/advisories/linked vectors).
// v2.26 schema note (ARC-029): preserve 8 disaggregated Power Players alignments (U.S., U.S. Ally, Non-Aligned/Partner, China (PRC State-Owned), Russia (State-Owned), Belarus (State-Owned), Iran (State / IRGC), DPRK (State-Owned)).
