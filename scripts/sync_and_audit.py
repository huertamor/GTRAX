#!/usr/bin/env python3
"""Sync and audit the GTRAX Google Sheet (15 tabs) against data/snapshot.json.

Read-only against Google Sheets (uses the `gsheets` CLI).

Usage:
  python3 scripts/sync_and_audit.py            # Fetch, diff, audit (dry run)
  python3 scripts/sync_and_audit.py --write    # Also update data/snapshot.json
  python3 scripts/sync_and_audit.py --offline  # Audit local data/snapshot.json only
"""

import argparse
import collections
import datetime
import json
import os
import re
import subprocess
import sys
from typing import Any, Dict, List, Optional, Tuple

SPREADSHEET_ID = "1DC8cuIYSr5fG_r6xLyCp0eRQ-awzbuhRKBDKFhyvYCk"
REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SNAPSHOT_PATH = os.path.join(REPO_ROOT, "data", "snapshot.json")
AUDIT_PATH = os.path.join(REPO_ROOT, "data", "audit-report.json")

SHEET_TABS = [
    ("Start Here", "A1:H62"),
    ("Dashboard", "A1:L220"),
    ("Core Primes & ETFs", "A1:P60"),
    ("Global & Defense-Tech", "A1:K80"),
    ("Adjacent Layers & Macro", "A1:J60"),
    ("Contract & Catalyst Log", "A1:L80"),
    ("Global Source Directory", "A1:H300"),
    ("Power Players & Mailing Lists", "A1:K220"),
    ("Catalyst DTG Calendar", "A1:J60"),
    ("Weekday Monitor Feed", "A1:K120"),
    ("Telegram OSINT Sources", "A1:G180"),
    ("Threat Summaries", "A1:N130"),
    ("Multi-Platform Intel Blueprint", "A1:Q110"),
    ("Nuclear & Strategic Capital", "A1:J85"),
    ("AI, Tech & IC Nexus", "A1:L85"),
]

FORMULA_ERROR_RE = re.compile(r"^(#REF!|#DIV/0!|#VALUE!|#NAME\?|#N/A|#ERROR!|#NUM!)$")
URL_RE = re.compile(r"https?://[^\s)\"'`<>]+")


def clean_str(val: Any) -> str:
    return "" if val is None else str(val).strip()


def cell(row: List[Any], idx: int) -> str:
    return clean_str(row[idx]) if idx < len(row) else ""


def extract_first_url(text: str) -> str:
    m = URL_RE.search(text or "")
    return m.group(0).rstrip(".,;") if m else ""


def clean_num(val: Any) -> Optional[float]:
    if val is None or isinstance(val, bool):
        return None
    if isinstance(val, (int, float)):
        return float(val)
    s = str(val).strip()
    if not s or s.upper() in ("N/A", "TBD", "-", "—", "NULL"):
        return None
    is_pct = s.endswith("%")
    # Strip currency symbols, commas, spaces, trailing %
    cleaned = re.sub(r"[$€£¥,\s%x+]", "", s)
    if not re.match(r"^-?\d*\.?\d+$", cleaned):
        return None
    num = float(cleaned)
    return round(num / 100.0, 6) if is_pct else num


def normalize_key(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", (s or "").lower())


def fetch_tab(tab_name: str, cell_range: str) -> List[List[str]]:
    quoted = f"'{tab_name}'!{cell_range}"
    cmd = ["gsheets", "readonly", "read", SPREADSHEET_ID, quoted, "--json"]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"gsheets failed on {tab_name}: {res.stderr.strip() or res.stdout.strip()}")
    data = json.loads(res.stdout) if res.stdout.strip() else []
    return data if isinstance(data, list) else []


def fetch_all_tabs() -> Dict[str, List[List[str]]]:
    sheets: Dict[str, List[List[str]]] = {}
    for tab_name, rng in SHEET_TABS:
        print(f"  Reading tab: {tab_name} ({rng})...", file=sys.stderr)
        sheets[tab_name] = fetch_tab(tab_name, rng)
    return sheets


