"""Phase 1: AI Tools Pipeline + Independent QA Auditor for QEN-AI-10.

Generates:
  - data/ai-tools/all.json  (single JSON schema)
  - data/index.json         (manifest)

Enforces:
  - data/affiliates.json is read-only (never modified)
  - 4-point Independent QA Audit (Affiliate lock, Schema, URL alive, 24h Freshness)
"""

from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
AFFILIATES_PATH = ROOT / "data" / "affiliates.json"
OUT_FILE = ROOT / "data" / "ai-tools" / "all.json"
MANIFEST_FILE = ROOT / "data" / "index.json"
USER_AGENT = "QEN-AI-10-Pipeline/1.0 (+https://qen.us)"

SEED_META: dict[str, dict[str, Any]] = {
    "systeme.io": {
        "id": "systeme-io",
        "subcategory": "marketing-seo",
        "desc": "Build sales funnels & email lists free · 1-click templates",
        "url": "https://systeme.io",
        "tags": ["vendor:systeme", "price:free", "user:creator", "user:business"],
        "score": 99.0,
        "prev_rank": 1,
    },
    "decktopus": {
        "id": "decktopus",
        "subcategory": "design",
        "desc": "Generate pitch decks & slides in 60s · No design skills needed",
        "url": "https://www.decktopus.com",
        "tags": ["vendor:decktopus", "price:paid", "user:business", "user:creator"],
        "score": 97.5,
        "prev_rank": 2,
    },
    "mangools": {
        "id": "mangools",
        "subcategory": "marketing-seo",
        "desc": "Find low-competition keywords & track Google rankings fast",
        "url": "https://mangools.com",
        "tags": ["vendor:mangools", "price:free-trial", "user:business", "user:creator"],
        "score": 96.0,
        "prev_rank": 3,
    },
    "aragon ai": {
        "id": "aragon-ai",
        "subcategory": "image",
        "desc": "Turn selfies into studio headshots · 15% off code: STJNVIXX",
        "url": "https://www.aragon.ai",
        "tags": ["vendor:aragon", "price:paid", "user:beginner", "user:business"],
        "score": 95.0,
        "prev_rank": 5,
    },
    "fliki": {
        "id": "fliki",
        "subcategory": "video",
        "desc": "Turn blog posts into narrated videos in 2 minutes · Free plan",
        "url": "https://fliki.ai",
        "tags": ["vendor:fliki", "price:free", "user:creator"],
        "score": 94.0,
        "prev_rank": 4,
    },
    "rytr": {
        "id": "rytr",
        "subcategory": "writing-content",
        "desc": "Write blogs, ads & emails 10x faster · Free plan available",
        "url": "https://rytr.me",
        "tags": ["vendor:rytr", "price:free", "user:creator", "user:business"],
        "score": 93.0,
        "prev_rank": 6,
    },
    "emailoctopus": {
        "id": "emailoctopus",
        "subcategory": "marketing-seo",
        "desc": "Send newsletters & automations for free up to 2,500 subscribers",
        "url": "https://emailoctopus.com",
        "tags": ["vendor:emailoctopus", "price:free", "user:business", "user:creator"],
        "score": 92.0,
        "prev_rank": 7,
    },
    "opusclip": {
        "id": "opusclip",
        "subcategory": "video",
        "desc": "Turn 1 long video into 10 viral Shorts with auto-captions",
        "url": "https://www.opus.pro",
        "tags": ["vendor:opusclip", "price:free-trial", "user:creator"],
        "score": 91.5,
        "prev_rank": 9,
    },
    "elevenlabs": {
        "id": "elevenlabs",
        "subcategory": "voice-audio",
        "desc": "Clone your voice in 30s & dub videos in 29 languages · Free tier",
        "url": "https://elevenlabs.io",
        "tags": ["vendor:elevenlabs", "price:free", "user:creator", "user:dev"],
        "score": 91.0,
        "prev_rank": 8,
    },
    "customgpt.ai": {
        "id": "customgpt-ai",
        "subcategory": "chatbots",
        "desc": "Train a custom AI chatbot on your own docs & website · No code",
        "url": "https://customgpt.ai",
        "tags": ["vendor:customgpt", "price:paid", "user:business", "user:dev"],
        "score": 90.0,
        "prev_rank": 10,
    },
}


def load_affiliates() -> list[dict[str, Any]]:
    with open(AFFILIATES_PATH, "r", encoding="utf-8") as f:
        return json.load(f).get("affiliates", [])


