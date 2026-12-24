/**
 * GTRAX — Read-Only Private Google Apps Script Web App Proxy
 *
 * Deployment Instructions:
 * 1. Open your private Google Sheet -> Extensions -> Apps Script.
 * 2. Paste this file into Code.gs.
 * 3. Replace PLACEHOLDER values below with your own Sheet ID and a long random secret.
 *    (Better yet: store both in Project Settings -> Script Properties instead of source code.)
 * 4. Deploy -> New deployment -> Type: Web app
 *    - Execute as: Me
 *    - Who has access: Anyone (requests are gated by the shared secret below)
 * 5. Paste the Web App URL and secret into GTRAX -> Settings (stored ONLY in localStorage).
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
  'Telegram OSINT Sources',
  'Threat Summaries',
  'Multi-Platform Intel Blueprint',
  'Nuclear & Strategic Capital',
  'AI, Tech & IC Nexus'
];

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  const params = (e && e.parameter) || {};
  const providedKey = String(params.key || '');

  if (!SHARED_SECRET || SHARED_SECRET === 'REPLACE_WITH_LONG_RANDOM_SECRET') {
    return jsonResponse({ error: 'Configure SHARED_SECRET before deploying.' });
  }
  if (providedKey !== SHARED_SECRET) {
    return jsonResponse({ error: 'Unauthorized' });
  }

  const ss = SpreadsheetApp.openById(SHEET_ID);
  const requestedSheet = params.sheet ? String(params.sheet).trim() : '';

  if (requestedSheet) {
    if (ALLOWED_TABS.indexOf(requestedSheet) === -1) {
      return jsonResponse({ error: 'Sheet not allowlisted: ' + requestedSheet });
    }
    const ws = ss.getSheetByName(requestedSheet);
    if (!ws) {
      return jsonResponse({ error: 'Sheet not found: ' + requestedSheet });
    }
    return jsonResponse({
      sheet: requestedSheet,
      values: ws.getDataRange().getDisplayValues()
    });
  }

  // Batch mode: return all allowlisted tabs in one request
  const sheets = {};
  ALLOWED_TABS.forEach(function (tabName) {
    const ws = ss.getSheetByName(tabName);
    if (ws) {
      sheets[tabName] = ws.getDataRange().getDisplayValues();
    }
  });

  return jsonResponse({
    updatedAt: new Date().toISOString(),
    tabCount: Object.keys(sheets).length,
    sheets: sheets
  });
}
