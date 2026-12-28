// GTRAX — Decision-Workspace Pulse Strip ("What Changed + Next 30/90-Day Catalysts")
// Integrates freshness/decay badges, net-new 24h/7d deltas, upcoming catalyst countdowns,
// ARC-050/ARC-051 framing cue, and Role-Based Lens emphasis (ALL | MILITARY | CAPITAL | POLICY).
import { esc } from './utils.js?v=2.54';
import { computeDeltaCounts, freshnessBadgeHtml, parseGtraxDate } from './freshness.js?v=2.55';
import { hydrateSweepDeltaSlot } from './sweep_delta.js?v=2.55';

function inferMomentum(text) {
  const s = String(text || '').toLowerCase();
  if (/ban|expir|hearing|charge|cdsa|smuggl|escalat|strike|warning|shutdown|deadline|shock|critical/.test(s)) {
    return { label: 'ACCELERATING', cls: 'border-[#ff5a5f]/60 bg-[#241013] text-[#ff8a8e]' };
  }
  if (/suspend|ceasefire|delay|cool|pause|eas|waiver|truce/.test(s)) {
    return { label: 'COOLING', cls: 'border-[#4aa3ff]/60 bg-[#0D1826] text-[#8ec5ff]' };
  }
  return { label: 'HOLDING', cls: 'border-[#f5c542]/60 bg-[#1D1808] text-[#f5c542]' };
}

function getLensCue(lens) {
  const l = String(lens || 'all').toLowerCase();
  if (l === 'military') {
    return {
      tag: 'MILITARY LENS',
      note: 'DTG timelines, echelon posture, chokepoints & adversary force-readiness deltas.',
      border: 'border-[#9E7A38]/55',
      text: 'text-[#E6C987]',
    };
  }
  if (l === 'capital') {
    return {
      tag: 'CAPITAL LENS',
      note: 'Supply-chain bottlenecks, production ramps, earnings DTGs & exposed tickers.',
      border: 'border-[#2F7D57]/55',
      text: 'text-[#7ee8b2]',
    };
  }
  if (l === 'policymaker') {
    return {
      tag: 'POLICY LENS',
      note: 'Export controls, sanctions, allied posture, legislative deadlines & ARC-050/051 framing.',
      border: 'border-[#5D7F9E]/55',
      text: 'text-[#A9B4DF]',
    };
  }
  return {
    tag: 'UNIFIED WORKSPACE',
    note: 'Live delta pulse across Military, Capital & Policy pillars · ARC-050/051 verified.',
    border: 'border-[#00d4ff]/40',
    text: 'text-[#00d4ff]',
  };
}

