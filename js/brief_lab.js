// GTRAX v2.38 — Decision-Maker Brief Lab (Option C Upgraded Prototype)
// Strictly public figures & official entities only. Ephemeral in-memory session:
// Zero persistent browser storage, zero cookies, zero network writes.
//
// Custom passcode hash: replace GATE_SHA256_HEX with the output of:
//   echo -n "YOUR_CODE" | shasum -a 256
const GATE_SHA256_HEX = '158a323a7ba44870f23d96f1516dd70aa48e9a72db4ebb026b0a89e212a208ab';

const BLANK_BRIEF_SCHEMA = {
  scope: 'Public Figures & Decision-Makers Only',
  name: 'Full Public Name',
  titleRole: 'Official Title / Role',
  jurisdiction: 'Country / Institution',
  asOfDtg: '261844Z DEC 26',
  careerPublicRoles: [
    'Current role (YYYY–Present)',
    'Prior senior public role (YYYY–YYYY)',
  ],
  statedPriorities: [
    'Publicly stated policy priority #1',
    'Publicly stated policy priority #2',
  ],
  rhetoricVsActionShifts: [
    {
      topic: 'Policy / Strategic Area',
      rhetoric: 'Public statement or framing',
      observableAction: 'Documented vote, budget, order, or deployment',
      evidenceGrade: 'Documented',
    },
  ],
  keyNetworksAffiliations: [
    'Public institution, coalition, or board affiliation',
  ],
  sourceLinks: [
    { label: 'Official biography / primary record', url: 'https://example.org/source' },
  ],
};

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'have', 'will', 'over', 'into',
  'about', 'after', 'before', 'amid', 'more', 'than', 'says', 'said', 'news', 'report',
  'reports', 'new', 'what', 'when', 'where', 'which', 'their', 'they', 'them', 'been',
  'were', 'would', 'could', 'should', 'also', 'just', 'like', 'some', 'such', 'other',
  'against', 'under', 'between', 'through', 'during', 'around', 'while', 'first', 'last',
  'year', 'years', 'today', 'week', 'month', 'time', 'part', 'back', 'make', 'made',
]);

let labState = {
  expanded: false,
  unlocked: false,
  activeTab: 'lookup', // 'lookup' | 'viewer'
  gateError: '',
  lookupQuery: '',
  lookupLoading: false,
  lookupError: '',
  lookupResults: null, // { wiki, wikidata, structured, gdelt, themes, proxyResults, proxyError, query }
  proxyUrl: '',
  proxyToken: '',
  briefRawText: '',
  briefError: '',
  briefData: null,
};

function esc(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeUrl(url) {
  const s = String(url || '').trim();
  return /^https?:\/\//i.test(s) ? s : '';
}

function evidenceBadgeClass(grade) {
  const g = String(grade || '').toLowerCase();
  if (g.includes('documented') || g.includes('verified')) {
    return 'border-[#2F7D57] bg-[#0B1C14] text-[#6EE7B7]';
  }
  if (g.includes('corroborated')) {
    return 'border-[#5D7F9E] bg-[#101A24] text-[#93C5FD]';
  }
  return 'border-[#C47E2C] bg-[#1C140A] text-[#FCD34D]';
}

export async function sha256Hex(input) {
  const bytes = new TextEncoder().encode(String(input || ''));
  if (globalThis.crypto && globalThis.crypto.subtle && globalThis.crypto.subtle.digest) {
    const buf = await globalThis.crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(buf))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }
  throw new Error('Web Crypto SHA-256 unavailable in this environment.');
}

export async function verifyPasscode(code) {
  const digest = await sha256Hex(String(code || '').trim());
  return digest === GATE_SHA256_HEX;
}

export function resetLabState(keepExpanded = false) {
  labState = {
    expanded: keepExpanded,
    unlocked: false,
    activeTab: 'lookup',
    gateError: '',
    lookupQuery: '',
    lookupLoading: false,
    lookupError: '',
    lookupResults: null,
    proxyUrl: '',
    proxyToken: '',
    briefRawText: '',
    briefError: '',
    briefData: null,
  };
}

export function getLabState() {
  return { ...labState };
}

export function getRegistryLinks(query) {
  const q = encodeURIComponent(String(query || '').trim());
  return [
    {
      label: 'OFAC SDN Search',
      url: `https://sanctionssearch.ofac.treas.gov/`,
      note: q ? `Search: "${decodeURIComponent(q)}"` : 'U.S. Treasury sanctions list',
    },
    {
      label: 'SEC EDGAR Full-Text',
      url: q ? `https://www.sec.gov/edgar/search/#/q=${q}` : 'https://www.sec.gov/edgar/search/',
      note: 'Public filings & officers',
    },
    {
      label: 'OpenSanctions',
      url: q ? `https://www.opensanctions.org/search/?q=${q}` : 'https://www.opensanctions.org/',
      note: 'Global PEPs & sanctions',
    },
    {
      label: 'EU Sanctions Map',
      url: 'https://www.sanctionsmap.eu/#/main',
      note: 'Consolidated EU designations',
    },
    {
      label: 'UN SC Consolidated List',
      url: 'https://scsanctions.un.org/search/',
      note: 'UN Security Council list',
    },
  ];
}

function parseWdDate(dv) {
  if (!dv || !dv.time) return '';
  const m = String(dv.time).match(/^\+?(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/);
  if (!m) return '';
  const yr = m[1];
  const mo = m[2] && m[2] !== '00' ? m[2] : '';
  return mo ? `${yr}-${mo}` : yr;
}

function extractThemes(articles, query) {
  const qWords = new Set(String(query || '').toLowerCase().split(/\W+/).filter(w => w.length >= 3));
  const counts = new Map();
  (articles || []).forEach(a => {
    const words = String(a.title || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/);
    const seenInTitle = new Set();
    for (const w of words) {
      if (w.length < 4 || STOP_WORDS.has(w) || qWords.has(w) || /^\d+$/.test(w)) continue;
      if (seenInTitle.has(w)) continue;
      seenInTitle.add(w);
      counts.set(w, (counts.get(w) || 0) + 1);
    }
  });
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 10)
    .map(([term, count]) => ({ term, count }));
}

