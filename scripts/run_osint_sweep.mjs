#!/usr/bin/env node
// GTRAX OSINT Sweep Orchestrator (Pure ESM, Node 22+ native fetch, zero extra dependencies)
// Runs all source adapters concurrently via Promise.allSettled() so one dead feed never breaks the sweep.
// Computes Crucix-style sweepDelta, applies deterministic FLASH / PRIORITY / ROUTINE classification + dedup,
// and writes clean public-safe data/osint_feeds.json and data/api_manifest.json.
// License note: Original clean-room implementation inspired by open-source concepts only (zero AGPL code).

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fetchNasaFirms } from './sources/nasa_firms.mjs';
import { fetchOpenSanctions } from './sources/opensanctions.mjs';
import { fetchOpenSky } from './sources/opensky.mjs';
import { fetchNoaaSwpc } from './sources/noaa_swpc.mjs';
import { fetchGpsQualityDaily } from './sources/gps_quality_daily.mjs';

const ROOT = resolve(process.cwd());
const FEEDS_PATH = resolve(ROOT, 'data/osint_feeds.json');
const MANIFEST_PATH = resolve(ROOT, 'data/api_manifest.json');

const SEV_RANK = { ROUTINE: 1, PRIORITY: 2, FLASH: 3 };

function classifyTier(item) {
  const txt = `${item?.title || ''} ${item?.summary || ''}`.toLowerCase();
  if (item?.severity === 'FLASH' || /\b(extreme|g5|s5|r5|imminent strike|nuclear detonation|ballistic launch)\b/.test(txt)) {
    return 'FLASH';
  }
  if (item?.severity === 'PRIORITY' || /\b(hotspot|warning|strong|g3|g4|blockade|notam|outage|airspace)\b/.test(txt)) {
    return 'PRIORITY';
  }
  return 'ROUTINE';
}

async function readPreviousFeed() {
  try {
    const raw = await readFile(FEEDS_PATH, 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function runSweep() {
  const generatedAtUtc = new Date().toISOString();
  const prev = await readPreviousFeed();
  const prevById = new Map((Array.isArray(prev?.items) ? prev.items : []).map(it => [it.id, it]));

  const adapters = [
    ['nasa_firms', 'NASA FIRMS', () => fetchNasaFirms()],
    ['opensanctions', 'OpenSanctions (OFAC SDN)', () => fetchOpenSanctions()],
    ['opensky', 'OpenSky Watch-Box', () => fetchOpenSky()],
    ['noaa_swpc', 'NOAA SWPC Alerts', () => fetchNoaaSwpc()],
    ['gps_quality_daily', 'GNSS Integrity (adsb.lol, ODbL 1.0)', () => fetchGpsQualityDaily()],
  ];

  const settled = await Promise.allSettled(adapters.map(([, , fn]) => fn()));

  const feedHealth = [];
  const rawItems = [];

  settled.forEach((res, idx) => {
    const [sourceId, label] = adapters[idx];
    if (res.status === 'fulfilled' && res.value) {
      const v = res.value;
      feedHealth.push({
        sourceId: v.sourceId || sourceId,
        label: v.label || label,
        status: v.status || 'unknown',
        configured: Boolean(v.configured),
        itemCount: Array.isArray(v.items) ? v.items.length : 0,
        note: v.note || '',
        checkedAtUtc: v.checkedAtUtc || generatedAtUtc,
      });
      if (Array.isArray(v.items)) rawItems.push(...v.items);
    } else {
      feedHealth.push({
        sourceId,
        label,
        status: 'error',
        configured: false,
        itemCount: 0,
        note: String(res.reason?.message || res.reason || 'Adapter failure'),
        checkedAtUtc: generatedAtUtc,
      });
    }
  });

  // Dedup by id and classify deterministically
  const dedupMap = new Map();
  for (const item of rawItems) {
    if (!item?.id) continue;
    const tier = classifyTier(item);
    const normalized = { ...item, tier };
    const existing = dedupMap.get(item.id);
    if (!existing || (SEV_RANK[tier] || 1) > (SEV_RANK[existing.tier] || 1)) {
      dedupMap.set(item.id, normalized);
    }
  }
  const items = [...dedupMap.values()].sort((a, b) => (SEV_RANK[b.tier] || 0) - (SEV_RANK[a.tier] || 0));

  // Crucix-style sweepDelta computation
  let newItems = 0;
  let escalated = 0;
  let deescalated = 0;
  let unchangedCount = 0;

  for (const it of items) {
    const old = prevById.get(it.id);
    if (!old) {
      newItems += 1;
    } else {
      const oldRank = SEV_RANK[old.tier || old.severity] || 1;
      const newRank = SEV_RANK[it.tier] || 1;
      if (newRank > oldRank) escalated += 1;
      else if (newRank < oldRank) deescalated += 1;
      else unchangedCount += 1;
    }
  }

  const tierCounts = { FLASH: 0, PRIORITY: 0, ROUTINE: 0 };
  for (const it of items) tierCounts[it.tier] = (tierCounts[it.tier] || 0) + 1;

  const payload = {
    schema: 'gtrax.osint_feeds.v1',
    revision: 'ARC-070',
    classification: 'UNCLASSIFIED // OSINT',
    generatedAtUtc,
    sweepDelta: {
      newItems,
      escalated,
      deescalated,
      unchangedCount,
      tierCounts,
      generatedAtUtc,
    },
    feedHealth,
    items,
    disclaimer: 'Public keyless / optional-key OSINT feeds only. Zero fake live readings. Absence != clear.',
  };

  await mkdir(dirname(FEEDS_PATH), { recursive: true });
  await writeFile(FEEDS_PATH, JSON.stringify(payload, null, 2) + '\n', 'utf8');

  const manifest = {
    openapi: '3.1.0',
    info: {
      title: 'GTRAX Public Static OSINT Feeds Manifest',
      version: '1.0.0',
      description: 'Read-only static JSON endpoint descriptor for GTRAX (UNCLASSIFIED // OSINT). Zero secrets, zero live server backend required.',
    },
    paths: {
      '/data/snapshot.json': { get: { summary: 'Consolidated 13-tab GTRAX snapshot (redacted Sheet ID)' } },
      '/data/osint_feeds.json': { get: { summary: 'Latest isolated OSINT adapter sweep with sweepDelta and feedHealth' } },
      '/data/markets_directory.json': { get: { summary: '119-instrument international cross-market corollary directory' } },
      '/data/innovation_portfolio.json': { get: { summary: '50 INN-* dual-use national-security innovation entries' } },
      '/data/risk_matrix.json': { get: { summary: '23 strategic scenario risk scores and country posture cues' } },
    },
  };
  await writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');

  console.log(`OSINT sweep complete: ${items.length} items (FLASH=${tierCounts.FLASH}, PRIORITY=${tierCounts.PRIORITY}, ROUTINE=${tierCounts.ROUTINE}), ${feedHealth.length} feeds checked.`);
}

runSweep().catch(err => {
  console.error('OSINT sweep fatal error:', err);
  process.exit(1);
});
