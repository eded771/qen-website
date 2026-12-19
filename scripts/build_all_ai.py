"""Build & QA-audit all 9 root categories × 10 subcategories (90 JSON files, 900 items)."""

from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from ai_seeds_part1 import SEEDS_PART1
from ai_seeds_part2 import SEEDS_PART2
from build_ai_tools import SUBCATEGORIES as TOOLS_SEEDS

ROOT = Path(__file__).resolve().parent.parent
AFFILIATES_PATH = ROOT / "data" / "affiliates.json"
MANIFEST_FILE = ROOT / "data" / "index.json"
USER_AGENT = "QEN-AI-10-Pipeline/1.0 (+https://qen.us)"

ALL_ROOTS = {
    "ai-tools": TOOLS_SEEDS,
    **SEEDS_PART1,
    **SEEDS_PART2,
}


def load_affiliates() -> dict[str, dict[str, Any]]:
    with open(AFFILIATES_PATH, "r", encoding="utf-8") as f:
        affs = json.load(f).get("affiliates", [])
    by_name: dict[str, dict[str, Any]] = {}
    for a in affs:
        by_name[a["name"].lower()] = a
        for al in a.get("aliases", []):
            by_name[al.lower()] = a
    return by_name


def slugify(text: str) -> str:
    return "".join(ch if ch.isalnum() else "-" for ch in text.lower()).strip("-").replace("--", "-")


def match_aff(title: str, aff_map: dict[str, dict[str, Any]]) -> dict[str, Any] | None:
    low = title.lower()
    if low in aff_map:
        return aff_map[low]
    # Strip parenthetical suffixes like "Systeme.io (60% Lifetime)"
    base = low.split("(")[0].strip()
    return aff_map.get(base)


def check_url_alive(url: str, timeout: int = 7) -> tuple[bool, int]:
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


def main() -> int:
    aff_map = load_affiliates()
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    check_http = os.environ.get("SKIP_HTTP_CHECK") != "1"
    checked_urls: dict[str, tuple[bool, int]] = {}
    errors: list[str] = []
    manifest_cats: list[dict[str, Any]] = []
    written = 0

    if check_http:
        from concurrent.futures import ThreadPoolExecutor, as_completed
        unique_targets = list({
            (match_aff(t, aff_map)["url"] if match_aff(t, aff_map) else u)
            for subs in ALL_ROOTS.values()
            for rows in subs.values()
            for (t, _, u, _, _) in rows
        })
        with ThreadPoolExecutor(max_workers=24) as pool:
            futs = {pool.submit(check_url_alive, u): u for u in unique_targets}
            for fut in as_completed(futs):
                checked_urls[futs[fut]] = fut.result()

    for root_cat, subs in ALL_ROOTS.items():
        if len(subs) != 10:
            errors.append(f"[{root_cat}] Expected 10 subcategories, got {len(subs)}")
        sub_entries = []
        for sub, rows in subs.items():
            items: list[dict[str, Any]] = []
            seen_ids: set[str] = set()
            for idx, (title, desc, url, tags, score) in enumerate(rows, start=1):
                aff = match_aff(title, aff_map)
                aff_url = aff["url"] if aff else None
                item_id = slugify(title)
                if item_id in seen_ids:
                    errors.append(f"[{root_cat}/{sub}] Duplicate id: {item_id}")
                seen_ids.add(item_id)

                if not title or not desc or not url.startswith("http"):
                    errors.append(f"[{root_cat}/{sub}] Invalid item: {title}")

                if check_http:
                    target = aff_url or url
                    if target not in checked_urls:
                        checked_urls[target] = check_url_alive(target)
                    ok, code = checked_urls[target]
                    if not ok:
                        errors.append(f"[{root_cat}/{sub}] Dead URL ({code}) for {title}: {target}")

                items.append({
                    "id": item_id,
                    "rank": idx,
                    "prev_rank": None,
                    "category": root_cat,
                    "subcategory": sub,
                    "title": title,
                    "desc": desc,
                    "url": url,
                    "affiliate_url": aff_url,
                    "is_affiliate": bool(aff_url),
                    "tags": tags,
                    "source": "curated+affiliates" if aff_url else "curated",
                    "score": score,
                    "clicks": 0,
                    "updated_at": now_iso,
                })

            if len(items) != 10:
                errors.append(f"[{root_cat}/{sub}] Expected 10 items, got {len(items)}")

            out_dir = ROOT / "data" / root_cat
            out_dir.mkdir(parents=True, exist_ok=True)
            with open(out_dir / f"{sub}.json", "w", encoding="utf-8", newline="\n") as f:
                json.dump(items, f, ensure_ascii=False, indent=2)
            written += 1
            sub_entries.append({"id": sub, "count": len(items), "file": f"data/{root_cat}/{sub}.json"})

        manifest_cats.append({"id": root_cat, "subcategories": sub_entries})

    if errors:
        print(f"AUDIT FAILED ({len(errors)} errors):")
        for e in errors[:25]:
            print("  -", e)
        return 1

    with open(MANIFEST_FILE, "w", encoding="utf-8", newline="\n") as f:
        json.dump({"updated_at": now_iso, "categories": manifest_cats}, f, ensure_ascii=False, indent=2)

    print(f"AUDIT PASS: {len(ALL_ROOTS)} roots × 10 subs = {written} files ({written * 10} items, {len(checked_urls)} unique URLs verified)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