async function fetchWikidataStructured(entityId) {
  if (!entityId || !/^Q\d+$/.test(entityId)) return null;
  const entUrl = `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${encodeURIComponent(entityId)}&props=claims|labels|descriptions&languages=en&format=json&origin=*`;
  const resp = await fetch(entUrl, { headers: { Accept: 'application/json' } });
  if (!resp.ok) return null;
  const data = await resp.json();
  const ent = data && data.entities ? data.entities[entityId] : null;
  if (!ent || !ent.claims) return null;

  const claims = ent.claims;
  const neededQids = new Set();
  const collectQids = (prop) => {
    (claims[prop] || []).forEach(c => {
      const id = c?.mainsnak?.datavalue?.value?.id;
      if (id && /^Q\d+$/.test(id)) neededQids.add(id);
    });
  };
  ['P19', 'P27', 'P69', 'P39', 'P108', 'P102', 'P463', 'P166'].forEach(collectQids);

  const labelMap = {};
  const qList = Array.from(neededQids);
  for (let i = 0; i < qList.length; i += 45) {
    const batch = qList.slice(i, i + 45).join('|');
    try {
      const lr = await fetch(
        `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${encodeURIComponent(batch)}&props=labels&languages=en&format=json&origin=*`,
        { headers: { Accept: 'application/json' } }
      );
      if (lr.ok) {
        const ld = await lr.json();
        Object.entries(ld.entities || {}).forEach(([qid, obj]) => {
          if (obj?.labels?.en?.value) labelMap[qid] = obj.labels.en.value;
        });
      }
    } catch (_) {
      // Graceful partial label resolution
    }
  }

  const labelsFor = (prop) => {
    const out = [];
    const seen = new Set();
    (claims[prop] || []).forEach(c => {
      const id = c?.mainsnak?.datavalue?.value?.id;
      const lbl = id ? (labelMap[id] || id) : '';
      if (lbl && !seen.has(lbl)) {
        seen.add(lbl);
        out.push(lbl);
      }
    });
    return out;
  };

  const positions = (claims.P39 || []).map(c => {
    const id = c?.mainsnak?.datavalue?.value?.id;
    const label = id ? (labelMap[id] || id) : 'Unknown office';
    const start = parseWdDate(c?.qualifiers?.P580?.[0]?.datavalue?.value);
    const end = parseWdDate(c?.qualifiers?.P582?.[0]?.datavalue?.value);
    return { label, start, end };
  }).sort((a, b) => (b.start || '').localeCompare(a.start || ''));

  const officialSite = claims.P856?.[0]?.mainsnak?.datavalue?.value || '';

  return {
    id: entityId,
    label: ent.labels?.en?.value || entityId,
    description: ent.descriptions?.en?.value || '',
    birthplace: labelsFor('P19'),
    citizenship: labelsFor('P27'),
    education: labelsFor('P69'),
    positions,
    employers: labelsFor('P108'),
    parties: labelsFor('P102'),
    affiliations: labelsFor('P463'),
    awards: labelsFor('P166'),
    officialSite: typeof officialSite === 'string' ? safeUrl(officialSite) : '',
  };
}