def map_sheets_to_snapshot(sheet_map: Dict[str, List[List[str]]], base: Dict[str, Any]) -> Dict[str, Any]:
    out = json.loads(json.dumps(base))

    # Core Primes & ETFs
    parsed = []
    for r in sheet_map.get("Core Primes & ETFs", []):
        tk = cell(r, 0)
        if not tk or tk == "Ticker" or re.search(r"summary|total|weighted|avg|count", tk, re.I):
            continue
        typ = cell(r, 2)
        if typ not in ("Prime", "ETF"):
            continue
        parsed.append({
            "ticker": tk, "name": cell(r, 1), "type": typ,
            "price": clean_num(cell(r, 3)), "dailyChg": clean_num(cell(r, 4)),
            "pe": clean_num(cell(r, 5)), "divYield": clean_num(cell(r, 6)),
            "high52w": clean_num(cell(r, 7)), "low52w": clean_num(cell(r, 8)),
            "defRev": clean_num(cell(r, 9)), "totalRev": clean_num(cell(r, 10)),
            "defPct": clean_num(cell(r, 11)), "backlog": clean_num(cell(r, 12)),
            "backlogToDefRev": clean_num(cell(r, 13)), "opMargin": clean_num(cell(r, 14)),
            "notes": cell(r, 15), "sourceTab": "Core Primes & ETFs",
        })
    if parsed:
        out["corePrimes"] = parsed

    # Global & Defense-Tech
    parsed = []
    for r in sheet_map.get("Global & Defense-Tech", []):
        region, company, ticker = cell(r, 0), cell(r, 2), cell(r, 3)
        if not region or not company or region == "Region" or re.search(r"rollup|total|note:", region, re.I):
            continue
        if not ticker or ticker == "Ticker (GF)":
            continue
        parsed.append({
            "region": region, "segment": cell(r, 1), "name": company, "ticker": ticker,
            "price": clean_num(cell(r, 4)), "dailyChg": clean_num(cell(r, 5)),
            "defRev": clean_num(cell(r, 6)), "yoyGrowth": clean_num(cell(r, 7)),
            "programs": cell(r, 8), "catalyst": cell(r, 9), "sourceTab": "Global & Defense-Tech",
        })
    if parsed:
        out["globalTech"] = parsed

    # Adjacent Layers & Macro
    parsed = []
    for r in sheet_map.get("Adjacent Layers & Macro", []):
        layer = cell(r, 0)
        if not layer or layer == "Layer" or re.search(r"^adjacent|live market|note:|summary", layer, re.I):
            continue
        if not cell(r, 1) or not cell(r, 2):
            continue
        parsed.append({
            "layer": layer, "subsector": cell(r, 1), "ticker": cell(r, 2),
            "price": clean_num(cell(r, 3)), "dailyChg": clean_num(cell(r, 4)),
            "high52w": clean_num(cell(r, 5)), "low52w": clean_num(cell(r, 6)),
            "leadLag": cell(r, 7), "mechanism": cell(r, 8),
        })
    if parsed:
        out["adjacentLayers"] = parsed

    # Contract & Catalyst Log
    parsed = []
    for r in sheet_map.get("Contract & Catalyst Log", []):
        d = cell(r, 0)
        if not d or d == "Date" or re.search(r"summary|total|item count", d, re.I):
            continue
        if not cell(r, 1) or not cell(r, 5):
            continue
        parsed.append({
            "date": d[:10], "entity": cell(r, 1), "region": cell(r, 2),
            "registry": cell(r, 3), "type": cell(r, 4), "details": cell(r, 5),
            "valueB": clean_num(cell(r, 6)), "recipientDefRevB": clean_num(cell(r, 7)),
            "pctAnnualRev": clean_num(cell(r, 8)), "takeaway": cell(r, 9), "url": cell(r, 10),
        })
    if parsed:
        out["contracts"] = parsed

    # Global Source Directory
    parsed = []
    for r in sheet_map.get("Global Source Directory", []):
        reg, name, url = cell(r, 0), cell(r, 1), cell(r, 3)
        if not reg or not name or reg == "Region / Pole" or not re.match(r"^https?:", url, re.I):
            continue
        parsed.append({
            "region": reg, "name": name, "type": cell(r, 2), "url": url,
            "frequency": cell(r, 4), "lagRisk": cell(r, 5), "signals": cell(r, 6),
        })
    if parsed:
        out["sources"] = parsed

    # Power Players & Mailing Lists
    parsed = []
    in_table = False
    for r in sheet_map.get("Power Players & Mailing Lists", []):
        if cell(r, 0) == "Company" and "Ticker" in cell(r, 1):
            in_table = True
            continue
        if not in_table:
            continue
        company = cell(r, 0)
        if not company:
            continue
        sub = cell(r, 9)
        parsed.append({
            "company": company, "ticker": cell(r, 1), "region": cell(r, 2), "alignment": cell(r, 3),
            "tier": cell(r, 4), "defRev": clean_num(cell(r, 5)),
            "irUrl": cell(r, 6), "newsUrl": cell(r, 7), "alertNotes": cell(r, 8),
            "subscribed": sub if sub in ("True", "False") else ("True" if sub.upper() == "TRUE" else "False"),
        })
    if parsed:
        # Preserve merged market fields from existing powerPlayers when available
        # Match by normalized company name or normalized ticker
        market_by_name = {normalize_key(p.get("company", "")): p for p in base.get("powerPlayers", [])}
        market_by_core = {}
        for cp in out.get("corePrimes", []):
            market_by_core[normalize_key(cp["ticker"])] = cp
            market_by_core[normalize_key(cp["name"])] = cp
        market_by_gt = {}
        for gt in out.get("globalTech", []):
            t_bare = gt["ticker"].split(":")[-1]
            market_by_gt[normalize_key(t_bare)] = gt
            market_by_gt[normalize_key(gt["name"])] = gt

        enriched = []
        for p in parsed:
            existing = market_by_name.get(normalize_key(p["company"]), {})
            merged_from = ["Power Players & Mailing Lists"]
            t_bare = p["ticker"].split(":")[-1].split("/")[0].strip()
            cp = market_by_core.get(normalize_key(t_bare)) or market_by_core.get(normalize_key(p["company"]))
            gt = market_by_gt.get(normalize_key(t_bare)) or market_by_gt.get(normalize_key(p["company"]))

            live_price = existing.get("livePrice")
            daily_chg = existing.get("dailyChg")
            pe = existing.get("pe")
            backlog = existing.get("backlog")
            op_margin = existing.get("opMargin")

            if cp:
                merged_from.append("Core Primes & ETFs")
                live_price = cp["price"] if cp["price"] is not None else live_price
                daily_chg = cp["dailyChg"] if cp["dailyChg"] is not None else daily_chg
                pe = cp["pe"] if cp["pe"] is not None else pe
                backlog = cp["backlog"] if cp["backlog"] is not None else backlog
                op_margin = cp["opMargin"] if cp["opMargin"] is not None else op_margin
            elif gt:
                merged_from.append("Global & Defense-Tech")
                live_price = gt["price"] if gt["price"] is not None else live_price
                daily_chg = gt["dailyChg"] if gt["dailyChg"] is not None else daily_chg

            p.update({
                "livePrice": live_price,
                "dailyChg": daily_chg,
                "pe": pe,
                "backlog": backlog,
                "opMargin": op_margin,
                "mergedFrom": existing.get("mergedFrom") if len(merged_from) == 1 and existing.get("mergedFrom") else merged_from,
            })
            enriched.append(p)
        out["powerPlayers"] = enriched

    # Catalyst DTG Calendar
    parsed = []
    in_table = False
    for r in sheet_map.get("Catalyst DTG Calendar", []):
        if "DTG (UTC)" in cell(r, 0):
            in_table = True
            continue
        if not in_table:
            continue
        dtg = cell(r, 0)
        if not dtg:
            continue
        src_raw = cell(r, 6)
        rev_raw = cell(r, 8).upper()
        parsed.append({
            "dtg": dtg, "localPT": cell(r, 1), "date": cell(r, 2), "event": cell(r, 3),
            "affected": cell(r, 4), "volatility": cell(r, 5),
            "sourceText": re.sub(r"\s*\(https?://[^)]+\)", "", src_raw).strip(),
            "sourceUrl": extract_first_url(src_raw),
            "status": cell(r, 7),
            "reviewed": rev_raw == "TRUE",
        })
    if parsed:
        out["catalysts"] = parsed

    # Weekday Monitor Feed
    parsed = []
    in_table = False
    for r in sheet_map.get("Weekday Monitor Feed", []):
        if cell(r, 0) == "Date" and "DTG" in cell(r, 1):
            in_table = True
            continue
        if not in_table:
            continue
        if not cell(r, 6) and not cell(r, 4):
            continue
        rev_raw = cell(r, 10).upper()
        parsed.append({
            "date": cell(r, 0)[:10], "dtg": cell(r, 1), "section": cell(r, 2),
            "region": cell(r, 3), "entity": cell(r, 4), "signalType": cell(r, 5),
            "headline": cell(r, 6), "keyFigures": cell(r, 7), "source": cell(r, 8),
            "takeaway": cell(r, 9), "reviewed": rev_raw == "TRUE",
        })
    if parsed:
        out["monitorFeed"] = parsed

    # Telegram OSINT Sources
    parsed = []
    in_table = False
    for r in sheet_map.get("Telegram OSINT Sources", []):
        if cell(r, 0) == "Channel Name":
            in_table = True
            continue
        if not in_table:
            continue
        name = cell(r, 0)
        if not name:
            continue
        handle = cell(r, 5)
        parsed.append({
            "name": name, "region": cell(r, 1), "category": cell(r, 2),
            "verified": cell(r, 3), "biasTag": cell(r, 4),
            "handle": handle, "url": extract_first_url(handle), "notes": cell(r, 6),
        })
    if parsed:
        out["telegram"] = parsed

    # Multi-Platform Intel Blueprint
    parsed = []
    in_table = False
    col_off = 0
    for r in sheet_map.get("Multi-Platform Intel Blueprint", []):
        if not in_table:
            for i, c in enumerate(r):
                if clean_str(c) == "Entry ID":
                    in_table = True
                    col_off = i
                    break
            continue
        eid = cell(r, col_off)
        if not eid or not re.match(r"^BP-\d+", eid, re.I):
            continue
        nm = cell(r, col_off + 6)
        if not nm:
            continue
        parsed.append({
            "id": eid,
            "domain": cell(r, col_off + 1),
            "coveredDomains": cell(r, col_off + 2),
            "sphere": cell(r, col_off + 3),
            "channelType": cell(r, col_off + 4),
            "platform": cell(r, col_off + 5),
            "name": nm,
            "discipline": cell(r, col_off + 7),
            "region": cell(r, col_off + 8),
            "accessTier": cell(r, col_off + 9),
            "biasTier": cell(r, col_off + 10),
            "url": cell(r, col_off + 11),
            "queryTemplate": cell(r, col_off + 12),
            "signals": cell(r, col_off + 13),
            "tradecraft": cell(r, col_off + 14),
        })
    if parsed:
        out["intelBlueprint"] = parsed

    # Nuclear & Strategic Capital
    sec = ""
    n_ent, n_states, n_pol = [], [], []
    for r in sheet_map.get("Nuclear & Strategic Capital", []):
        c0, c1 = cell(r, 0), cell(r, 1)
        if c0 == "Category" and c1 == "Entity / Ticker":
            sec = "entities"
            continue
        if c0 == "State / Bloc" and "Warheads" in c1:
            sec = "states"
            continue
        if c0 == "Category" and c1 == "Policy / Treaty Item":
            sec = "policies"
            continue
        if re.match(r"^SECTION \d|^Note:", c0, re.I):
            sec = ""
            continue
        if not c0:
            continue
        if sec == "entities" and c1:
            p_raw = cell(r, 4)
            n_ent.append({
                "category": c0, "entity": c1, "exchange": cell(r, 2), "gfTicker": cell(r, 3),
                "price": clean_num(p_raw), "priceDisplay": p_raw,
                "dailyChg": clean_num(cell(r, 5)),
                "role": cell(r, 6), "catalyst": cell(r, 7),
                "sourceUrl": extract_first_url(cell(r, 8)) or cell(r, 8),
            })
        elif sec == "states":
            wh = clean_num(c1)
            n_states.append({
                "state": c0, "warheads": int(wh) if wh is not None and wh.is_integer() else (wh or 0),
                "stockpile": cell(r, 2), "programs": cell(r, 3), "budget": cell(r, 4),
                "civilFleet": cell(r, 5), "opacity": cell(r, 6),
                "sourceUrl": extract_first_url(cell(r, 7)) or cell(r, 7),
            })
        elif sec == "policies" and c1:
            n_pol.append({
                "category": c0, "item": c1, "dtg": cell(r, 2), "body": cell(r, 3),
                "status": cell(r, 4), "affected": cell(r, 5), "impact": cell(r, 6),
                "sourceUrl": extract_first_url(cell(r, 7)) or cell(r, 7),
            })
    if n_ent:
        out["nuclearEntities"] = n_ent
    if n_states:
        out["nuclearStates"] = n_states
    if n_pol:
        out["nuclearPolicies"] = n_pol

    # AI, Tech & IC Nexus
    sec = ""
    a_ent, a_prog, a_states, a_recs = [], [], [], []
    for r in sheet_map.get("AI, Tech & IC Nexus", []):
        c0, c1 = cell(r, 0), cell(r, 1)
        if c0 == "Category" and c1 == "Entity / Ticker":
            sec = "entities"
            continue
        if c0 == "Program / Directive":
            sec = "programs"
            continue
        if c0 == "State / Bloc" and c1 == "Institutional Model":
            sec = "states"
            continue
        if c0 == "ID" and c1 == "Recommendation":
            sec = "recs"
            continue
        if re.match(r"^[1-4]\.\s", c0):
            sec = ""
            continue
        if not c0:
            continue
        if sec == "entities" and c1:
            p_raw = cell(r, 4)
            a_ent.append({
                "category": c0, "entity": c1, "exchange": cell(r, 2), "gfTicker": cell(r, 3),
                "price": clean_num(p_raw), "priceDisplay": p_raw,
                "dailyChg": clean_num(cell(r, 5)),
                "metric": cell(r, 6), "defenseRole": cell(r, 7), "powerLink": cell(r, 8),
                "sourceUrl": extract_first_url(cell(r, 9)) or cell(r, 9),
            })
        elif sec == "programs":
            a_prog.append({
                "program": c0, "agency": c1, "vehicle": cell(r, 2), "status": cell(r, 3),
                "scale": cell(r, 4), "contractors": cell(r, 5), "significance": cell(r, 6),
                "sourceUrl": extract_first_url(cell(r, 7)) or cell(r, 7),
            })
        elif sec == "states":
            a_states.append({
                "state": c0, "model": c1, "compute": cell(r, 2), "speed": cell(r, 3),
                "regulatory": cell(r, 4), "energy": cell(r, 5), "strengths": cell(r, 6),
                "vulnerabilities": cell(r, 7),
                "sourceUrl": extract_first_url(cell(r, 8)) or cell(r, 8),
            })
        elif sec == "recs" and re.match(r"^PR-\d+", c0, re.I):
            a_recs.append({
                "id": c0, "recommendation": c1, "evidence": cell(r, 2), "targetBody": cell(r, 3),
                "priority": cell(r, 4), "timeframe": cell(r, 5), "tradeoff": cell(r, 6), "impact": cell(r, 7),
            })
    if a_ent:
        out["aiEntities"] = a_ent
    if a_prog:
        out["aiPrograms"] = a_prog
    if a_states:
        out["aiStates"] = a_states
    if a_recs:
        out["aiRecommendations"] = a_recs

    # Threat Summaries (4 sub-tables + CISA feeds)
    sec = ""
    threats, apts, precedents, cisa_feeds, cisa_adv = [], [], [], [], []
    for r in sheet_map.get("Threat Summaries", []):
        c0, c1 = cell(r, 0), cell(r, 1)
        if c0 == "Threat ID":
            sec = "threats"
            continue
        if c0 == "Actor / Group":
            sec = "apts"
            continue
        if c0 == "Date" and c1 == "Event / Actor":
            sec = "precedents"
            continue
        if c0 == "Feed Name":
            sec = "cisaFeeds"
            continue
        if c0 == "Date" and "Advisory" in c1:
            sec = "cisaAdvisories"
            continue
        if not c0:
            continue
        if re.search(r"International Adversarial|Historical Precedents|CISA Live Feed", c0, re.I):
            sec = ""
            continue
        if sec == "threats" and re.match(r"^TH-\d+", c0, re.I):
            ref = cell(r, 10).replace("`", "").strip()
            threats.append({
                "id": c0, "sector": c1, "vector": cell(r, 2), "probability": cell(r, 3),
                "severity": cell(r, 4), "horizon": cell(r, 5), "affected": cell(r, 6),
                "indicator": cell(r, 7), "mitigation": cell(r, 8), "upside": cell(r, 9),
                "reference": ref, "refUrl": extract_first_url(ref), "status": cell(r, 11),
            })
        elif sec == "apts" and c1:
            src = cell(r, 7)
            apts.append({
                "actor": c0, "origin": c1, "backer": cell(r, 2), "infrastructure": cell(r, 3),
                "targets": cell(r, 4), "beneficiaries": cell(r, 5), "ttps": cell(r, 6),
                "source": re.sub(r"\s*\(`?https?://[^)]+`?\)", "", src).strip(),
                "sourceUrl": extract_first_url(src), "marketBeneficiary": cell(r, 8),
            })
        elif sec == "precedents" and c1:
            src = cell(r, 4)
            precedents.append({
                "date": re.sub(r"\.0$", "", c0), "event": c1, "sectorImpact": cell(r, 2),
                "lesson": cell(r, 3),
                "source": re.sub(r"\s*\(`?https?://[^)]+`?\)", "", src).strip(),
                "sourceUrl": extract_first_url(src),
            })
        elif sec == "cisaFeeds" and cell(r, 2):
            cisa_feeds.append({"name": c0, "format": c1, "url": cell(r, 2), "tracks": cell(r, 3)})
        elif sec == "cisaAdvisories" and c1:
            cisa_adv.append({
                "date": c0, "advisoryId": c1, "title": cell(r, 2),
                "attribution": cell(r, 3), "relevance": cell(r, 4), "url": cell(r, 5),
            })
    if threats:
        out["threats"] = threats
    if apts:
        out["apts"] = apts
    if precedents:
        out["precedents"] = precedents
    if cisa_feeds:
        out["cisaFeeds"] = cisa_feeds
    if cisa_adv:
        out["cisaAdvisories"] = cisa_adv

    out.setdefault("meta", {})
    out["meta"]["snapshotTimestamp"] = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    out["meta"]["tabsRead"] = len(sheet_map)
    out["meta"]["dedupStats"] = {
        "corePrimes": len(out.get("corePrimes", [])),
        "globalTech": len(out.get("globalTech", [])),
        "adjacentLayers": len(out.get("adjacentLayers", [])),
        "contracts": len(out.get("contracts", [])),
        "powerPlayersUnique": len(out.get("powerPlayers", [])),
        "catalysts": len(out.get("catalysts", [])),
        "monitorFeed": len(out.get("monitorFeed", [])),
        "sourcesUnique": len(out.get("sources", [])),
        "telegramUnique": len(out.get("telegram", [])),
        "threats": len(out.get("threats", [])),
        "apts": len(out.get("apts", [])),
        "precedents": len(out.get("precedents", [])),
        "cisaFeeds": len(out.get("cisaFeeds", [])),
        "cisaAdvisories": len(out.get("cisaAdvisories", [])),
        "blueprintUnique": len(out.get("intelBlueprint", [])),
        "nuclearEntities": len(out.get("nuclearEntities", [])),
        "nuclearStates": len(out.get("nuclearStates", [])),
        "nuclearPolicies": len(out.get("nuclearPolicies", [])),
        "aiEntities": len(out.get("aiEntities", [])),
        "aiPrograms": len(out.get("aiPrograms", [])),
        "aiStates": len(out.get("aiStates", [])),
        "aiRecommendations": len(out.get("aiRecommendations", [])),
    }
    return out