export function renderPulseStripHtml(data, activeLens = 'all', nowMs = Date.now()) {
  if (!data) return '';
  const meta = data.meta || {};
  const snapTs = meta.updatedAt || meta.snapshotTimestamp || meta.lastSyncedDtg || '';
  const feedDelta = computeDeltaCounts(data.monitorFeed || [], ['date', 'dtg'], nowMs);
  const archDelta = computeDeltaCounts(data.archive || [], ['dtg', 'date'], nowMs);

  const innCount = Array.isArray(data.innovationPortfolio)
    ? data.innovationPortfolio.length
    : (Array.isArray(data.innovationPortfolio?.items) ? data.innovationPortfolio.items.length : 48);

  // Latest archive ID (sorted numerically by ARC-NNN if available)
  const latestArc = [...(data.archive || [])]
    .sort((a, b) => {
      const na = parseInt(String(a.id || '').replace(/\D+/g, ''), 10) || 0;
      const nb = parseInt(String(b.id || '').replace(/\D+/g, ''), 10) || 0;
      return nb - na;
    })[0];

  // Upcoming 30-day & 90-day catalysts
  const upcoming = (data.catalysts || [])
    .map(c => {
      const dt = parseGtraxDate(c.date || c.dtg);
      if (!dt) return null;
      const daysOut = (dt.getTime() - nowMs) / 86400000;
      if (daysOut < -0.5 || daysOut > 95) return null;
      const title = c.event || c.title || c.catalyst || c.headline || '';
      return { raw: c, dt, daysOut, title, momentum: inferMomentum(`${title} ${c.impact || ''} ${c.category || ''}`) };
    })
    .filter(Boolean)
    .sort((a, b) => a.daysOut - b.daysOut);

  const next30Count = upcoming.filter(x => x.daysOut <= 30.5).length;
  const next90Count = upcoming.length;
  const topCats = upcoming.slice(0, 4);

  const lensCue = getLensCue(activeLens);

  setTimeout(hydrateSweepDeltaSlot, 0);
  return `
    <section id="workspace-pulse-strip" class="bg-[#08080A] border ${lensCue.border} px-3 py-2.5 space-y-2" aria-label="Decision-Workspace Pulse Strip">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E1E24] pb-2">
        <div class="flex flex-wrap items-center gap-2">
          <span class="font-mono text-[10px] font-semibold uppercase tracking-wider ${lensCue.text}">● PULSE: WHAT CHANGED &amp; NEXT 30/90D</span>
          ${freshnessBadgeHtml(snapTs, { prefix: 'SNAPSHOT', nowMs })}
          <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] font-mono text-[8.5px] uppercase text-[#8E8E98]">UNCLASSIFIED // OSINT · ARC-050/051</span>
        </div>
        <div class="flex flex-wrap items-center gap-1.5 font-mono text-[9px] text-[#8E8E98]">
          <span class="px-1.5 py-0.5 border border-[#1E1E24] bg-[#0D0D10] ${lensCue.text}">${esc(lensCue.tag)}</span>
          <span class="hidden lg:inline">${esc(lensCue.note)}</span>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch">
        <!-- What Changed (24h / 7d Deltas) -->
        <div class="lg:col-span-4 bg-[#0D0D10] border border-[#1E1E24] p-2.5 flex flex-col justify-between gap-1.5">
          <div class="flex items-center justify-between gap-2">
            <span class="font-mono text-[9px] uppercase tracking-wider text-[#8E8E98]">What Changed (24h / 7d)</span>
            ${latestArc ? `<button type="button" data-jump="archive" class="font-mono text-[9px] text-[#00d4ff] hover:underline">${esc(latestArc.id)} →</button>` : ''}
          </div>
          <div class="grid grid-cols-3 gap-1.5 font-mono">
            <button type="button" data-jump="monitor" class="text-left bg-[#08080A] border border-[#1E1E24] hover:border-[#00d4ff]/50 px-2 py-1">
              <div class="text-[8px] text-[#5E5E68]">FEED 24H</div>
              <div class="text-xs font-semibold text-[#43d98a] tabular-nums">+${feedDelta.last24h}</div>
            </button>
            <button type="button" data-jump="monitor" class="text-left bg-[#08080A] border border-[#1E1E24] hover:border-[#00d4ff]/50 px-2 py-1">
              <div class="text-[8px] text-[#5E5E68]">FEED 7D</div>
              <div class="text-xs font-semibold text-[#00d4ff] tabular-nums">+${feedDelta.last7d}</div>
            </button>
            <button type="button" data-jump="supply" class="text-left bg-[#08080A] border border-[#1E1E24] hover:border-[#00d4ff]/50 px-2 py-1">
              <div class="text-[8px] text-[#5E5E68]">INN-* LIVE</div>
              <div class="text-xs font-semibold text-[#E8E8EC] tabular-nums">${innCount}</div>
            </button>
          </div>
          <div class="font-mono text-[8.5px] text-[#5E5E68] truncate">
            Archive 7d: +${archDelta.last7d} · ${next30Count} catalysts &le;30d · ${next90Count} &le;90d
          </div>
        </div>

        <!-- Next 30/90-Day Catalyst Countdowns -->
        <div class="lg:col-span-8 bg-[#0D0D10] border border-[#1E1E24] p-2.5 space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <span class="font-mono text-[9px] uppercase tracking-wider text-[#8E8E98]">Next 30 / 90-Day Catalyst Countdowns</span>
            <button type="button" data-jump="catalysts" class="font-mono text-[9px] text-[#00d4ff] hover:underline">Full DTG Calendar →</button>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            ${topCats.length ? topCats.map(item => {
              const dLabel = item.daysOut <= 0.5 ? 'TODAY' : `T-${Math.ceil(item.daysOut)}d`;
              const shortTitle = item.title.length > 78 ? item.title.slice(0, 75) + '…' : item.title;
              return `
                <button type="button" data-jump="catalysts" class="text-left bg-[#08080A] border border-[#1E1E24] hover:border-[#2F3A4A] px-2 py-1.5 flex flex-col gap-1 transition">
                  <div class="flex items-center justify-between gap-1.5 font-mono text-[8.5px]">
                    <span class="text-[#E6C987] font-semibold tabular-nums">${esc(dLabel)} · ${esc(item.dt.toISOString().slice(0, 10))}</span>
                    <span class="px-1 py-0.2 border text-[7.5px] ${item.momentum.cls}">${esc(item.momentum.label)}</span>
                  </div>
                  <div class="text-[10px] text-[#E8E8EC]/90 leading-snug line-clamp-2">${esc(shortTitle)}</div>
                </button>
              `;
            }).join('') : `<div class="col-span-full text-[10px] font-mono text-[#8E8E98] py-2">No dated catalysts in next 90 days.</div>`}
          </div>
        </div>
      </div>
      <div id="sweep-delta-slot"></div>
    </section>
  `;
}