function renderRegistryStrip(query) {
  const links = getRegistryLinks(query);
  return `
    <div id="bl-registry-links" class="border border-[#1E1E24] bg-[#08080A] p-2.5 space-y-1.5">
      <div class="text-[9px] font-mono uppercase tracking-wider text-[#8E8E98]">Official Public-Record &amp; Registry Cross-Check Links (1-Click External)</div>
      <div class="flex flex-wrap gap-1.5">
        ${links.map(l => `
          <a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer" title="${esc(l.note)}" class="px-2 py-1 border border-[#2A2A32] bg-[#0D0D10] hover:border-[#5D7F9E] text-[10px] font-mono text-[#93C5FD] transition-colors">
            ${esc(l.label)} &nearr;
          </a>`).join('')}
      </div>
    </div>
  `;
}

function renderInlineAnalysisPanel(res, brief) {
  const st = res?.structured || null;
  const gdelt = Array.isArray(res?.gdelt) ? res.gdelt : [];
  const themes = Array.isArray(res?.themes) ? res.themes : [];

  // 1. Biographical & Geographic Context
  const bioParts = [];
  if (st?.birthplace?.length) bioParts.push(`<div><span class="text-[#8E8E98]">Birthplace:</span> ${esc(st.birthplace.join(', '))}</div>`);
  if (st?.citizenship?.length) bioParts.push(`<div><span class="text-[#8E8E98]">Nationality / Country:</span> ${esc(st.citizenship.join(', '))}</div>`);
  if (st?.education?.length) bioParts.push(`<div><span class="text-[#8E8E98]">Education:</span> ${esc(st.education.join('; '))}</div>`);
  if (st?.officialSite) bioParts.push(`<div><span class="text-[#8E8E98]">Official Site:</span> <a href="${esc(st.officialSite)}" target="_blank" rel="noopener noreferrer" class="text-[#93C5FD] hover:underline">${esc(st.officialSite)} &nearr;</a></div>`);

  // 2. Chronological CV & Institutional Ties
  const posList = st?.positions?.length
    ? `<ul class="space-y-1 text-[11px] font-mono text-[#C8C8D2]">${st.positions.slice(0, 12).map(p => {
        const range = p.start || p.end ? `${esc(p.start || '?')} &rarr; ${esc(p.end || 'Present')}` : 'Dates unstated';
        return `<li class="border-l-2 border-[#2A2A32] pl-2"><span class="text-[#E8E8EC]">${esc(p.label)}</span> <span class="text-[9px] text-[#8E8E98]">(${range})</span></li>`;
      }).join('')}</ul>`
    : `<div class="text-[11px] font-mono text-[#5E5E68]">No dated Wikidata P39 positions loaded.</div>`;

  const ties = []
    .concat(st?.employers?.length ? [`Employers: ${st.employers.join(', ')}`] : [])
    .concat(st?.parties?.length ? [`Party: ${st.parties.join(', ')}`] : [])
    .concat(st?.affiliations?.length ? [`Affiliations: ${st.affiliations.join(', ')}`] : [])
    .concat(st?.awards?.length ? [`Awards: ${st.awards.slice(0, 6).join(', ')}`] : []);

  // 3. Recent Media Trajectory & Co-Mentioned Themes
  const domains = new Map();
  gdelt.forEach(a => {
    const d = a.domain || 'unknown';
    domains.set(d, (domains.get(d) || 0) + 1);
  });
  const themePills = themes.length
    ? themes.map(t => `<span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[9px] font-mono text-[#C8C8D2]">${esc(t.term)} (${t.count})</span>`).join(' ')
    : '<span class="text-[11px] font-mono text-[#5E5E68]">No headline terms extracted yet.</span>';

  // 4. Observable Decision-Pattern & Rhetoric-vs.-Action Matrix
  const shifts = Array.isArray(brief?.rhetoricVsActionShifts) ? brief.rhetoricVsActionShifts : [];
  const matrixHtml = shifts.length
    ? `<div class="space-y-1.5">${shifts.map(s => `
        <div class="border border-[#1E1E24] bg-[#08080A] p-2 space-y-0.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-[11px] font-mono font-semibold text-[#E8E8EC]">${esc(s.topic || 'Issue')}</span>
            <span class="px-1.5 py-0.5 border text-[9px] font-mono uppercase ${evidenceBadgeClass(s.evidenceGrade)}">${esc(s.evidenceGrade || 'Unverified')}</span>
          </div>
          <div class="text-[11px] text-[#9E9EA8]"><strong class="text-[#C8C8D2]">Rhetoric:</strong> ${esc(s.rhetoric || '—')}</div>
          <div class="text-[11px] text-[#9E9EA8]"><strong class="text-[#C8C8D2]">Observable Action:</strong> ${esc(s.observableAction || '—')}</div>
        </div>`).join('')}</div>`
    : `<div class="text-[11px] font-mono text-[#5E5E68]">Load or paste a structured JSON brief in the <strong class="text-[#8E8E98]">Ephemeral Brief Viewer</strong> tab to populate observable rhetoric-vs.-action comparisons.</div>`;

  // 5. Evidence Gaps & Verification Needs (auto-computed)
  const gaps = [];
  if (res && !res.wiki) gaps.push('No Wikipedia REST summary matched — verify spelling or use official registry cross-checks.');
  if (res && !st) gaps.push('No structured Wikidata entity claims loaded — biographical/CV dates require primary verification.');
  if (st?.positions?.some(p => !p.start)) gaps.push('One or more Wikidata P39 offices are missing start dates (P580).');
  if (res && gdelt.length === 0) gaps.push('GDELT DOC 2.0 returned 0 articles (check query syntax, CORS, or rate limits).');
  if (res && gdelt.length > 0 && domains.size <= 1) gaps.push('Single-outlet media coverage only — cross-check with independent sources.');
  if (!shifts.length) gaps.push('No structured decision-pattern matrix loaded yet (no claims assessed).');

  return `
    <div id="bl-analysis-panel" class="border border-[#2A2A32] bg-[#0B0B0F] p-3.5 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E1E24] pb-2">
        <span class="text-[10px] font-mono uppercase tracking-wider text-[#5D7F9E] font-semibold">Inline Objective Analysis Panel // Public Evidence Only</span>
        <span class="text-[9px] font-mono text-[#5E5E68]">Descriptive &amp; chronological &middot; No diagnostic labels</span>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
        <div class="border border-[#1E1E24] bg-[#08080A] p-2.5 space-y-1">
          <div class="text-[9px] font-mono uppercase tracking-wider text-[#8E8E98]">1. Biographical &amp; Geographic Context</div>
          ${bioParts.length ? `<div class="space-y-1 text-[#C8C8D2]">${bioParts.join('')}</div>` : '<div class="font-mono text-[#5E5E68]">Run a public lookup to populate birthplace, nationality, education, and official links.</div>'}
        </div>

        <div class="border border-[#1E1E24] bg-[#08080A] p-2.5 space-y-1.5">
          <div class="text-[9px] font-mono uppercase tracking-wider text-[#8E8E98]">3. Recent Media Trajectory &amp; Co-Mentioned Themes</div>
          <div class="text-[10px] font-mono text-[#9E9EA8]">${gdelt.length} recent article(s) across ${domains.size} outlet domain(s)</div>
          <div class="flex flex-wrap gap-1">${themePills}</div>
        </div>
      </div>

      <div class="border border-[#1E1E24] bg-[#08080A] p-2.5 space-y-1.5">
        <div class="text-[9px] font-mono uppercase tracking-wider text-[#8E8E98]">2. Chronological CV &amp; Institutional Ties</div>
        ${posList}
        ${ties.length ? `<div class="pt-1.5 border-t border-[#14141A] space-y-0.5 text-[11px] text-[#9E9EA8]">${ties.map(t => `<div>${esc(t)}</div>`).join('')}</div>` : ''}
      </div>

      <div class="space-y-1">
        <div class="text-[9px] font-mono uppercase tracking-wider text-[#8E8E98]">4. Observable Decision-Pattern &amp; Rhetoric-vs.-Action Matrix</div>
        ${matrixHtml}
      </div>

      <div class="border border-[#1E1E24] bg-[#08080A] p-2.5 space-y-1">
        <div class="text-[9px] font-mono uppercase tracking-wider text-[#C47E2C]">5. Evidence Gaps &amp; Verification Needs</div>
        <ul class="list-disc list-inside space-y-0.5 text-[11px] font-mono text-[#C8C8D2]">
          ${gaps.map(g => `<li>${esc(g)}</li>`).join('')}
        </ul>
      </div>
    </div>
  `;
}

function renderLookupTab() {
  const res = labState.lookupResults;
  let resultsHtml = '';

  if (labState.lookupLoading) {
    resultsHtml = `<div class="border border-[#1E1E24] bg-[#08080A] p-3 text-[11px] font-mono text-[#8E8E98]">Querying public APIs (Wikipedia, Wikidata claims + labels, GDELT DOC 2.0)&hellip;</div>`;
  } else if (res) {
    const wikiCard = res.wiki
      ? `<div class="border border-[#1E1E24] bg-[#08080A] p-3 space-y-2">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <div class="text-[9px] font-mono uppercase tracking-wider text-[#5D7F9E]">Wikipedia REST Summary // Public Entity</div>
              <div class="text-sm font-semibold text-[#E8E8EC]">${esc(res.wiki.title)}</div>
              ${res.wiki.description ? `<div class="text-[11px] text-[#9E9EA8]">${esc(res.wiki.description)}</div>` : ''}
            </div>
            ${res.wiki.thumbnail && safeUrl(res.wiki.thumbnail.source)
              ? `<img src="${esc(safeUrl(res.wiki.thumbnail.source))}" alt="${esc(res.wiki.title)}" class="w-16 h-16 object-cover border border-[#2A2A32] shrink-0" />`
              : ''}
          </div>
          <p class="text-[12px] leading-relaxed text-[#C8C8D2]">${esc(res.wiki.extract || 'No summary extract available.')}</p>
          ${res.wiki.content_urls && res.wiki.content_urls.desktop && safeUrl(res.wiki.content_urls.desktop.page)
            ? `<a href="${esc(safeUrl(res.wiki.content_urls.desktop.page))}" target="_blank" rel="noopener noreferrer" class="inline-block text-[10px] font-mono text-[#93C5FD] hover:underline">Open Wikipedia Page &nearr;</a>`
            : ''}
        </div>`
      : `<div class="border border-[#1E1E24] bg-[#08080A] p-2.5 text-[11px] font-mono text-[#8E8E98]">Wikipedia: no matching summary returned (or CORS/network unavailable).</div>`;

    const wdItems = Array.isArray(res.wikidata) ? res.wikidata : [];
    const wdCard = wdItems.length
      ? `<div class="border border-[#1E1E24] bg-[#08080A] p-3 space-y-1.5">
          <div class="text-[9px] font-mono uppercase tracking-wider text-[#5D7F9E]">Wikidata Entity Matches (${wdItems.length})</div>
          <div class="space-y-1.5">
            ${wdItems.map(item => `
              <div class="border-l-2 border-[#2A2A32] pl-2.5 py-0.5 text-[11px]">
                <span class="font-mono text-[#E8E8EC]">${esc(item.label || item.id)}</span>
                <span class="ml-1.5 text-[9px] font-mono text-[#5E5E68]">${esc(item.id || '')}</span>
                ${item.description ? `<div class="text-[#8E8E98]">${esc(item.description)}</div>` : ''}
                ${safeUrl(item.concepturi)
                  ? `<a href="${esc(safeUrl(item.concepturi))}" target="_blank" rel="noopener noreferrer" class="text-[10px] font-mono text-[#93C5FD] hover:underline">${esc(item.concepturi)} &nearr;</a>`
                  : ''}
              </div>`).join('')}
          </div>
        </div>`
      : `<div class="border border-[#1E1E24] bg-[#08080A] p-2.5 text-[11px] font-mono text-[#8E8E98]">Wikidata: no entity matches returned.</div>`;

    const articles = Array.isArray(res.gdelt) ? res.gdelt : [];
    const gdeltCard = articles.length
      ? `<div class="border border-[#1E1E24] bg-[#08080A] p-3 space-y-1.5">
          <div class="text-[9px] font-mono uppercase tracking-wider text-[#5D7F9E]">GDELT DOC 2.0 — Recent Public News Timeline (${articles.length})</div>
          <ul class="space-y-1.5">
            ${articles.map(a => `
              <li class="text-[11px] border-b border-[#14141A] pb-1 last:border-b-0 last:pb-0">
                ${safeUrl(a.url)
                  ? `<a href="${esc(safeUrl(a.url))}" target="_blank" rel="noopener noreferrer" class="text-[#E8E8EC] hover:text-[#93C5FD] hover:underline">${esc(a.title || a.url)}</a>`
                  : `<span class="text-[#E8E8EC]">${esc(a.title || 'Untitled article')}</span>`}
                <div class="text-[9px] font-mono text-[#5E5E68]">${esc(a.domain || 'News')}${a.seendate ? ` &middot; ${esc(a.seendate)}` : ''}</div>
              </li>`).join('')}
          </ul>
        </div>`
      : `<div class="border border-[#1E1E24] bg-[#08080A] p-2.5 text-[11px] font-mono text-[#8E8E98]">GDELT DOC 2.0: no recent articles returned (or blocked by browser CORS/rate limit).</div>`;

    const proxyBlock = res.proxyError
      ? `<div class="border border-[#6E2A30] bg-[#1C0B0D] px-2.5 py-1.5 text-[11px] font-mono text-[#FCA5A5]">Search Proxy: ${esc(res.proxyError)}</div>`
      : (Array.isArray(res.proxyResults) && res.proxyResults.length
        ? `<div class="border border-[#1E1E24] bg-[#08080A] p-3 space-y-1.5">
            <div class="text-[9px] font-mono uppercase tracking-wider text-[#2F7D57]">Optional Search Proxy Results (${res.proxyResults.length})</div>
            <ul class="space-y-1.5">
              ${res.proxyResults.map(r => `
                <li class="text-[11px] border-b border-[#14141A] pb-1 last:border-b-0">
                  ${safeUrl(r.url)
                    ? `<a href="${esc(safeUrl(r.url))}" target="_blank" rel="noopener noreferrer" class="text-[#E8E8EC] hover:text-[#93C5FD] hover:underline">${esc(r.title || r.url)}</a>`
                    : `<span class="text-[#E8E8EC]">${esc(r.title || 'Result')}</span>`}
                  ${r.snippet ? `<div class="text-[10px] text-[#9E9EA8]">${esc(r.snippet)}</div>` : ''}
                  <div class="text-[9px] font-mono text-[#5E5E68]">${esc(r.source || 'Proxy')}</div>
                </li>`).join('')}
            </ul>
          </div>`
        : (res.proxyRan
          ? `<div class="border border-[#1E1E24] bg-[#08080A] p-2.5 text-[11px] font-mono text-[#8E8E98]">Search Proxy: connected, 0 matching web results returned for &ldquo;${esc(res.query)}&rdquo;.</div>`
          : ''));

    resultsHtml = `<div class="space-y-2.5">${wikiCard}${wdCard}${gdeltCard}${proxyBlock}</div>`;
  }

  return `
    <div class="space-y-3">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[10px] font-mono text-[#8E8E98]">
        <span>SCOPE: <strong class="text-[#E8E8EC]">Public Figures &amp; Decision-Makers Only</strong></span>
        <span>Wikipedia &middot; Wikidata Structured Claims &middot; GDELT 2.0 (12)</span>
      </div>
      <div class="flex flex-col sm:flex-row gap-2">
        <input id="bl-lookup-input" type="text" value="${esc(labState.lookupQuery)}" placeholder="Search public figure or official role (e.g., Marco Rubio, Ursula von der Leyen)..." class="flex-1 px-2.5 py-1.5 text-xs font-mono bg-[#08080A] border border-[#2A2A32] text-[#E8E8EC] focus:outline-none focus:border-[#5D7F9E]" />
        <button id="bl-lookup-btn" type="button" class="px-3.5 py-1.5 border border-[#5D7F9E] bg-[#141E28] hover:bg-[#1C2A38] text-[#E8E8EC] text-[10px] font-mono uppercase tracking-wider shrink-0">Run Public Lookup</button>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-2 border border-[#1E1E24] bg-[#08080A] p-2">
        <input id="bl-proxy-url" type="url" value="${esc(labState.proxyUrl)}" placeholder="Optional Search Proxy URL (in-memory only)" class="md:col-span-2 px-2 py-1 text-[10px] font-mono bg-[#050507] border border-[#2A2A32] text-[#E8E8EC] focus:outline-none focus:border-[#5D7F9E]" />
        <input id="bl-proxy-token" type="password" autocomplete="off" value="${esc(labState.proxyToken)}" placeholder="Optional session token" class="px-2 py-1 text-[10px] font-mono bg-[#050507] border border-[#2A2A32] text-[#E8E8EC] focus:outline-none focus:border-[#5D7F9E]" />
      </div>
      ${renderRegistryStrip(labState.lookupQuery)}
      ${labState.lookupError ? `<div class="border border-[#6E2A30] bg-[#1C0B0D] px-2.5 py-1.5 text-[11px] font-mono text-[#FCA5A5]">${esc(labState.lookupError)}</div>` : ''}
      ${resultsHtml}
      ${renderInlineAnalysisPanel(res, labState.briefData)}
    </div>
  `;
}

function renderBriefCard(b) {
  if (!b || typeof b !== 'object') return '';
  const listHtml = (arr) => Array.isArray(arr) && arr.length
    ? `<ul class="list-disc list-inside space-y-1 text-[11px] text-[#C8C8D2]">${arr.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`
    : `<div class="text-[11px] text-[#5E5E68] font-mono">None provided.</div>`;

  const shifts = Array.isArray(b.rhetoricVsActionShifts) ? b.rhetoricVsActionShifts : [];
  const shiftsHtml = shifts.length
    ? `<div class="space-y-2">${shifts.map(s => `
        <div class="border border-[#1E1E24] bg-[#0B0B0F] p-2.5 space-y-1">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-[11px] font-mono font-semibold text-[#E8E8EC]">${esc(s.topic || 'Issue')}</span>
            <span class="px-1.5 py-0.5 border text-[9px] font-mono uppercase ${evidenceBadgeClass(s.evidenceGrade)}">${esc(s.evidenceGrade || 'Unverified')}</span>
          </div>
          <div class="text-[11px] text-[#9E9EA8]"><strong class="text-[#C8C8D2]">Rhetoric:</strong> ${esc(s.rhetoric || '—')}</div>
          <div class="text-[11px] text-[#9E9EA8]"><strong class="text-[#C8C8D2]">Observable Action:</strong> ${esc(s.observableAction || '—')}</div>
        </div>`).join('')}</div>`
    : `<div class="text-[11px] text-[#5E5E68] font-mono">No shifts recorded.</div>`;

  const links = Array.isArray(b.sourceLinks) ? b.sourceLinks : [];
  const linksHtml = links.length
    ? `<ul class="space-y-1 text-[11px] font-mono">${links.map(l => {
        const u = safeUrl(typeof l === 'string' ? l : l.url);
        const label = typeof l === 'string' ? l : (l.label || l.url);
        return u
          ? `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer" class="text-[#93C5FD] hover:underline">${esc(label)} &nearr;</a></li>`
          : `<li class="text-[#8E8E98]">${esc(label)}</li>`;
      }).join('')}</ul>`
    : `<div class="text-[11px] text-[#5E5E68] font-mono">No source links provided.</div>`;

  return `
    <div id="bl-brief-card" class="border border-[#2A2A32] bg-[#08080A] p-3.5 space-y-3">
      <div class="flex flex-wrap items-start justify-between gap-2 border-b border-[#1E1E24] pb-2.5">
        <div>
          <div class="text-[9px] font-mono uppercase tracking-wider text-[#5D7F9E]">Ephemeral Public Figure Brief // In-Memory Only</div>
          <div class="text-base font-semibold text-[#E8E8EC]">${esc(b.name || 'Unnamed Public Figure')}</div>
          <div class="text-[11px] font-mono text-[#9E9EA8]">${esc(b.titleRole || 'Role unspecified')} &middot; ${esc(b.jurisdiction || 'Jurisdiction unspecified')}</div>
        </div>
        ${b.asOfDtg ? `<span class="px-2 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[9px] font-mono text-[#8E8E98]">${esc(b.asOfDtg)}</span>` : ''}
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <div class="text-[9px] font-mono uppercase tracking-wider text-[#8E8E98] mb-1">Career &amp; Public Roles</div>
          ${listHtml(b.careerPublicRoles)}
        </div>
        <div>
          <div class="text-[9px] font-mono uppercase tracking-wider text-[#8E8E98] mb-1">Stated Priorities</div>
          ${listHtml(b.statedPriorities)}
        </div>
      </div>
      <div>
        <div class="text-[9px] font-mono uppercase tracking-wider text-[#8E8E98] mb-1">Observable Rhetoric-vs.-Action Shifts</div>
        ${shiftsHtml}
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <div class="text-[9px] font-mono uppercase tracking-wider text-[#8E8E98] mb-1">Key Networks / Affiliations</div>
          ${listHtml(b.keyNetworksAffiliations)}
        </div>
        <div>
          <div class="text-[9px] font-mono uppercase tracking-wider text-[#8E8E98] mb-1">Source Links</div>
          ${linksHtml}
        </div>
      </div>
    </div>
  `;
}

function renderViewerTab() {
  return `
    <div class="space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[#8E8E98]">
        <span>Paste JSON or load a local <code>.json</code> file via <code>FileReader</code> (in-memory only).</span>
        <div class="flex flex-wrap items-center gap-2">
          <button id="bl-load-schema-btn" type="button" class="px-2.5 py-1 border border-[#2A2A32] bg-[#0D0D10] hover:border-[#5D7F9E] text-[#C8C8D2] text-[10px] font-mono uppercase">Load Blank Schema</button>
          <label class="px-2.5 py-1 border border-[#2A2A32] bg-[#0D0D10] hover:border-[#5D7F9E] text-[#C8C8D2] text-[10px] font-mono uppercase cursor-pointer">
            Pick Local .json
            <input id="bl-file-input" type="file" accept=".json,application/json" class="hidden" />
          </label>
        </div>
      </div>
      <textarea id="bl-json-input" rows="7" placeholder="Paste structured public-figure brief JSON here..." class="w-full px-2.5 py-2 text-[11px] font-mono bg-[#08080A] border border-[#2A2A32] text-[#E8E8EC] focus:outline-none focus:border-[#5D7F9E]">${esc(labState.briefRawText)}</textarea>
      <div class="flex flex-wrap items-center gap-2">
        <button id="bl-render-brief-btn" type="button" class="px-3.5 py-1.5 border border-[#5D7F9E] bg-[#141E28] hover:bg-[#1C2A38] text-[#E8E8EC] text-[10px] font-mono uppercase tracking-wider">Render Brief</button>
        <button id="bl-clear-brief-btn" type="button" class="px-3 py-1.5 border border-[#2A2A32] bg-[#0D0D10] text-[#8E8E98] hover:text-[#E8E8EC] text-[10px] font-mono uppercase">Clear Viewer</button>
      </div>
      ${labState.briefError ? `<div class="border border-[#6E2A30] bg-[#1C0B0D] px-2.5 py-1.5 text-[11px] font-mono text-[#FCA5A5]">${esc(labState.briefError)}</div>` : ''}
      ${labState.briefData ? renderBriefCard(labState.briefData) : ''}
    </div>
  `;
}

export function renderBriefLabHtml() {
  const disclaimer = 'UI gate only on static hosting &mdash; not strong security. Ephemeral session: public figures only, cleared on lock/refresh, never saved to GitHub or snapshot.json.';

  if (!labState.expanded) {
    return `
      <div class="border-t border-[#14141A] bg-[#050507] px-3 lg:px-5 py-2">
        <div class="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[#5E5E68]">
          <button id="bl-toggle-btn" type="button" class="inline-flex items-center gap-2 hover:text-[#C8C8D2] transition-colors">
            <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[9px] uppercase tracking-wider text-[#8E8E98]">Locked</span>
            <span>Decision-Maker Brief Lab &mdash; Public Figures Only (Ephemeral Prototype)</span>
          </button>
          <span class="text-[9px] uppercase tracking-wider">No storage &middot; No network writes</span>
        </div>
      </div>
    `;
  }

  let bodyHtml = '';
  if (!labState.unlocked) {
    bodyHtml = `
      <div class="border border-[#1E1E24] bg-[#08080A] p-3.5 space-y-2.5">
        <div class="text-[10px] font-mono text-[#8E8E98] leading-relaxed">${disclaimer}</div>
        <div class="flex flex-col sm:flex-row sm:items-center gap-2 max-w-md">
          <input id="bl-passcode-input" type="password" inputmode="numeric" autocomplete="off" placeholder="Enter UI gate passcode..." class="flex-1 px-2.5 py-1.5 text-xs font-mono bg-[#050507] border border-[#2A2A32] text-[#E8E8EC] focus:outline-none focus:border-[#5D7F9E]" />
          <button id="bl-unlock-btn" type="button" class="px-3.5 py-1.5 border border-[#5D7F9E] bg-[#141E28] hover:bg-[#1C2A38] text-[#E8E8EC] text-[10px] font-mono uppercase tracking-wider">Unlock Session</button>
        </div>
        ${labState.gateError ? `<div class="text-[11px] font-mono text-[#FCA5A5]">${esc(labState.gateError)}</div>` : ''}
      </div>
    `;
  } else {
    bodyHtml = `
      <div class="space-y-3">
        <div class="text-[10px] font-mono text-[#8E8E98] border border-[#1E1E24] bg-[#08080A] px-2.5 py-1.5">${disclaimer}</div>
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E1E24] pb-2">
          <div class="flex items-center gap-1.5">
            <button id="bl-tab-lookup" type="button" class="px-2.5 py-1 border text-[10px] font-mono uppercase ${labState.activeTab === 'lookup' ? 'border-[#5D7F9E] bg-[#141E28] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'}">Live Public Lookup</button>
            <button id="bl-tab-viewer" type="button" class="px-2.5 py-1 border text-[10px] font-mono uppercase ${labState.activeTab === 'viewer' ? 'border-[#5D7F9E] bg-[#141E28] text-[#E8E8EC]' : 'border-[#2A2A32] bg-[#08080A] text-[#8E8E98]'}">Ephemeral Brief Viewer</button>
          </div>
          <button id="bl-lock-btn" type="button" class="px-2.5 py-1 border border-[#6E2A30] bg-[#1C0B0D] hover:bg-[#2A1014] text-[#FCA5A5] text-[10px] font-mono uppercase tracking-wider">Lock &amp; Clear Session</button>
        </div>
        ${labState.activeTab === 'lookup' ? renderLookupTab() : renderViewerTab()}
      </div>
    `;
  }

  return `
    <div class="border-t border-[#1E1E24] bg-[#050507] px-3 lg:px-5 py-3">
      <div class="max-w-[1600px] mx-auto space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2 text-[11px] font-mono">
            <span class="px-1.5 py-0.5 border text-[9px] uppercase tracking-wider ${labState.unlocked ? 'border-[#2F7D57] bg-[#0B1C14] text-[#6EE7B7]' : 'border-[#2A2A32] bg-[#0D0D10] text-[#8E8E98]'}">${labState.unlocked ? 'Unlocked (Memory Only)' : 'Locked'}</span>
            <span class="text-[#E8E8EC] font-semibold">Decision-Maker Brief &mdash; Public Figures Only</span>
          </div>
          <button id="bl-toggle-btn" type="button" class="px-2 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[#8E8E98] hover:text-[#E8E8EC] text-[9px] font-mono uppercase">Collapse</button>
        </div>
        ${bodyHtml}
      </div>
    </div>
  `;
}

async function runPublicLookup(query) {
  const q = String(query || '').trim();
  if (!q) {
    labState.lookupError = 'Enter a public figure name or official role.';
    mountBriefLab();
    return;
  }
  const pUrlInput = document.getElementById('bl-proxy-url');
  const pTokInput = document.getElementById('bl-proxy-token');
  if (pUrlInput) labState.proxyUrl = pUrlInput.value.trim();
  if (pTokInput) labState.proxyToken = pTokInput.value.trim();

  labState.lookupQuery = q;
  labState.lookupLoading = true;
  labState.lookupError = '';
  labState.lookupResults = null;
  mountBriefLab();

  const encoded = encodeURIComponent(q);
  const wikiUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encoded.replace(/%20/g, '_')}`;
  const wdUrl = `https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&origin=*&language=en&limit=5&search=${encoded}`;
  const gdeltUrl = `https://api.gdeltproject.org/api/v2/doc/doc?query=${encoded}&mode=artlist&maxrecords=12&format=json`;

  const jobs = [
    fetch(wikiUrl, { headers: { Accept: 'application/json' } }).then(r => (r.ok ? r.json() : null)),
    fetch(wdUrl, { headers: { Accept: 'application/json' } }).then(r => (r.ok ? r.json() : null)),
    fetch(gdeltUrl, { headers: { Accept: 'application/json' } }).then(r => (r.ok ? r.json() : null)),
  ];

  let proxyJob = null;
  let proxyInvalidUrl = false;
  if (labState.proxyUrl) {
    if (safeUrl(labState.proxyUrl)) {
      const sep = labState.proxyUrl.includes('?') ? '&' : '?';
      const tokPart = labState.proxyToken ? `&key=${encodeURIComponent(labState.proxyToken)}` : '';
      const fullProxy = `${labState.proxyUrl}${sep}action=searchPublic&q=${encoded}${tokPart}`;
      proxyJob = fetch(fullProxy, { headers: { Accept: 'application/json' } }).then(async r => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const text = await r.text();
        try {
          return JSON.parse(text);
        } catch (_) {
          throw new Error('Non-JSON response (verify you pasted the /exec URL and set Web App access to "Anyone").');
        }
      });
    } else {
      proxyInvalidUrl = true;
    }
  }

  const [wikiRes, wdRes, gdeltRes, proxyRes] = await Promise.allSettled([
    ...jobs,
    proxyJob || Promise.resolve(null),
  ]);

  const wiki = wikiRes.status === 'fulfilled' && wikiRes.value && wikiRes.value.extract ? wikiRes.value : null;
  const wikidata = wdRes.status === 'fulfilled' && wdRes.value && Array.isArray(wdRes.value.search) ? wdRes.value.search : [];
  const gdelt = gdeltRes.status === 'fulfilled' && gdeltRes.value && Array.isArray(gdeltRes.value.articles) ? gdeltRes.value.articles : [];

  let structured = null;
  if (wikidata.length && wikidata[0].id) {
    try {
      structured = await fetchWikidataStructured(wikidata[0].id);
    } catch (_) {
      structured = null;
    }
  }

  let proxyResults = [];
  let proxyError = '';
  let proxyRan = false;
  if (proxyInvalidUrl) {
    proxyError = 'Invalid Search Proxy URL — must start with https:// (or http://).';
  } else if (proxyJob) {
    proxyRan = true;
    if (proxyRes.status === 'fulfilled' && proxyRes.value && typeof proxyRes.value === 'object') {
      if (proxyRes.value.error) proxyError = String(proxyRes.value.error);
      if (Array.isArray(proxyRes.value.results)) proxyResults = proxyRes.value.results;
    } else if (proxyRes.status === 'rejected') {
      proxyError = String(proxyRes.reason?.message || 'CORS or network error contacting search proxy.');
    } else {
      proxyError = 'Search proxy returned an empty or unexpected response.';
    }
  }

  const themes = extractThemes(gdelt, q);

  labState.lookupLoading = false;
  labState.lookupResults = { wiki, wikidata, structured, gdelt, themes, proxyResults, proxyError, proxyRan, query: q };
  if (!wiki && !wikidata.length && !gdelt.length && !proxyResults.length) {
    labState.lookupError = 'No public results returned (check spelling, CORS policy, or network availability).';
  }
  mountBriefLab();
}