def key_for_collection(name: str, row: Dict[str, Any]) -> str:
    for field in ("id", "ticker", "actor", "company", "name", "entity", "program", "item", "state", "advisoryId", "headline", "event"):
        if row.get(field):
            return f"{row[field]}"
    return json.dumps(row, sort_keys=True)[:60]


def diff_snapshots(old: Dict[str, Any], new: Dict[str, Any]) -> Dict[str, Any]:
    diffs: Dict[str, Any] = {}
    keys = sorted((set(old.keys()) | set(new.keys())) - {"meta"})
    for k in keys:
        o_list = old.get(k, [])
        n_list = new.get(k, [])
        if len(o_list) != len(n_list):
            o_keys = {key_for_collection(k, r) for r in o_list}
            n_keys = {key_for_collection(k, r) for r in n_list}
            diffs[k] = {
                "oldCount": len(o_list),
                "newCount": len(n_list),
                "added": sorted(n_keys - o_keys)[:25],
                "removed": sorted(o_keys - n_keys)[:25],
            }
        else:
            o_map = {key_for_collection(k, r): r for r in o_list}
            n_map = {key_for_collection(k, r): r for r in n_list}
            added = sorted(set(n_map) - set(o_map))
            removed = sorted(set(o_map) - set(n_map))
            if added or removed:
                diffs[k] = {
                    "oldCount": len(o_list),
                    "newCount": len(n_list),
                    "added": added[:25],
                    "removed": removed[:25],
                }
    return diffs


