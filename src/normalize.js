import { deepClone, normalizeKey } from './utils.js';

// =========================================================================
export function deduplicateAndNormalize(rawData) {
  const out = deepClone(rawData);

  // Deduplicate Power Players by normalized company name
  const ppSeen = new Set();
  const ppClean = [];
  let ppDups = 0;
  for (const row of (out.powerPlayers || [])) {
    if (!row.company) continue;
    const k = normalizeKey(row.company);
    if (ppSeen.has(k)) { ppDups++; continue; }
    ppSeen.add(k);
    ppClean.push(row);
  }
  out.powerPlayers = ppClean;

  // Cross-enrich Power Players from Core Primes & Global Tech
  const ppByTicker = new Map();
  for (const p of out.powerPlayers) {
    const tk = String(p.ticker || '').split(':').pop().trim().toUpperCase();
    if (tk && tk !== 'PRIVATE') ppByTicker.set(tk, p);
  }
  let cpMerged = 0;
  for (const c of (out.corePrimes || [])) {
    const tk = String(c.ticker || '').toUpperCase();
    const match = ppByTicker.get(tk);
    if (match) {
      cpMerged++;
      match.livePrice = c.price;
      match.dailyChg = c.dailyChg;
      match.pe = c.pe;
      match.backlog = c.backlog;
      match.opMargin = c.opMargin;
      match.mergedFrom = 'Core Primes & ETFs';
    }
  }
  let gtMerged = 0;
  for (const g of (out.globalTech || [])) {
    const tk = String(g.ticker || '').split(':').pop().trim().toUpperCase();
    const match = ppByTicker.get(tk);
    if (match) {
      gtMerged++;
      match.livePrice = g.price;
      match.dailyChg = g.dailyChg;
      match.yoyGrowth = g.yoyGrowth;
      match.programs = g.programs;
      match.catalyst = g.catalyst;
      match.mergedFrom = match.mergedFrom ? `${match.mergedFrom} + Global & Defense-Tech` : 'Global & Defense-Tech';
    }
  }

  // Deduplicate Global Sources
  const srcSeen = new Set();
  out.sources = (out.sources || []).filter(s => {
    if (!s.name) return false;
    const k = `${normalizeKey(s.name)}|${String(s.url || '').toLowerCase().replace(/\/$/, '')}`;
    if (srcSeen.has(k)) return false;
    srcSeen.add(k);
    return true;
  });

  // Deduplicate Telegram OSINT channels (Unicode-safe)
  const tgSeen = new Set();
  let tgDups = 0;
  out.telegram = (out.telegram || []).filter(c => {
    if (!c.name) return false;
    const k = normalizeKey(c.name);
    if (tgSeen.has(k)) { tgDups++; return false; }
    tgSeen.add(k);
    return true;
  });

  // Deduplicate Weekday Monitor Feed by DTG + normalized headline
  const feedSeen = new Set();
  out.monitorFeed = (out.monitorFeed || []).filter(f => {
    if (!f.headline && !f.entity) return false;
    const k = `${String(f.dtg || '').trim()}|${normalizeKey(f.headline)}`;
    if (feedSeen.has(k)) return false;
    feedSeen.add(k);
    return true;
  });

  // Deduplicate Multi-Platform Intel Blueprint entries
  const bpSeen = new Set();
  let bpDups = 0;
  out.intelBlueprint = (out.intelBlueprint || []).filter(b => {
    if (!b.name) return false;
    const k = `${String(b.id || '').trim()}|${normalizeKey(b.name)}`;
    if (bpSeen.has(k)) { bpDups++; return false; }
    bpSeen.add(k);
    return true;
  });

  out.meta = out.meta || {};
  out.meta.dedupStats = {
    powerPlayersUnique: out.powerPlayers.length,
    powerPlayersDupsRemoved: ppDups,
    corePrimesMerged: cpMerged,
    globalTechMerged: gtMerged,
    telegramUnique: out.telegram.length,
    telegramDupsRemoved: tgDups,
    sourcesUnique: out.sources.length,
    blueprintUnique: out.intelBlueprint.length,
    blueprintDupsRemoved: bpDups
  };
  return out;
}
