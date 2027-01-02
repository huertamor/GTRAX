// GTRAX — Visual Catalyst Calendar (Month / Agenda / List Views + .ICS Export)
import {
  state, esc, safeUrl, normalizeKey, extractFirstUrl,
  matchSearch, parseDtgUtc, formatCountdown, showToast
} from './utils.js?v=3.0b10';
import { openDrawer } from './renderers.js?v=3.0b10';

    // =========================================================================
    // 10. TAB 3: VISUAL CATALYST CALENDAR + AGENDA + CARD LIST (.ICS EXPORT)
    // =========================================================================
    const CAL_CATEGORIES = [
      'All', 'Space', 'Naval', 'Territorial', 'Cyber/CISA',
      'Markets/Macro', 'Earnings', 'Export Controls/Minerals', 'Procurement/CSO'
    ];

    function calCatColor(cat) {
      switch (cat) {
        case 'Space': return { pill: 'bg-purple-500/20 text-purple-200 border-purple-500/40', dot: 'bg-purple-400', badge: 'border-purple-500/40 bg-purple-500/15 text-purple-300' };
        case 'Naval': return { pill: 'bg-blue-500/20 text-blue-200 border-blue-500/40', dot: 'bg-blue-400', badge: 'border-blue-500/40 bg-blue-500/15 text-blue-300' };
        case 'Territorial': return { pill: 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40', dot: 'bg-emerald-400', badge: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300' };
        case 'Cyber/CISA': return { pill: 'bg-rose-500/20 text-rose-200 border-rose-500/40', dot: 'bg-rose-400', badge: 'border-rose-500/40 bg-rose-500/15 text-rose-300' };
        case 'Markets/Macro': return { pill: 'bg-amber-500/20 text-amber-200 border-amber-500/40', dot: 'bg-amber-400', badge: 'border-amber-500/40 bg-amber-500/15 text-amber-300' };
        case 'Earnings': return { pill: 'bg-sky-500/20 text-sky-200 border-sky-500/40', dot: 'bg-sky-400', badge: 'border-sky-500/40 bg-sky-500/15 text-sky-300' };
        case 'Export Controls/Minerals': return { pill: 'bg-orange-500/20 text-orange-200 border-orange-500/40', dot: 'bg-orange-400', badge: 'border-orange-500/40 bg-orange-500/15 text-orange-300' };
        case 'Procurement/CSO': return { pill: 'bg-teal-500/20 text-teal-200 border-teal-500/40', dot: 'bg-teal-400', badge: 'border-teal-500/40 bg-teal-500/15 text-teal-300' };
        default: return { pill: 'bg-slate-700/50 text-slate-200 border-slate-600/60', dot: 'bg-slate-400', badge: 'border-slate-600/60 bg-slate-700/40 text-slate-200' };
      }
    }

    function inferCalCategory(text, hint = '') {
      const s = `${hint} ${text}`.toLowerCase();
      if (/earnings|q4\/fy26|q1\/fy27/.test(s)) return 'Earnings';
      if (/cisa|bod 26|cve-|cyber strategy|cyber|apt|kev/.test(s)) return 'Cyber/CISA';
      if (/rare-earth|rare earth|ndfeb|smco|mofcom|export control|dysprosium|antimony/.test(s)) return 'Export Controls/Minerals';
      if (/fomc|early close|markets closed|christmas day|new year|trading session|trading open|cr\) funding|continuing resolution/.test(s)) return 'Markets/Macro';
      if (/space|leo|satellite|maser|pnt|usno|hydrogen/.test(s)) return 'Space';
      if (/navy|naval|shipyard|ingalls|hii|maritime|hormuz|red sea|ukmto/.test(s)) return 'Naval';
      if (/cso|idiq|contract|fms|nspa|patriot|cv90|dapa|sm-6|ecass|w912ch/.test(s)) return 'Procurement/CSO';
      return 'Territorial';
    }

    // Consolidates & deduplicates dated catalysts across ALL sheet tabs live
    function buildConsolidatedCalendarEvents(d) {
      const events = [];
      const seen = new Set();

      function pushEv(ev) {
        if (!ev.date || ev.date === 'Recurring') return;
        const normDate = String(ev.date).slice(0, 10);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(normDate)) return;
        const k = `${normDate}|${normalizeKey(ev.shortTitle || ev.title).slice(0, 28)}`;
        if (seen.has(k)) return;
        seen.add(k);
        events.push({ ...ev, date: normDate });
      }

      // 1. Primary Catalyst DTG Calendar rows
      for (const c of (d.catalysts || [])) {
        if (!c.date || c.date === 'Recurring') continue;
        const shortT = c.event.length > 42 ? c.event.slice(0, 40) + '…' : c.event;
        const dtgKey = String(c.dtg || '').toUpperCase();
        // Avoid doubling China truce if added explicitly below
        pushEv({
          id: `CAT-${c.dtg}`,
          date: c.date,
          dtg: c.dtg,
          localPT: c.localPT || '',
          shortTitle: dtgKey.includes('100500Z JAN 27') ? 'China Heavy RE Truce Expiry'
            : dtgKey.includes('010500Z JAN 27') ? 'Pentagon CN Magnet Ban'
            : dtgKey.includes('241800Z DEC 26') ? 'NYSE Early Close (1PM ET)'
            : dtgKey.includes('041430Z JAN 27') ? 'First Open Post-Magnet Ban'
            : dtgKey.includes('111430Z JAN 27') ? 'First Open Post-CN RE Expiry'
            : dtgKey.includes('261430Z JAN 27') ? 'NOC Q4/FY26 Earnings'
            : dtgKey.includes('271330Z JAN 27') ? 'GD Q4/FY26 Earnings (Est)'
            : dtgKey.includes('271900Z JAN 27') ? 'FOMC Rate Decision #1'
            : dtgKey.includes('281330Z JAN 27') ? 'LHX Q4/FY26 Earnings (Est)'
            : dtgKey.includes('171800Z MAR 27') ? 'FOMC Rate Decision #2'
            : dtgKey.includes('192359Z MAR 27') ? 'U.S. FY27 CR Deadline'
            : shortT,
          title: c.event,
          entity: c.affected || '',
          category: inferCalCategory(c.event, c.volatility),
          status: c.status || 'Confirmed',
          sourceTab: 'Catalyst DTG Calendar',
          sourceText: c.sourceText || '',
          sourceUrl: c.sourceUrl || '',
          notes: c.volatility || ''
        });
      }

      // 2. Explicit Key Deadlines & Market Closures referenced across Weekday Feed / Prompt
      const curatedAnchors = [
        {
          id: 'ANC-XMAS', date: '2026-12-25', dtg: '250500Z DEC 26', localPT: 'Fri Dec 25, All Day (Closed)',
          shortTitle: 'Markets Closed (Christmas)', title: 'U.S. equity markets (NYSE/Nasdaq) closed for Christmas Day.',
          entity: 'Broad Market / All Defense ETFs', category: 'Markets/Macro', status: 'Confirmed',
          sourceTab: 'Catalyst DTG Calendar', sourceText: 'NYSE / Nasdaq Calendar', sourceUrl: 'https://www.nyse.com/markets/hours-calendars',
          notes: 'Global liquidity thin; watch geopolitical/cyber events during market closure.'
        },
        {
          id: 'ANC-CISA-BOD', date: '2026-12-26', dtg: '262359Z DEC 26', localPT: 'Sat Dec 26, 3:59 PM PST',
          shortTitle: 'CISA KEV/BOD 26-04 Due', title: 'CISA KEV / BOD 26-04 federal remediation deadline for CVE-2026-125615/144980 (Movable Type) & CVE-2026-156441/156442 (Quantum CatDV).',
          entity: 'CISA / Federal Agencies & Contractors (CIBR)', category: 'Cyber/CISA', status: 'Confirmed',
          sourceTab: 'Weekday Monitor Feed', sourceText: 'CISA Alert (Dec 23, 2026)',
          sourceUrl: 'https://www.cisa.gov/news-events/alerts/2026/12/23/cisa-adds-four-known-exploited-vulnerabilities-catalog',
          notes: 'Accelerated 3-day BOD 26-04 patching + forensic triage deadline.'
        },
        {
          id: 'ANC-DOW-CYBER', date: '2026-12-24', dtg: '241200Z DEC 26', localPT: 'Thu Dec 24, 2026',
          shortTitle: '2026 DoW Cyber Strategy', title: '2026 DoW Cyber Strategy (Unclassified Summary) release — CYBERCOM 2.0, frontier SI/AI cyber & Salt Typhoon resilience.',
          entity: 'PLTR, CIBR, LDOS, BAH, CACI, LMT, RTX', category: 'Cyber/CISA', status: 'Confirmed',
          sourceTab: 'Threat Summaries', sourceText: 'DoW Cyber Strategy PDF',
          sourceUrl: 'https://media.defense.gov/2026/Dec/24/2004050210/-1/-1/1/2026-CYBER-STRATEGY-UNCLASSIFIED-SUMMARY.PDF',
          notes: 'Explicit warning on adversary frontier SI/AI capabilities eroding U.S. overmatch.'
        },
        {
          id: 'ANC-NYD', date: '2027-01-01', dtg: '010500Z JAN 27', localPT: 'Fri Jan 1, All Day (Closed)',
          shortTitle: 'Markets Closed (New Year)', title: "U.S. equity markets closed for New Year's Day (same day Pentagon Chinese magnet ban takes effect).",
          entity: 'Broad Market / All Defense ETFs', category: 'Markets/Macro', status: 'Confirmed',
          sourceTab: 'Catalyst DTG Calendar', sourceText: 'NYSE / Nasdaq Calendar', sourceUrl: 'https://www.nyse.com/markets/hours-calendars',
          notes: 'First re-pricing open is Mon Jan 4, 2027 (041430Z JAN 27).'
        },
        {
          id: 'ANC-KEV-ACRONIS', date: '2027-01-01', dtg: '012359Z JAN 27', localPT: 'Fri Jan 1, 3:59 PM PST',
          shortTitle: 'CISA KEV Due: Acronis CVEs', title: 'CISA KEV remediation due date for CVE-2026-152070 / CVE-2026-152079 (Acronis Backup plugin for cPanel & WHM).',
          entity: 'Cloud Backup / Hosting / MSPs (CIBR)', category: 'Cyber/CISA', status: 'Confirmed',
          sourceTab: 'Threat Summaries', sourceText: 'CISA KEV Catalog',
          sourceUrl: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog',
          notes: 'Improper auth & OS command injection (active exploitation).'
        },
        {
          id: 'ANC-CUAS-CSO', date: '2027-01-08', dtg: '082100Z JAN 27', localPT: 'Fri Jan 8, 1:00 PM PST',
          shortTitle: 'Army C-UAS CSO Deadline', title: 'U.S. Army non-kinetic Counter-UAS Commercial Solutions Opening (CSO W912CH26S0001) submission deadline.',
          entity: 'C-UAS Challengers / Defense-Tech (AVAV, KTOS, Private)', category: 'Procurement/CSO', status: 'Confirmed',
          sourceTab: 'Weekday Monitor Feed', sourceText: 'SAM.gov (W912CH26S0001)',
          sourceUrl: 'https://sam.gov/',
          notes: 'Follows rapid Army C-UAS IDIQ pace (D-Fend $200M, Dzyne $500M, CX2 $100M).'
        },
        {
          id: 'ANC-CN-TRUCE', date: '2027-01-10', dtg: '100001Z JAN 27', localPT: 'Sat Jan 9, 4:01 PM PST',
          shortTitle: 'China RE Truce Expiry (0001Z)', title: 'China MOFCOM temporary rare-earth export-control suspension expiry (0001Z / 0500Z JAN 27 boundary).',
          entity: 'REMX, MP, LMT, RTX, NOC, SOXX', category: 'Export Controls/Minerals', status: 'Confirmed',
          sourceTab: 'Weekday Monitor Feed', sourceText: 'China MOFCOM / S&P Global',
          sourceUrl: 'https://www.spglobal.com/energy/en/news-research/latest-news/metals/110926-china-extends-rare-earth-export-suspension-to-january-2027',
          notes: 'Key binary catalyst for heavy rare earths (Dy, Tb) and defense magnet input costs.'
        }
      ];
      curatedAnchors.forEach(pushEv);

      // 3. Dynamically parse ALL Weekday Monitor Feed rows for dated events
      for (const f of (d.monitorFeed || [])) {
        if (!f.date || !f.headline) continue;
        const srcUrl = safeUrl(f.source) || extractFirstUrl(f.source);
        pushEv({
          id: `WF-${f.dtg}-${normalizeKey(f.entity).slice(0,8)}`,
          date: f.date,
          dtg: f.dtg || `${f.date} (UTC)`,
          localPT: f.date,
          shortTitle: `${(f.entity || '').split('/')[0].trim().slice(0, 18)}: ${f.signalType.slice(0, 16)}`,
          title: f.headline,
          entity: f.entity,
          category: inferCalCategory(`${f.headline} ${f.section} ${f.entity}`, f.signalType),
          status: 'Logged Signal',
          sourceTab: 'Weekday Monitor Feed',
          sourceText: srcUrl ? new URL(srcUrl).hostname.replace(/^www\./, '') : (f.source || 'Weekday Feed'),
          sourceUrl: srcUrl,
          notes: `${f.keyFigures || ''} — ${f.takeaway || ''}`
        });
      }

      // 4. Dated items from Contract & Catalyst Log
      for (const ct of (d.contracts || [])) {
        if (!ct.date) continue;
        pushEv({
          id: `CT-${ct.date}-${normalizeKey(ct.entity).slice(0,8)}`,
          date: ct.date,
          dtg: `${ct.date.slice(8,10)}0000Z`,
          localPT: ct.date,
          shortTitle: `${ct.entity.split('(')[0].trim().slice(0, 16)}${ct.valueB ? ' $'+ct.valueB.toFixed(1)+'B' : ''}`,
          title: ct.details,
          entity: ct.entity,
          category: inferCalCategory(`${ct.details} ${ct.type}`, ct.type),
          status: ct.type || 'Logged',
          sourceTab: 'Contract & Catalyst Log',
          sourceText: ct.registry || 'Primary Registry',
          sourceUrl: ct.url || '',
          notes: ct.takeaway || ''
        });
      }

      return events.sort((a, b) => a.date.localeCompare(b.date) || String(a.dtg).localeCompare(String(b.dtg)));
    }

    function escapeIcs(s) {
      return String(s || '')
        .replace(/\\/g, '\\\\')
        .replace(/;/g, '\\;')
        .replace(/,/g, '\\,')
        .replace(/\r?\n/g, '\\n');
    }

    function buildIcsEventBlock(ev) {
      const dtClean = ev.date.replace(/-/g, '');
      const nextDay = (() => {
        const dt = new Date(ev.date + 'T00:00:00Z');
        dt.setUTCDate(dt.getUTCDate() + 1);
        return dt.toISOString().slice(0, 10).replace(/-/g, '');
      })();
      const uid = `${ev.id.replace(/[^a-zA-Z0-9-]/g, '')}-${dtClean}@gdci-tracker.local`;
      const descParts = [
        `DTG (UTC): ${ev.dtg}`,
        `Local (PT): ${ev.localPT}`,
        `Category: ${ev.category}`,
        `Entities: ${ev.entity}`,
        `Details: ${ev.title}`,
        ev.notes ? `Notes: ${ev.notes}` : '',
        ev.sourceUrl ? `Source: ${ev.sourceUrl}` : ''
      ].filter(Boolean).join('\n');

      return [
        'BEGIN:VEVENT',
        `UID:${uid}`,
        `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
        `DTSTART;VALUE=DATE:${dtClean}`,
        `DTEND;VALUE=DATE:${nextDay}`,
        `SUMMARY:${escapeIcs(`[${ev.category}] ${ev.shortTitle}`)}`,
        `DESCRIPTION:${escapeIcs(descParts)}`,
        ev.sourceUrl ? `URL:${ev.sourceUrl}` : '',
        'END:VEVENT'
      ].filter(Boolean).join('\r\n');
    }

    function downloadIcs(eventsList, filename) {
      if (!eventsList || !eventsList.length) {
        showToast('No events available to export.', 'warn');
        return;
      }
      const ics = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//GDCI Intelligence Tracker//Catalyst Calendar//EN',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        ...eventsList.map(buildIcsEventBlock),
        'END:VCALENDAR'
      ].join('\r\n');

      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(`Exported ${eventsList.length} event(s) to ${filename}.`, 'success');
    }

    function openCalEventDrawer(ev) {
      const cc = calCatColor(ev.category);
      const cd = formatCountdown(parseDtgUtc(ev.dtg) || new Date(ev.date + 'T23:59:00Z'));
      openDrawer({
        title: ev.shortTitle,
        subtitle: `${ev.dtg} • ${ev.localPT || ev.date}`,
        badges: [
          `<span class="rounded border ${cc.badge} px-2 py-0.5 text-[10px] font-medium">${esc(ev.category)}</span>`,
          `<span class="rounded border border-slate-700 bg-navy-800 px-2 py-0.5 text-[10px] text-slate-200">${esc(ev.sourceTab)}</span>`,
          `<span class="rounded border border-slate-700 bg-navy-950 px-2 py-0.5 font-mono text-[10px] ${cd.tone}">${cd.label}</span>`
        ],
        sections: [
          { type: 'kv', items: [['Date (UTC)', esc(ev.date)], ['Status', esc(ev.status)]] },
          { label: 'Full Event / Catalyst Description', value: ev.title },
          { label: 'Affected Entities / Tickers', value: ev.entity },
          { label: 'Impact / Analyst Note', value: ev.notes },
          { type: 'link', label: `Open Primary Source (${ev.sourceText || 'URL'})`, url: ev.sourceUrl }
        ]
      });
      // Append one-click .ics button inside drawer body
      const body = document.getElementById('drawer-body');
      const wrap = document.createElement('div');
      wrap.className = 'pt-2 border-t border-slate-800';
      wrap.innerHTML = `<button type="button" id="drawer-ics-btn" class="w-full rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-medium text-emerald-200 hover:bg-emerald-500/25 transition">Export This Event (.ics Calendar File)</button>`;
      body.appendChild(wrap);
      document.getElementById('drawer-ics-btn').addEventListener('click', () => {
        downloadIcs([ev], `gdci-${ev.date}-${normalizeKey(ev.shortTitle).replace(/\s+/g,'-').slice(0,24)}.ics`);
      });
    }

    function openDayEventsDrawer(dateStr, dayEvents) {
      openDrawer({
        title: `Events on ${dateStr}`,
        subtitle: `${dayEvents.length} consolidated catalyst(s)`,
        sections: dayEvents.map(ev => ({
          label: `${ev.dtg} • ${ev.category} (${ev.sourceTab})`,
          value: `${ev.title}${ev.entity ? ' — Entities: ' + ev.entity : ''}`
        }))
      });
      const body = document.getElementById('drawer-body');
      const wrap = document.createElement('div');
      wrap.className = 'space-y-2 pt-2 border-t border-slate-800';
      wrap.innerHTML = `<button type="button" id="day-ics-btn" class="w-full rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-medium text-emerald-200 hover:bg-emerald-500/25 transition">Export All ${dayEvents.length} Events on ${dateStr} (.ics)</button>`;
      body.appendChild(wrap);
      document.getElementById('day-ics-btn').addEventListener('click', () => downloadIcs(dayEvents, `gdci-day-${dateStr}.ics`));
    }

    function renderCatalysts() {
      const el = document.getElementById('tab-catalysts');
      const d = state.data;
      const allEvents = buildConsolidatedCalendarEvents(d);

      const filteredEvents = allEvents.filter(ev => {
        if (state.calCategory !== 'All' && ev.category !== state.calCategory) return false;
        return matchSearch(ev, state.search);
      });

      const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
      const nowDt = new Date();
      const TODAY_STR = `${nowDt.getFullYear()}-${String(nowDt.getMonth() + 1).padStart(2, '0')}-${String(nowDt.getDate()).padStart(2, '0')}`;
      const todayShortMonths = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      const todayBtnLabel = `Today (${todayShortMonths[nowDt.getMonth()]} ${nowDt.getDate()})`;

      const headerBar = `
        <!-- Top Controls: View Switcher + Month Jumps + Export Filtered .ics -->
        <div class="intel-card rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <div class="inline-flex rounded-lg border border-slate-700/80 bg-navy-950 p-0.5 text-xs">
              ${[['month','Month Grid'],['agenda','Agenda / Timeline'],['cards','Card List']].map(([k,lbl]) => `
                <button type="button" data-calview="${k}" class="rounded-md px-3 py-1 font-medium transition ${state.calView===k ? 'bg-sky-500/20 text-sky-200 border border-sky-500/40' : 'text-slate-400 hover:text-slate-200 border border-transparent'}">${lbl}</button>
              `).join('')}
            </div>

            <div class="flex flex-wrap items-center gap-1 text-[11px]">
              <button type="button" data-caljump="2026-11" class="rounded border px-2 py-1 ${state.calYear===2026 && state.calMonth===11 ? 'border-sky-400/50 bg-sky-500/15 text-sky-200' : 'border-slate-700 bg-navy-850 text-slate-300 hover:text-white'}">Dec 2026</button>
              <button type="button" data-caljump="2027-0" class="rounded border px-2 py-1 ${state.calYear===2027 && state.calMonth===0 ? 'border-sky-400/50 bg-sky-500/15 text-sky-200' : 'border-slate-700 bg-navy-850 text-slate-300 hover:text-white'}">Jan 2027</button>
              <button type="button" data-caljump="2027-1" class="rounded border px-2 py-1 ${state.calYear===2027 && state.calMonth===1 ? 'border-sky-400/50 bg-sky-500/15 text-sky-200' : 'border-slate-700 bg-navy-850 text-slate-300 hover:text-white'}">Feb 2027</button>
              <button type="button" data-caljump="2027-2" class="rounded border px-2 py-1 ${state.calYear===2027 && state.calMonth===2 ? 'border-sky-400/50 bg-sky-500/15 text-sky-200' : 'border-slate-700 bg-navy-850 text-slate-300 hover:text-white'}">Mar 2027</button>
              <button type="button" id="cal-today-btn" class="rounded border border-emerald-500/35 bg-emerald-500/10 px-2 py-1 text-emerald-300 hover:bg-emerald-500/20">${todayBtnLabel}</button>
            </div>
          </div>

          <div class="flex items-center gap-2 text-xs">
            <span class="font-mono text-[11px] text-slate-400">${filteredEvents.length} events consolidated</span>
            <button type="button" id="cal-export-all" class="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/25 transition">
              <span>Export Filtered .ics</span>
            </button>
          </div>
        </div>

        <!-- Category / Domain Filter Pills -->
        <div class="flex flex-wrap items-center gap-1.5">
          ${CAL_CATEGORIES.map(cat => {
            const cnt = cat === 'All' ? allEvents.length : allEvents.filter(x => x.category === cat).length;
            const active = state.calCategory === cat;
            const cc = calCatColor(cat);
            return `<button type="button" data-calcat="${esc(cat)}" class="rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${active ? (cat==='All' ? 'border-sky-400/60 bg-sky-500/20 text-sky-100' : cc.badge) : 'border-slate-700/80 bg-navy-850 text-slate-400 hover:text-slate-200'}">${esc(cat)} <span class="opacity-70 font-mono">(${cnt})</span></button>`;
          }).join('')}
        </div>

        <!-- Recurring Weekday Signal Banner -->
        <div class="rounded-lg border border-sky-500/25 bg-sky-500/5 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-sky-200/90">
          <div><strong class="font-mono">2200Z (Weekdays)</strong> • Mon–Fri, 2:00 PM PST / 5:00 PM EST — Recurring Defense.gov daily contract awards release ($7.5M+ awards, FMS notices).</div>
          <a href="https://www.defense.gov/News/Contracts/" target="_blank" rel="noopener noreferrer" class="text-sky-300 hover:text-sky-100 font-medium whitespace-nowrap">Defense.gov ↗</a>
        </div>
      `;

      let mainContent = '';
      if (state.calView === 'month') {
        const y = state.calYear, m = state.calMonth;
        const firstDay = new Date(Date.UTC(y, m, 1)).getUTCDay();
        const daysInMonth = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
        const prefix = `${y}-${String(m + 1).padStart(2, '0')}`;

        const cells = [];
        for (let i = 0; i < firstDay; i++) {
          cells.push('<div class="min-h-[104px] border-r border-b border-slate-800/70 bg-navy-950/35 p-1.5"></div>');
        }
        for (let day = 1; day <= daysInMonth; day++) {
          const dateStr = `${prefix}-${String(day).padStart(2, '0')}`;
          const dayEvs = filteredEvents.filter(e => e.date === dateStr);
          const isToday = dateStr === TODAY_STR;
          cells.push(`
            <div class="min-h-[104px] border-r border-b border-slate-800/70 p-1.5 flex flex-col gap-1 ${isToday ? 'bg-sky-500/10 ring-1 ring-inset ring-sky-400/50' : 'bg-navy-900/50 hover:bg-navy-850/70'} transition">
              <div class="flex items-center justify-between">
                <span class="font-mono text-[11px] font-semibold ${isToday ? 'text-sky-300' : 'text-slate-400'} ${dayEvs.length ? 'cursor-pointer hover:text-white' : ''}" ${dayEvs.length ? `data-day="${dateStr}"` : ''}>
                  ${day}${isToday ? ' <span class="ml-1 rounded bg-sky-500/30 px-1 py-0.2 text-[9px] text-sky-100">TODAY</span>' : ''}
                </span>
                ${dayEvs.length > 0 ? `<span class="font-mono text-[9px] text-slate-500">${dayEvs.length}</span>` : ''}
              </div>
              <div class="space-y-1">
                ${dayEvs.slice(0, 3).map(ev => {
                  const cc = calCatColor(ev.category);
                  return `<button type="button" data-evid="${esc(ev.id)}" class="w-full text-left rounded border px-1.5 py-0.5 text-[10px] leading-tight truncate flex items-center gap-1 hover:brightness-125 transition ${cc.pill}" title="${esc(ev.dtg + ' — ' + ev.title)}">
                    <span class="h-1.5 w-1.5 shrink-0 rounded-full ${cc.dot}"></span>
                    <span class="truncate">${esc(ev.shortTitle)}</span>
                  </button>`;
                }).join('')}
                ${dayEvs.length > 3 ? `<button type="button" data-day="${dateStr}" class="w-full text-left text-[10px] font-mono text-sky-400 hover:text-sky-200 px-1">+${dayEvs.length - 3} more…</button>` : ''}
              </div>
            </div>
          `);
        }

        mainContent = `
          <div class="intel-card rounded-xl overflow-hidden">
            <div class="flex items-center justify-between border-b border-slate-800 px-4 py-2.5 bg-navy-950/70">
              <button type="button" id="cal-prev-mo" class="rounded border border-slate-700 bg-navy-850 px-2.5 py-1 text-xs text-slate-300 hover:text-white">← Prev</button>
              <h2 class="text-sm font-semibold text-slate-100 tracking-tight">${monthNames[m]} ${y}</h2>
              <button type="button" id="cal-next-mo" class="rounded border border-slate-700 bg-navy-850 px-2.5 py-1 text-xs text-slate-300 hover:text-white">Next →</button>
            </div>
            <div class="overflow-x-auto thin-scroll">
              <div class="min-w-[720px]">
                <div class="grid grid-cols-7 border-b border-slate-800 bg-navy-950/50 text-center text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  <div class="py-2 border-r border-slate-800/70">Sun</div>
                  <div class="py-2 border-r border-slate-800/70">Mon</div>
                  <div class="py-2 border-r border-slate-800/70">Tue</div>
                  <div class="py-2 border-r border-slate-800/70">Wed</div>
                  <div class="py-2 border-r border-slate-800/70">Thu</div>
                  <div class="py-2 border-r border-slate-800/70">Fri</div>
                  <div class="py-2">Sat</div>
                </div>
                <div class="grid grid-cols-7">${cells.join('')}</div>
              </div>
            </div>
          </div>
        `;
      } else if (state.calView === 'agenda') {
        const grouped = {};
        for (const ev of filteredEvents) {
          const mk = ev.date.slice(0, 7);
          if (!grouped[mk]) grouped[mk] = [];
          grouped[mk].push(ev);
        }
        const keys = Object.keys(grouped).sort();
        mainContent = `
          <div class="space-y-4">
            ${keys.map(mk => {
              const [yy, mm] = mk.split('-').map(Number);
              return `
                <div class="intel-card rounded-xl overflow-hidden">
                  <div class="border-b border-slate-800 bg-navy-950/70 px-4 py-2 text-xs font-semibold text-sky-300 uppercase tracking-wider">
                    ${monthNames[mm - 1]} ${yy} (${grouped[mk].length})
                  </div>
                  <div class="divide-y divide-slate-800/70">
                    ${grouped[mk].map(ev => {
                      const cc = calCatColor(ev.category);
                      const cd = formatCountdown(parseDtgUtc(ev.dtg) || new Date(ev.date + 'T23:59:00Z'));
                      return `
                        <div class="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-800/35 cursor-pointer transition" data-evid="${esc(ev.id)}">
                          <div class="flex items-start gap-3 min-w-0">
                            <div class="shrink-0 w-28 font-mono text-[11px] font-semibold text-sky-300">${esc(ev.dtg)}<div class="text-[10px] font-normal text-slate-400">${esc(ev.date)}</div></div>
                            <div class="min-w-0">
                              <div class="flex flex-wrap items-center gap-1.5 mb-0.5">
                                <span class="rounded border ${cc.badge} px-1.5 py-0.5 text-[10px] font-medium">${esc(ev.category)}</span>
                                <span class="rounded border border-slate-700 bg-navy-800 px-1.5 py-0.5 text-[10px] text-slate-300">${esc(ev.sourceTab)}</span>
                              </div>
                              <div class="text-xs font-semibold text-slate-100">${esc(ev.shortTitle)}</div>
                              <div class="text-[11px] text-slate-300 line-clamp-1">${esc(ev.title)}</div>
                            </div>
                          </div>
                          <div class="flex items-center gap-2 shrink-0" data-stop-prop="1">
                            <span class="font-mono text-[11px] tabular-nums dtg-countdown ${cd.tone}" data-dtg="${esc(ev.dtg)}">${cd.label}</span>
                            <button type="button" data-ics-one="${esc(ev.id)}" class="rounded border border-emerald-500/35 bg-emerald-500/10 px-2 py-1 text-[10px] text-emerald-300 hover:bg-emerald-500/20">.ics</button>
                          </div>
                        </div>`;
                    }).join('')}
                  </div>
                </div>`;
            }).join('')}
          </div>`;
      } else {
        mainContent = `
          <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            ${filteredEvents.map(ev => {
              const cc = calCatColor(ev.category);
              const cd = formatCountdown(parseDtgUtc(ev.dtg) || new Date(ev.date + 'T23:59:00Z'));
              return `
                <article class="intel-card intel-card-hover rounded-xl p-4 flex flex-col justify-between gap-3 cursor-pointer transition" data-evid="${esc(ev.id)}">
                  <div class="space-y-2">
                    <div class="flex items-start justify-between gap-2">
                      <div>
                        <div class="font-mono text-sm font-bold text-sky-300">${esc(ev.dtg)}</div>
                        <div class="text-[11px] text-slate-400">${esc(ev.localPT || ev.date)}</div>
                      </div>
                      <span class="shrink-0 font-mono text-[11px] tabular-nums dtg-countdown ${cd.tone}" data-dtg="${esc(ev.dtg)}">${cd.label}</span>
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5">
                      <span class="rounded border ${cc.badge} px-1.5 py-0.5 text-[10px] font-medium">${esc(ev.category)}</span>
                      <span class="rounded border border-slate-700 bg-navy-800 px-1.5 py-0.5 text-[10px] text-slate-300">${esc(ev.sourceTab)}</span>
                    </div>
                    <h3 class="text-xs font-semibold text-slate-100">${esc(ev.shortTitle)}</h3>
                    <p class="text-xs text-slate-300 line-clamp-2">${esc(ev.title)}</p>
                  </div>
                  <div class="flex items-center justify-between border-t border-slate-800/80 pt-2 text-[11px]" data-stop-prop="1">
                    <button type="button" data-ics-one="${esc(ev.id)}" class="rounded border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-300 hover:bg-emerald-500/20">Export .ics</button>
                    ${safeUrl(ev.sourceUrl) ? `<a href="${esc(safeUrl(ev.sourceUrl))}" target="_blank" rel="noopener noreferrer" class="text-sky-400 hover:text-sky-300">Source ↗</a>` : `<span class="text-slate-500">${esc(ev.sourceText)}</span>`}
                  </div>
                </article>`;
            }).join('')}
          </div>`;
      }

      el.innerHTML = headerBar + mainContent;

      // Wire events
      el.querySelectorAll('[data-calview]').forEach(btn => btn.addEventListener('click', () => {
        state.calView = btn.dataset.calview; renderCatalysts();
      }));
      el.querySelectorAll('[data-caljump]').forEach(btn => btn.addEventListener('click', () => {
        const [yy, mm] = btn.dataset.caljump.split('-').map(Number);
        state.calYear = yy; state.calMonth = mm; state.calView = 'month'; renderCatalysts();
      }));
      document.getElementById('cal-today-btn').addEventListener('click', () => {
        const t = new Date();
        state.calYear = t.getFullYear(); state.calMonth = t.getMonth(); state.calView = 'month'; renderCatalysts();
      });
      el.querySelectorAll('[data-calcat]').forEach(btn => btn.addEventListener('click', () => {
        state.calCategory = btn.dataset.calcat; renderCatalysts();
      }));
      document.getElementById('cal-export-all').addEventListener('click', () => {
        downloadIcs(filteredEvents, `gdci-catalysts-${state.calCategory.toLowerCase().replace(/[^a-z0-9]+/g,'-')}.ics`);
      });
      const prevBtn = document.getElementById('cal-prev-mo');
      if (prevBtn) prevBtn.addEventListener('click', () => {
        state.calMonth--;
        if (state.calMonth < 0) { state.calMonth = 11; state.calYear--; }
        renderCatalysts();
      });
      const nextBtn = document.getElementById('cal-next-mo');
      if (nextBtn) nextBtn.addEventListener('click', () => {
        state.calMonth++;
        if (state.calMonth > 11) { state.calMonth = 0; state.calYear++; }
        renderCatalysts();
      });
      el.querySelectorAll('[data-evid]').forEach(node => {
        node.addEventListener('click', e => {
          if (e.target.closest('[data-stop-prop]')) return;
          const ev = allEvents.find(x => x.id === node.dataset.evid);
          if (ev) openCalEventDrawer(ev);
        });
      });
      el.querySelectorAll('[data-day]').forEach(node => {
        node.addEventListener('click', e => {
          e.stopPropagation();
          const dayEvs = filteredEvents.filter(x => x.date === node.dataset.day);
          if (dayEvs.length) openDayEventsDrawer(node.dataset.day, dayEvs);
        });
      });
      el.querySelectorAll('[data-ics-one]').forEach(btn => {
        btn.addEventListener('click', e => {
          e.stopPropagation();
          const ev = allEvents.find(x => x.id === btn.dataset.icsOne);
          if (ev) downloadIcs([ev], `gdci-${ev.date}-${normalizeKey(ev.shortTitle).replace(/\s+/g,'-').slice(0,24)}.ics`);
        });
      });
    }

    // =========================================================================

export { CAL_CATEGORIES, calCatColor, inferCalCategory, buildConsolidatedCalendarEvents, renderCatalysts };
