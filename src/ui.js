import { state } from './config.js';
import { esc, safeUrl } from './utils.js';

// =========================================================================
export function openDrawer({ title, subtitle = '', badges = [], sections = [] }) {
  document.getElementById('drawer-title').textContent = title;
  document.getElementById('drawer-subtitle').textContent = subtitle;
  document.getElementById('drawer-badge-row').innerHTML = badges.join('');
  const body = document.getElementById('drawer-body');
  body.innerHTML = sections.map(sec => {
    if (sec.type === 'kv') {
      return `<div class="grid grid-cols-2 gap-2.5">${sec.items.map(([k, v]) => `
        <div class="rounded-lg border border-slate-800 bg-navy-950/70 p-2.5">
          <div class="text-[10px] uppercase tracking-wider text-slate-500">${esc(k)}</div>
          <div class="mt-0.5 text-xs font-medium text-slate-100 tabular-nums">${v}</div>
        </div>`).join('')}</div>`;
    }
    if (sec.type === 'link') {
      const u = safeUrl(sec.url);
      if (!u) return '';
      return `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" class="flex items-center justify-between rounded-lg border border-sky-500/30 bg-sky-500/10 px-3.5 py-2.5 text-xs font-medium text-sky-200 hover:bg-sky-500/20 transition">
        <span>${esc(sec.label)}</span>
        <svg class="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
      </a>`;
    }
    return `<div class="rounded-lg border border-slate-800/90 bg-navy-950/50 p-3">
      <div class="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">${esc(sec.label)}</div>
      <div class="text-xs text-slate-200 leading-relaxed">${esc(sec.value || '—')}</div>
    </div>`;
  }).join('');
  document.getElementById('detail-drawer').classList.remove('hidden');
}
export function closeDrawer() {
  document.getElementById('detail-drawer').classList.add('hidden');
}

// =========================================================================
// 7. CHART HELPERS (CHART.JS)
// =========================================================================
export function destroyChart(id) {
  if (state.charts[id]) {
    state.charts[id].destroy();
    delete state.charts[id];
  }
}
export const CHART_GRID = 'rgba(148, 163, 184, 0.1)';
export const CHART_TICK = '#94a3b8';


// =========================================================================
export function bindRowClicks(container, rows, onOpen) {
  container.querySelectorAll('[data-idx]').forEach(el => {
    el.addEventListener('click', () => {
      const item = rows[Number(el.dataset.idx)];
      if (item) onOpen(item);
    });
  });
}
export function bindSortHeaders(container, rerender) {
  container.querySelectorAll('[data-sort]').forEach(th => {
    th.addEventListener('click', () => {
      const [tbl, key] = th.dataset.sort.split(':');
      const cur = state.sort[tbl];
      if (cur && cur.key === key) {
        cur.dir = cur.dir === 'asc' ? 'desc' : 'asc';
      } else {
        state.sort[tbl] = { key, dir: 'asc' };
      }
      rerender();
    });
  });
}


// 14. TAB 8: NUCLEAR & STRATEGIC CAPITAL
