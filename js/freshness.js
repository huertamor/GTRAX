// GTRAX — Shared Data Freshness, Decay & Delta Utility
// Computes age relative to current UTC time and emits crisp LIVE / ≤7d / AGING >14d / STALE >30d pills.
import { esc, parseDtgUtc } from './utils.js?v=3.0b11';

const MONTH_MAP = {
  JAN: 0, FEB: 1, MAR: 2, APR: 3, MAY: 4, JUN: 5,
  JUL: 6, AUG: 7, SEP: 8, OCT: 9, NOV: 10, DEC: 11,
};

/**
 * Parses ISO-8601 strings, YYYY-MM-DD dates, DD MMM YYYY strings, or military DTG (DDHHMMZ MMM YY).
 * Returns a UTC Date or null.
 */
export function parseGtraxDate(input) {
  if (!input) return null;
  if (input instanceof Date) return Number.isNaN(input.getTime()) ? null : input;
  const raw = String(input).trim();
  if (!raw) return null;

  // 1. Standard military DTG (e.g. "261955Z DEC 26")
  const dtg = parseDtgUtc(raw.toUpperCase());
  if (dtg) return dtg;

  // 2. ISO-8601 timestamp or YYYY-MM-DD prefix
  const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2})(?::(\d{2}))?(Z|[+-]\d{2}:?\d{2})?)?/i);
  if (isoMatch) {
    const dt = new Date(raw.includes('T') || raw.includes('Z') ? raw : `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}T00:00:00Z`);
    if (!Number.isNaN(dt.getTime())) return dt;
  }

  // 3. Human date like "27 Dec 2026" or "Dec 27, 2026"
  const dm = raw.toUpperCase().match(/\b(\d{1,2})\s+([A-Z]{3})[A-Z]*\s+(\d{2,4})\b/);
  if (dm && MONTH_MAP[dm[2]] !== undefined) {
    const yr = dm[3].length === 2 ? 2000 + parseInt(dm[3], 10) : parseInt(dm[3], 10);
    return new Date(Date.UTC(yr, MONTH_MAP[dm[2]], parseInt(dm[1], 10), 0, 0, 0));
  }
  const md = raw.toUpperCase().match(/\b([A-Z]{3})[A-Z]*\s+(\d{1,2}),?\s+(\d{2,4})\b/);
  if (md && MONTH_MAP[md[1]] !== undefined) {
    const yr = md[3].length === 2 ? 2000 + parseInt(md[3], 10) : parseInt(md[3], 10);
    return new Date(Date.UTC(yr, MONTH_MAP[md[1]], parseInt(md[2], 10), 0, 0, 0));
  }

  const fallback = new Date(raw);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

export function computeAgeDays(input, nowMs = Date.now()) {
  const dt = parseGtraxDate(input);
  if (!dt) return null;
  const diffDays = (nowMs - dt.getTime()) / 86400000;
  return diffDays < 0 ? 0 : diffDays;
}

export function getFreshnessMeta(input, nowMs = Date.now()) {
  const dt = parseGtraxDate(input);
  if (!dt) {
    return {
      tier: 'unknown',
      label: 'UNDATED',
      shortLabel: '—',
      ageDays: null,
      badgeClass: 'border-[#2A2A32] bg-[#0D0D10] text-[#8E8E98]',
      dotClass: 'bg-[#5E5E68]',
      title: 'No parseable timestamp',
    };
  }
  const ageDays = Math.max(0, (nowMs - dt.getTime()) / 86400000);
  const ageInt = Math.floor(ageDays);
  const isoStr = dt.toISOString().slice(0, 16).replace('T', ' ') + 'Z';

  if (ageDays < 1) {
    return {
      tier: 'live',
      label: 'LIVE',
      shortLabel: 'LIVE',
      ageDays,
      badgeClass: 'border-[#43d98a]/65 bg-[#0D1E16] text-[#43d98a]',
      dotClass: 'bg-[#43d98a]',
      title: `Updated <24h ago (${isoStr})`,
    };
  }
  if (ageDays <= 7) {
    return {
      tier: 'fresh',
      label: `≤7d`,
      shortLabel: `${ageInt}d`,
      ageDays,
      badgeClass: 'border-[#00d4ff]/60 bg-[#071A21] text-[#00d4ff]',
      dotClass: 'bg-[#00d4ff]',
      title: `Updated ${ageInt}d ago (${isoStr})`,
    };
  }
  if (ageDays <= 14) {
    return {
      tier: 'current',
      label: `${ageInt}d`,
      shortLabel: `${ageInt}d`,
      ageDays,
      badgeClass: 'border-[#5D7F9E]/60 bg-[#0D131B] text-[#A9B4DF]',
      dotClass: 'bg-[#5D7F9E]',
      title: `Updated ${ageInt}d ago (${isoStr})`,
    };
  }
  if (ageDays <= 30) {
    return {
      tier: 'aging',
      label: 'AGING >14d',
      shortLabel: '>14d',
      ageDays,
      badgeClass: 'border-[#f5c542]/65 bg-[#1D1808] text-[#f5c542]',
      dotClass: 'bg-[#f5c542]',
      title: `Aging data — ${ageInt}d old (${isoStr})`,
    };
  }
  return {
    tier: 'stale',
    label: 'STALE >30d',
    shortLabel: '>30d',
    ageDays,
    badgeClass: 'border-[#ff5a5f]/65 bg-[#241013] text-[#ff8a8e]',
    dotClass: 'bg-[#ff5a5f]',
    title: `Stale data — ${ageInt}d old (${isoStr})`,
  };
}

export function freshnessBadgeHtml(input, opts = {}) {
  const { prefix = '', compact = false, nowMs = Date.now(), extraClass = '' } = opts;
  const meta = getFreshnessMeta(input, nowMs);
  const text = compact ? meta.shortLabel : meta.label;
  return `<span class="inline-flex items-center gap-1 px-1.5 py-0.5 border font-mono text-[8.5px] uppercase tracking-wider whitespace-nowrap ${meta.badgeClass} ${extraClass}" title="${esc(meta.title)}"><span class="w-1.5 h-1.5 rounded-full ${meta.dotClass}"></span>${prefix ? `${esc(prefix)} ` : ''}${esc(text)}</span>`;
}

export function computeDeltaCounts(items, dateFields = ['date', 'dtg', 'lastUpdated'], nowMs = Date.now()) {
  const list = Array.isArray(items) ? items : [];
  let last24h = 0;
  let last7d = 0;
  for (const it of list) {
    if (!it || typeof it !== 'object') continue;
    let dt = null;
    for (const f of dateFields) {
      if (it[f]) {
        dt = parseGtraxDate(it[f]);
        if (dt) break;
      }
    }
    if (!dt) continue;
    const ageDays = (nowMs - dt.getTime()) / 86400000;
    if (ageDays >= -0.5 && ageDays <= 1.2) last24h++;
    if (ageDays >= -0.5 && ageDays <= 7.2) last7d++;
  }
  return { last24h, last7d, total: list.length };
}
