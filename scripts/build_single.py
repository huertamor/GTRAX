#!/usr/bin/env python3
"""Bundle the modular GTRAX dashboard into a standalone single-file HTML copy.

Output: Global_Defense_Intelligence_Dashboard.html (suitable for Google Drive
download & double-click offline viewing via file://).
"""

import json
import os
import re
import subprocess
import sys
import tempfile

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_PATH = os.path.join(REPO_ROOT, "Global_Defense_Intelligence_Dashboard.html")

MODULE_ORDER = [
    "src/config.js",
    "src/utils.js",
    "src/normalize.js",
    "src/ui.js",
    "src/sync.js",
    "src/tabs/markets.js",
    "src/tabs/overview.js",
    "src/tabs/catalysts.js",
    "src/tabs/monitor.js",
    "src/tabs/players.js",
    "src/tabs/threats.js",
    "src/tabs/sources.js",
    "src/tabs/nuclear.js",
    "src/tabs/ai_ic.js",
    "src/app.js",
]

IMPORT_RE = re.compile(r"^\s*import\s+.*?;\s*$", re.M)
EXPORT_DECL_RE = re.compile(r"^export\s+(?=(?:async\s+)?(?:function|const|let|var)\s)", re.M)


def strip_esm(code: str) -> str:
    code = IMPORT_RE.sub("", code)
    code = EXPORT_DECL_RE.sub("", code)
    return code.strip()


def build() -> int:
    html = open(os.path.join(REPO_ROOT, "index.html"), "r", encoding="utf-8").read()
    css = open(os.path.join(REPO_ROOT, "assets", "styles.css"), "r", encoding="utf-8").read()
    snap = json.load(open(os.path.join(REPO_ROOT, "data", "snapshot.json"), "r", encoding="utf-8"))
    # Escape </script> safely inside embedded JSON
    snap_json = json.dumps(snap, ensure_ascii=False).replace("</script>", "<\\/script>")

    chunks = []
    for rel in MODULE_ORDER:
        raw = open(os.path.join(REPO_ROOT, rel), "r", encoding="utf-8").read()
        chunks.append(f"// --- {rel} ---\n{strip_esm(raw)}")
    bundle_js = "(function () {\n'use strict';\n\n" + "\n\n".join(chunks) + "\n\n})();\n"

    # Syntax-check the bundled JS with node if available
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as tmp:
        tmp.write(bundle_js)
        tmp_path = tmp.name
    try:
        res = subprocess.run(["node", "--check", tmp_path], capture_output=True, text=True)
        if res.returncode != 0:
            print("BUNDLE SYNTAX ERROR:\n" + res.stderr, file=sys.stderr)
            return 1
    except FileNotFoundError:
        pass
    finally:
        os.unlink(tmp_path)

    html = html.replace(
        '<link rel="stylesheet" href="assets/styles.css" />',
        f"<style>\n{css.strip()}\n  </style>",
    )
    html = html.replace(
        '<script type="module" src="src/app.js"></script>',
        f'<script id="embedded-snapshot" type="application/json">{snap_json}</script>\n  <script>\n{bundle_js}  </script>',
    )

    with open(OUT_PATH, "w", encoding="utf-8") as f:
        f.write(html)
    print(f"Built standalone bundle: {OUT_PATH} ({len(html):,} bytes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(build())