export function mountBriefLab() {
  const root = document.getElementById('brief-lab-root');
  if (!root) return;
  root.innerHTML = renderBriefLabHtml();

  document.getElementById('bl-toggle-btn')?.addEventListener('click', () => {
    labState.expanded = !labState.expanded;
    mountBriefLab();
  });

  const handleUnlock = async () => {
    const input = document.getElementById('bl-passcode-input');
    const val = input ? input.value : '';
    try {
      const ok = await verifyPasscode(val);
      if (ok) {
        labState.unlocked = true;
        labState.gateError = '';
      } else {
        labState.gateError = 'Passcode mismatch.';
      }
    } catch (e) {
      labState.gateError = 'SHA-256 verification unavailable in this browser context.';
    }
    if (input) input.value = '';
    mountBriefLab();
  };

  document.getElementById('bl-unlock-btn')?.addEventListener('click', handleUnlock);
  document.getElementById('bl-passcode-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleUnlock();
  });

  document.getElementById('bl-lock-btn')?.addEventListener('click', () => {
    resetLabState(false);
    mountBriefLab();
  });

  document.getElementById('bl-tab-lookup')?.addEventListener('click', () => {
    labState.activeTab = 'lookup';
    mountBriefLab();
  });

  document.getElementById('bl-tab-viewer')?.addEventListener('click', () => {
    labState.activeTab = 'viewer';
    mountBriefLab();
  });

  document.getElementById('bl-lookup-btn')?.addEventListener('click', () => {
    const input = document.getElementById('bl-lookup-input');
    runPublicLookup(input ? input.value : '');
  });

  document.getElementById('bl-lookup-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') runPublicLookup(e.target.value);
  });

  document.getElementById('bl-proxy-url')?.addEventListener('input', (e) => {
    labState.proxyUrl = e.target.value;
  });

  document.getElementById('bl-proxy-token')?.addEventListener('input', (e) => {
    labState.proxyToken = e.target.value;
  });

  document.getElementById('bl-load-schema-btn')?.addEventListener('click', () => {
    labState.briefRawText = JSON.stringify(BLANK_BRIEF_SCHEMA, null, 2);
    labState.briefError = '';
    labState.briefData = null;
    mountBriefLab();
  });

  document.getElementById('bl-clear-brief-btn')?.addEventListener('click', () => {
    labState.briefRawText = '';
    labState.briefError = '';
    labState.briefData = null;
    mountBriefLab();
  });

  document.getElementById('bl-render-brief-btn')?.addEventListener('click', () => {
    const ta = document.getElementById('bl-json-input');
    const raw = ta ? ta.value : '';
    labState.briefRawText = raw;
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('JSON root must be an object.');
      }
      labState.briefData = parsed;
      labState.briefError = '';
    } catch (err) {
      labState.briefData = null;
      labState.briefError = `Invalid JSON: ${err.message}`;
    }
    mountBriefLab();
  });

  document.getElementById('bl-file-input')?.addEventListener('change', (e) => {
    const file = e.target && e.target.files ? e.target.files[0] : null;
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      labState.briefRawText = String(reader.result || '');
      try {
        const parsed = JSON.parse(labState.briefRawText);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('JSON root must be an object.');
        }
        labState.briefData = parsed;
        labState.briefError = '';
      } catch (err) {
        labState.briefData = null;
        labState.briefError = `Invalid JSON file: ${err.message}`;
      }
      mountBriefLab();
    };
    reader.readAsText(file);
  });
}

export function initBriefLab() {
  resetLabState(false);
  mountBriefLab();
}
