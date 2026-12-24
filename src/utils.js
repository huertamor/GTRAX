import { MONTHS, state } from './config.js';

// =========================================================================
export function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}
export function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
export function safeUrl(url) {
  const s = String(url || '').trim();
  return /^https?:\/\//i.test(s) ? s : '';
}
// Unicode-safe normalization key so Cyrillic/Persian/Arabic/Latin never collide
export function normalizeKey(s) {
  return String(s || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}
export function extractFirstUrl(s) {
  const m = String(s || '').match(/https?:\/\/[^\s)`"']+/i);
  return m ? m[0].replace(/[.,;]+$/, '') : '';
}
export function cleanNum(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  const cleaned = String(v).replace(/[$,%\sx]/gi, '').replace(/,/g, '').trim();
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}
export function fmtUsd(v, digits = 2) {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  return '$' + v.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
export function fmtPrice(v) {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  if (Math.abs(v) >= 10000) return v.toLocaleString('en-US', { maximumFractionDigits: 0 });
  if (Math.abs(v) >= 1000) return v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
export function fmtPct(v, showSign = true, isRatio = true) {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  const pct = isRatio ? v * 100 : v;
  const sign = showSign && pct > 0 ? '+' : '';
  return `${sign}${pct.toFixed(2)}%`;
}
export function fmtBillions(v) {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  return `$${v.toFixed(2)}B`;
}
export function chgClass(v) {
  if (v === null || v === undefined || !Number.isFinite(v)) return 'text-slate-400';
  if (v > 0) return 'text-emerald-400';
  if (v < 0) return 'text-rose-400';
  return 'text-slate-300';
}
export function uniqueVals(arr, key) {
  return [...new Set(arr.map(x => x[key]).filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b)));
}
export function matchSearch(obj, q) {
  if (!q) return true;
  const needle = q.toLowerCase();
  return Object.values(obj).some(v => v !== null && v !== undefined && String(v).toLowerCase().includes(needle));
}
export function sortRows(rows, sortCfg) {
  const { key, dir } = sortCfg;
  const mult = dir === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const av = a[key], bv = b[key];
    const aNull = av === null || av === undefined || av === '';
    const bNull = bv === null || bv === undefined || bv === '';
    if (aNull && bNull) return 0;
    if (aNull) return 1;
    if (bNull) return -1;
    if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * mult;
    return String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: 'base' }) * mult;
  });
}
export function sortArrow(tableKey, colKey) {
  const cfg = state.sort[tableKey];
  if (!cfg || cfg.key !== colKey) return '<span class="ml-1 text-slate-600">↕</span>';
  return cfg.dir === 'asc'
    ? '<span class="ml-1 text-sky-400">↑</span>'
    : '<span class="ml-1 text-sky-400">↓</span>';
}
export function showToast(msg, tone = 'info') {
  const el = document.getElementById('toast-bar');
  const border = tone === 'success' ? 'border-emerald-500/40 text-emerald-200'
    : tone === 'warn' ? 'border-amber-500/40 text-amber-200'
    : tone === 'error' ? 'border-rose-500/40 text-rose-200'
    : 'border-sky-500/40 text-sky-100';
  el.className = `fixed bottom-5 right-5 z-50 max-w-sm rounded-lg border bg-navy-800 px-4 py-2.5 text-xs shadow-2xl fade-in ${border}`;
  el.textContent = msg;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add('hidden'), 3600);
}

// DTG Parser: "010500Z JAN 27" -> Date UTC
export function parseDtgUtc(dtgStr) {
  const m = String(dtgStr || '').toUpperCase().match(/^(\d{2})(\d{2})(\d{2})Z\s+([A-Z]{3})\s+(\d{2})$/);
  if (!m) return null;
  const day = parseInt(m[1], 10);
  const hour = parseInt(m[2], 10);
  const min = parseInt(m[3], 10);
  const mon = MONTHS[m[4]];
  const year = 2000 + parseInt(m[5], 10);
  if (mon === undefined) return null;
  return new Date(Date.UTC(year, mon, day, hour, min, 0));
}
export function formatCountdown(targetDate) {
  if (!targetDate) return { label: 'Recurring / Continuous', tone: 'text-sky-300', isPast: false };
  const diffMs = targetDate.getTime() - Date.now();
  if (diffMs <= 0) {
    const agoHrs = Math.floor(Math.abs(diffMs) / 3600000);
    if (agoHrs < 48) return { label: `Passed ${agoHrs}h ago`, tone: 'text-slate-400', isPast: true };
    return { label: `Passed ${Math.floor(agoHrs / 24)}d ago`, tone: 'text-slate-500', isPast: true };
  }
  const totalSec = Math.floor(diffMs / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const tone = d === 0 ? 'text-rose-400 font-semibold'
    : d <= 14 ? 'text-amber-300 font-medium'
    : 'text-emerald-300';
  const pad = n => String(n).padStart(2, '0');
  return {
    label: d > 0 ? `T-${d}d ${pad(h)}h ${pad(m)}m` : `T-${pad(h)}h ${pad(m)}m ${pad(s)}s`,
    tone,
    isPast: false
  };
}

export function severityBadge(sev) {
  const s = String(sev || '');
  if (/critical/i.test(s)) return `<span class="inline-flex items-center rounded border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-300">${esc(s)}</span>`;
  if (/high/i.test(s)) return `<span class="inline-flex items-center rounded border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">${esc(s)}</span>`;
  if (/moderate|medium/i.test(s)) return `<span class="inline-flex items-center rounded border border-sky-500/35 bg-sky-500/10 px-2 py-0.5 text-[10px] font-medium text-sky-300">${esc(s)}</span>`;
  return `<span class="inline-flex items-center rounded border border-slate-600/50 bg-slate-700/30 px-2 py-0.5 text-[10px] text-slate-300">${esc(s || '—')}</span>`;
}
export function alignBadge(a) {
  const s = String(a || '');
  if (s === 'U.S.') return `<span class="rounded border border-sky-500/35 bg-sky-500/10 px-1.5 py-0.5 text-[10px] text-sky-300">U.S.</span>`;
  if (/ally/i.test(s)) return `<span class="rounded border border-emerald-500/35 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] text-emerald-300">${esc(s)}</span>`;
  if (/non-aligned/i.test(s)) return `<span class="rounded border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 text-[10px] text-amber-300">${esc(s)}</span>`;
  if (/near-peer|state/i.test(s)) return `<span class="rounded border border-rose-500/35 bg-rose-500/10 px-1.5 py-0.5 text-[10px] text-rose-300">${esc(s)}</span>`;
  return `<span class="rounded border border-slate-700 bg-slate-800/70 px-1.5 py-0.5 text-[10px] text-slate-300">${esc(s || '—')}</span>`;
}
export function biasBadge(b) {
  const s = String(b || '');
  if (/official primary/i.test(s)) return `<span class="rounded border border-emerald-500/35 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] text-emerald-300">${esc(s)}</span>`;
  if (/triangulate|partisan|noise/i.test(s)) return `<span class="rounded border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 text-[10px] text-amber-300">${esc(s)}</span>`;
  return `<span class="rounded border border-sky-500/25 bg-sky-500/10 px-1.5 py-0.5 text-[10px] text-sky-200">${esc(s || '—')}</span>`;
}


export function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(
      () => showToast('Copied to clipboard.', 'success'),
      () => fallbackCopy(text)
    );
  } else {
    fallbackCopy(text);
  }
}

function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    showToast('Copied to clipboard.', 'success');
  } catch {
    showToast('Select and copy manually (clipboard blocked).', 'warn');
  }
  document.body.removeChild(ta);
}

export function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportRowsToCsv(filename, rows, columns) {
  const cols = columns || (rows.length ? Object.keys(rows[0]).map(k => ({ key: k, label: k })) : []);
  const escCsv = (val) => {
    if (val === null || val === undefined) return '';
    const s = Array.isArray(val) ? val.join('; ') : String(val);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = cols.map(c => escCsv(c.label)).join(',');
  const body = rows.map(r => cols.map(c => escCsv(r[c.key])).join(',')).join('\r\n');
  downloadFile(filename, `${header}\r\n${body}\r\n`, 'text/csv;charset=utf-8');
  showToast(`Exported ${rows.length} rows to ${filename}.`, 'success');
}

export function exportRowsToJson(filename, rows) {
  downloadFile(filename, JSON.stringify(rows, null, 2) + '\n', 'application/json;charset=utf-8');
  showToast(`Exported ${rows.length} rows to ${filename}.`, 'success');
}