def audit_dataset(data: Dict[str, Any], raw_sheets: Optional[Dict[str, List[List[str]]]] = None) -> Dict[str, Any]:
    issues: List[Dict[str, Any]] = []
    counts = {k: len(v) for k, v in data.items() if isinstance(v, list)}

    def add(severity: str, category: str, target: str, detail: str) -> None:
        issues.append({"severity": severity, "category": category, "target": target, "detail": detail})

    # 1. Formula errors across raw sheets
    if raw_sheets:
        for tab, rows in raw_sheets.items():
            for ri, row in enumerate(rows, 1):
                for ci, val in enumerate(row, 1):
                    s = clean_str(val)
                    if FORMULA_ERROR_RE.match(s):
                        add("high", "formula_error", f"{tab} R{ri}C{ci}", f"Cell evaluates to {s}")

    # 2. Check duplicate IDs/keys
    dup_checks = [
        ("threats", "id"),
        ("intelBlueprint", "id"),
        ("aiRecommendations", "id"),
        ("corePrimes", "ticker"),
        ("globalTech", "name"),
        ("telegram", "url"),
        ("sources", "url"),
        ("powerPlayers", "company"),
    ]
    for coll, field in dup_checks:
        seen = collections.Counter(
            normalize_key(str(r.get(field, "")))
            for r in data.get(coll, [])
            if str(r.get(field, "")).strip()
        )
        for val, cnt in seen.items():
            if cnt > 1:
                add("medium", "duplicate_key", f"{coll}.{field}", f"Duplicate normalized key '{val}' appears {cnt} times")

    # 3. URL hygiene: reused contract URLs, http:// links, legacy defense.gov
    contract_urls = collections.Counter(r.get("url", "").strip() for r in data.get("contracts", []) if r.get("url"))
    for url, cnt in contract_urls.items():
        if cnt > 1:
            entities = [r["entity"] for r in data.get("contracts", []) if r.get("url", "").strip() == url]
            add("high", "reused_source_url", "contracts", f"Same URL used on {cnt} unrelated contract rows ({', '.join(entities)}): {url}")

    legacy_defense_gov = []
    http_links = []
    missing_urls = []
    for coll, rows in data.items():
        if not isinstance(rows, list):
            continue
        for i, r in enumerate(rows):
            ident = key_for_collection(coll, r)
            for fk in ("url", "sourceUrl", "refUrl", "irUrl", "newsUrl"):
                if fk not in r:
                    continue
                v = clean_str(r.get(fk))
                if not v:
                    if coll in ("contracts", "sources", "telegram", "intelBlueprint"):
                        missing_urls.append(f"{coll}[{ident}].{fk}")
                    continue
                if not v.startswith(("http://", "https://")):
                    continue
                if v.startswith("http://"):
                    http_links.append(f"{coll}[{ident}].{fk}: {v}")
                if "defense.gov" in v.lower():
                    legacy_defense_gov.append(f"{coll}[{ident}].{fk}: {v}")

    if legacy_defense_gov:
        add("medium", "legacy_domain", "defense.gov -> war.gov", f"{len(legacy_defense_gov)} URL(s) still point to defense.gov (sample: {legacy_defense_gov[0]})")
    if http_links:
        add("low", "insecure_http_url", "http:// links", f"{len(http_links)} non-HTTPS link(s) found (sample: {http_links[0]})")
    if missing_urls:
        add("low", "missing_url", "empty URLs", f"{len(missing_urls)} empty URL field(s) across core link collections")

    # 4. Data completeness checks (null prices / missing defRev / SEC fallback IR URLs)
    gt_no_price = [r["name"] for r in data.get("globalTech", []) if r.get("price") is None and "private" not in r.get("ticker", "").lower() and "state" not in r.get("ticker", "").lower()]
    if gt_no_price:
        add("low", "missing_market_price", "globalTech", f"{len(gt_no_price)} public Global & Defense-Tech row(s) missing price: {', '.join(gt_no_price)}")

    adj_no_price = [r["ticker"] for r in data.get("adjacentLayers", []) if r.get("price") is None]
    if adj_no_price:
        add("low", "missing_market_price", "adjacentLayers", f"{len(adj_no_price)} Adjacent Layers proxy row(s) missing price: {', '.join(adj_no_price)}")

    pp_sec_fallback = [r["company"] for r in data.get("powerPlayers", []) if r.get("irUrl", "").rstrip("/") == "https://www.sec.gov/edgar"]
    if pp_sec_fallback:
        add("low", "generic_ir_url", "powerPlayers", f"{len(pp_sec_fallback)} entity row(s) use generic SEC EDGAR link instead of corporate IR page: {', '.join(pp_sec_fallback[:8])}")

    # 5. Cross-tab count checks against Start Here KPI row
    if raw_sheets and "Start Here" in raw_sheets:
        sh = raw_sheets["Start Here"]
        kpi_header_idx = None
        for i, row in enumerate(sh):
            if row and "Total Tabs" in row[0]:
                kpi_header_idx = i
                break
        if kpi_header_idx is not None and kpi_header_idx + 1 < len(sh):
            headers = sh[kpi_header_idx]
            vals = sh[kpi_header_idx + 1]
            sh_kpis = {clean_str(headers[i]): clean_str(vals[i]) for i in range(min(len(headers), len(vals))) if clean_str(headers[i])}
            checks = [
                ("Tracked Entities", len(data.get("powerPlayers", []))),
                ("Telegram OSINT Channels", len(data.get("telegram", []))),
                ("Threat Vectors", len(data.get("threats", []))),
                ("APT & Cyber Actors", len(data.get("apts", []))),
                ("Intel Blueprint Entries", len(data.get("intelBlueprint", []))),
                ("Weekday Monitor Rows", len(data.get("monitorFeed", []))),
            ]
            for label, actual in checks:
                expected_str = sh_kpis.get(label)
                if expected_str and expected_str.isdigit() and int(expected_str) != actual:
                    add("medium", "kpi_mismatch", f"Start Here -> {label}", f"Start Here says {expected_str}, parsed snapshot has {actual}")

    # 6. Check Threat Summaries severity/origin rollups
    apt_origins = collections.Counter(r.get("origin", "Unknown") for r in data.get("apts", []))
    threat_sevs = collections.Counter(r.get("severity", "Unknown") for r in data.get("threats", []))
    nuclear_total_warheads = sum(r.get("warheads", 0) for r in data.get("nuclearStates", []) if "nato" not in r.get("state", "").lower())

    summary = {
        "totalIssues": len(issues),
        "bySeverity": dict(collections.Counter(i["severity"] for i in issues)),
        "legacyDefenseGovUrls": legacy_defense_gov,
        "httpLinks": http_links,
        "missingUrls": missing_urls,
        "aptOrigins": dict(apt_origins),
        "threatSeverities": dict(threat_sevs),
        "nuclearWarheadsNonNatoSum": nuclear_total_warheads,
    }

    return {
        "generatedAt": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "spreadsheetId": SPREADSHEET_ID,
        "collectionCounts": counts,
        "summary": summary,
        "issues": issues,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Sync & audit GTRAX Google Sheet vs snapshot.json")
    parser.add_argument("--write", action="store_true", help="Write updated snapshot to data/snapshot.json")
    parser.add_argument("--offline", action="store_true", help="Audit local data/snapshot.json without calling gsheets")
    args = parser.parse_args()

    with open(SNAPSHOT_PATH, "r", encoding="utf-8") as f:
        old_snap = json.load(f)

    raw_sheets = None
    if args.offline:
        new_snap = old_snap
        diffs = {}
        print("Running offline audit against local data/snapshot.json...")
    else:
        print("Fetching all 15 tabs from Google Sheets (read-only)...")
        raw_sheets = fetch_all_tabs()
        new_snap = map_sheets_to_snapshot(raw_sheets, old_snap)
        diffs = diff_snapshots(old_snap, new_snap)

    report = audit_dataset(new_snap, raw_sheets)
    report["diffs"] = diffs

    with open(AUDIT_PATH, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2, ensure_ascii=False)
        f.write("\n")

    if args.write and not args.offline:
        with open(SNAPSHOT_PATH, "w", encoding="utf-8") as f:
            json.dump(new_snap, f, indent=2, ensure_ascii=False)
            f.write("\n")
        print(f"Updated {SNAPSHOT_PATH}")

    print(f"Wrote audit report to {AUDIT_PATH}")
    print("\n=== DIFF SUMMARY ===")
    if not diffs:
        print("  (No structural/row-count differences)")
    for k, d in diffs.items():
        print(f"  {k}: {d['oldCount']} -> {d['newCount']} | +{d['added']} | -{d['removed']}")

    print("\n=== AUDIT SUMMARY ===")
    print(f"  Total issues: {report['summary']['totalIssues']} | By severity: {report['summary']['bySeverity']}")
    for issue in report["issues"]:
        print(f"  [{issue['severity'].upper()}] {issue['category']} ({issue['target']}): {issue['detail']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