def load_existing_clicks() -> dict[str, int]:
    if not OUT_FILE.exists():
        return {}
    try:
        with open(OUT_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
        items = data if isinstance(data, list) else data.get("items", [])
        return {item["id"]: int(item.get("clicks", 0)) for item in items if "id" in item}
    except Exception:
        return {}


def build_items() -> list[dict[str, Any]]:
    affiliates = load_affiliates()
    existing_clicks = load_existing_clicks()
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    items: list[dict[str, Any]] = []

    for idx, aff in enumerate(affiliates[:10], start=1):
        key = aff["name"].strip().lower()
        meta = SEED_META.get(key, {})
        slug = meta.get("id", key.replace(" ", "-").replace(".", "-"))
        items.append({
            "id": slug,
            "rank": idx,
            "prev_rank": meta.get("prev_rank", idx),
            "category": "ai-tools",
            "subcategory": meta.get("subcategory", "productivity"),
            "title": aff["name"],
            "desc": meta.get("desc", aff["bestFor"]),
            "url": meta.get("url", aff["url"]),
            "affiliate_url": aff["url"],
            "is_affiliate": True,
            "tags": meta.get("tags", ["user:creator"]),
            "source": "affiliates+curated",
            "score": meta.get("score", round(100.0 - idx, 1)),
            "clicks": existing_clicks.get(slug, 0),
            "updated_at": now_iso,
        })
    return items


def check_url_alive(url: str, timeout: int = 8) -> tuple[bool, int]:
    for method in ("HEAD", "GET"):
        req = urllib.request.Request(url, method=method, headers={"User-Agent": USER_AGENT})
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return (200 <= resp.status < 400, resp.status)
        except urllib.error.HTTPError as err:
            if err.code in (403, 429):
                return (True, err.code)
            if method == "HEAD" and err.code in (404, 405):
                continue
            return (False, err.code)
        except Exception:
            if method == "HEAD":
                continue
            return (False, 0)
    return (False, 0)


def audit(items: list[dict[str, Any]], check_http: bool = True) -> list[str]:
    """4-point Independent QA Audit (Agent 4 Gate)."""
    errors: list[str] = []
    aff_by_name = {a["name"].lower(): a["url"] for a in load_affiliates()}
    required = ("id", "rank", "category", "title", "url", "score", "updated_at")
    seen_ids: set[str] = set()
    now = datetime.now(timezone.utc)

    if not items:
        return ["Empty AI Tools dataset"]

    for item in items:
        for field in required:
            val = item.get(field)
            if val is None or (isinstance(val, str) and not val.strip()):
                errors.append(f"Missing required field '{field}' in {item.get('title')}")
        if not (item.get("desc") or "").strip():
            errors.append(f"Empty desc in {item.get('title')}")
        if item["id"] in seen_ids:
            errors.append(f"Duplicate id: {item['id']}")
        seen_ids.add(item["id"])

        # 1. Affiliate lock
        tkey = item["title"].lower()
        if tkey in aff_by_name and item.get("affiliate_url") != aff_by_name[tkey]:
            errors.append(f"Affiliate URL mismatch for {item['title']}")

        # 4. 24h Freshness check
        try:
            ts = datetime.fromisoformat(item["updated_at"].replace("Z", "+00:00"))
            if now - ts > timedelta(hours=24):
                errors.append(f"Stale updated_at (>24h) for {item['title']}: {item['updated_at']}")
        except Exception:
            errors.append(f"Invalid updated_at for {item['title']}: {item.get('updated_at')}")

        # 3. URL reachability
        if check_http:
            target = item.get("affiliate_url") or item["url"]
            ok, code = check_url_alive(target)
            if not ok:
                errors.append(f"Dead URL ({code}) for {item['title']}: {target}")

    return errors


def main() -> int:
    items = build_items()
    check_http = os.environ.get("SKIP_HTTP_CHECK") != "1"
    errors = audit(items, check_http=check_http)
    if errors:
        print("AUDIT FAILED:")
        for e in errors:
            print("  -", e)
        return 1

    OUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    with open(OUT_FILE, "w", encoding="utf-8", newline="\n") as f:
        json.dump(items, f, ensure_ascii=False, indent=2)

    manifest = {
        "updated_at": items[0]["updated_at"],
        "categories": [
            {"id": "ai-tools", "name": "AI Tools", "file": "data/ai-tools/all.json", "count": len(items)}
        ],
    }
    with open(MANIFEST_FILE, "w", encoding="utf-8", newline="\n") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)

    print(f"AUDIT PASS: {len(items)} items -> {OUT_FILE.relative_to(ROOT)} & {MANIFEST_FILE.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
