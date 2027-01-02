// GTRAX — Compact Sweep Delta & OSINT Feed Health Strip (ARC-068)
// Strictly read-only client-side loader for ./data/osint_feeds.json.
// Never synthesizes fake live readings; honestly displays "Pending key" / "No live feed yet".
import { esc } from './utils.js?v=3.0b10';

const STATUS_STYLE = {
  ok: 'border-[#2F7D57] bg-[#102019] text-[#54A47D]',
  pending_key: 'border-[#9E7A38] bg-[#221B10] text-[#E6C987]',
  degraded: 'border-[#9E3A41] bg-[#1F0F12] text-[#E07A80]',
  rate_limited: 'border-[#f5c542] bg-[#1D1808] text-[#f5c542]',
  error: 'border-[#9E3A41] bg-[#2A0D10] text-[#F4D5D7]',
  not_run: 'border-[#2A2A32] bg-[#0D0D10] text-[#8E8E98]',
};

const STATUS_LABEL = {
  ok: 'OK',
  pending_key: 'Pending key',
  degraded: 'Degraded',
  rate_limited: '429',
  error: 'Error',
  not_run: 'No live feed yet',
};

let _cachedFeeds = null;
let _loading = false;

async function fetchOsintFeeds() {
  if (_cachedFeeds) return _cachedFeeds;
  if (_loading) return null;
  _loading = true;
  try {
    const resp = await fetch('./data/osint_feeds.json?v=3.0b10', { cache: 'no-store' });
    if (!resp.ok) return null;
    _cachedFeeds = await resp.json();
    return _cachedFeeds;
  } catch {
    return null;
  } finally {
    _loading = false;
  }
}

export function renderSweepDeltaInto(el) {
  if (!el) return;
  const apply = (data) => {
    if (!data) {
      el.innerHTML = `<div class="pt-1.5 border-t border-[#1E1E24] font-mono text-[9px] text-[#6E6E7A]">OSINT SWEEP DELTA: No live feed yet — run <code>osint-feeds.yml</code> workflow to populate <code>./data/osint_feeds.json</code>.</div>`;
      return;
    }
    const sd = data.sweepDelta || {};
    const tc = sd.tierCounts || {};
    const feeds = Array.isArray(data.feedHealth) ? data.feedHealth : [];
    const pills = feeds.map(f => {
      const st = f.status || 'not_run';
      const cls = STATUS_STYLE[st] || STATUS_STYLE.not_run;
      const lbl = STATUS_LABEL[st] || st;
      return `<span class="px-1.5 py-0.5 border text-[8.5px] font-mono uppercase ${cls}" title="${esc(f.note || '')}">${esc(f.label || f.sourceId)}: ${esc(lbl)}</span>`;
    }).join('');

    el.innerHTML = `
      <div class="pt-1.5 border-t border-[#1E1E24] flex flex-wrap items-center justify-between gap-2 font-mono text-[9px]">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-[#8E8E98] uppercase tracking-wider">SWEEP DELTA:</span>
          <span class="px-1.5 py-0.5 border border-[#ff5a5f]/70 bg-[#241013] text-[#ff8a8e]">FLASH ${Number(tc.FLASH || 0)}</span>
          <span class="px-1.5 py-0.5 border border-[#f5c542]/70 bg-[#1D1808] text-[#f5c542]">PRIORITY ${Number(tc.PRIORITY || 0)}</span>
          <span class="px-1.5 py-0.5 border border-[#2A2A32] bg-[#0D0D10] text-[#C7C7CF]">ROUTINE ${Number(tc.ROUTINE || 0)}</span>
          <span class="text-[#6E6E7A]">+${Number(sd.newItems || 0)} new · ↑${Number(sd.escalated || 0)} · ↓${Number(sd.deescalated || 0)}</span>
        </div>
        <div class="flex flex-wrap items-center gap-1">${pills}</div>
      </div>
    `;
  };

  if (_cachedFeeds) apply(_cachedFeeds);
  else {
    el.innerHTML = `<div class="pt-1.5 border-t border-[#1E1E24] font-mono text-[9px] text-[#6E6E7A]">OSINT SWEEP DELTA: Checking feed health…</div>`;
    fetchOsintFeeds().then(apply);
  }
}

export function hydrateSweepDeltaSlot() {
  const el = document.getElementById('sweep-delta-slot');
  if (el) renderSweepDeltaInto(el);
}
