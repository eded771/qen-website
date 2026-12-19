"""4-Stage AI Data Automation Pipeline for QEN.US.

Stages:
  1. Collector: Fetch open-source AI (GitHub), models (Hugging Face), and news (RSS).
  2. Curator & Affiliate Matcher: Normalize schema, deduplicate, and lock affiliate links.
  3. Independent Auditor: Verify schema, affiliate integrity, and URL reachability.
  4. Publisher: Write validated JSON files to data/ai/ only if audit passes.
"""

from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
AFFILIATES_PATH = ROOT / "data" / "affiliates.json"
OUT_DIR = ROOT / "data" / "ai"
USER_AGENT = "QEN-US-AI-Pipeline/1.0 (+https://qen.us)"


def fetch_json(url: str, timeout: int = 15) -> Any:
    """Fetch and parse JSON from a URL."""
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8", errors="ignore"))


def fetch_text(url: str, timeout: int = 15) -> str:
    """Fetch raw text from a URL."""
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="ignore")


# ---------------------------------------------------------------------------
# Stage 1: Collector
# ---------------------------------------------------------------------------

def collect_github_ai(limit: int = 10) -> list[dict[str, Any]]:
    """Collect top open-source AI repositories from GitHub Search API."""
    url = (
        "https://api.github.com/search/repositories"
        "?q=topic%3Aai&sort=stars&order=desc&per_page=15"
    )
    data = fetch_json(url)
    items = []
    for repo in data.get("items", []):
        name = repo.get("name") or ""
        desc = (repo.get("description") or "").strip()
        html_url = repo.get("html_url") or ""
        if not name or not html_url:
            continue
        stars = repo.get("stargazers_count", 0)
        items.append({
            "name": name,
            "desc": desc[:140] if desc else f"Open-source AI project ({stars:,} stars).",
            "url": html_url,
            "source": "github",
        })
        if len(items) >= limit:
            break
    return items


def collect_huggingface_models(limit: int = 10) -> list[dict[str, Any]]:
    """Collect trending/top AI models from Hugging Face API."""
    url = "https://huggingface.co/api/models?sort=likes&direction=-1&limit=15"
    data = fetch_json(url)
    items = []
    for m in data:
        model_id = m.get("id") or ""
        if not model_id:
            continue
        likes = m.get("likes", 0)
        task = m.get("pipeline_tag") or "AI model"
        items.append({
            "name": model_id,
            "desc": f"{task} · {likes:,} likes on Hugging Face.",
            "url": f"https://huggingface.co/{model_id}",
            "source": "huggingface",
        })
        if len(items) >= limit:
            break
    return items


def collect_ai_news(limit: int = 10) -> list[dict[str, Any]]:
    """Collect latest AI news from official RSS feeds."""
    feeds = [
        ("TechCrunch AI", "https://techcrunch.com/category/artificial-intelligence/feed/"),
        ("The Verge AI", "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml"),
    ]
    items = []
    for source_name, feed_url in feeds:
        try:
            xml_text = fetch_text(feed_url, timeout=12)
            root = ET.fromstring(xml_text)
        except Exception as exc:
            print(f"[Collector] RSS skip {source_name}: {exc}")
            continue

        # Handle both RSS <item> and Atom <entry>
        entries = root.findall(".//item") or root.findall(".//{http://www.w3.org/2005/Atom}entry")
        for entry in entries[:6]:
            title_el = entry.find("title") or entry.find("{http://www.w3.org/2005/Atom}title")
            link_el = entry.find("link") or entry.find("{http://www.w3.org/2005/Atom}link")
            title = (title_el.text or "").strip() if title_el is not None else ""
            href = ""
            if link_el is not None:
                href = (link_el.text or "").strip() or (link_el.get("href") or "").strip()
            if title and href:
                items.append({
                    "name": title[:110],
                    "desc": f"Latest AI news via {source_name}.",
                    "url": href,
                    "source": source_name,
                })
        if len(items) >= limit:
            break
    return items[:limit]


# ---------------------------------------------------------------------------
# Stage 2: Curator & Affiliate Matcher
# ---------------------------------------------------------------------------

def load_affiliates() -> list[dict[str, Any]]:
    """Load verified affiliate master list."""
    with open(AFFILIATES_PATH, "r", encoding="utf-8") as f:
        return json.load(f).get("affiliates", [])


def match_affiliate(name: str, affiliates: list[dict[str, Any]]) -> dict[str, Any] | None:
    """Return matching affiliate record if name matches any alias."""
    low = name.strip().lower()
    for aff in affiliates:
        if low == aff["name"].lower() or any(a.lower() == low for a in aff.get("aliases", [])):
            return aff
    return None


def curate_list(raw_items: list[dict[str, Any]], affiliates: list[dict[str, Any]], limit: int = 10) -> list[dict[str, Any]]:
    """Deduplicate, normalize schema, and enforce affiliate URLs."""
    seen: set[str] = set()
    curated: list[dict[str, Any]] = []
    for item in raw_items:
        name = item.get("name", "").strip()
        key = name.lower()
        if not name or key in seen:
            continue
        seen.add(key)

        aff = match_affiliate(name, affiliates)
        url = aff["url"] if aff else item.get("url", "").strip()
        desc = aff["bestFor"] if aff else item.get("desc", "").strip()
        curated.append({
            "rank": len(curated) + 1,
            "name": aff["name"] if aff else name,
            "desc": desc,
            "url": url,
            "isAffiliate": bool(aff),
            "promoCode": aff.get("promoCode", "") if aff else "",
        })
        if len(curated) >= limit:
            break
    return curated


def build_affiliate_tools_top10(affiliates: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Build Top 10 AI & Marketing Tools list prioritizing verified affiliates."""
    return [
        {
            "rank": idx + 1,
            "name": aff["name"],
            "desc": aff["bestFor"],
            "url": aff["url"],
            "isAffiliate": True,
            "promoCode": aff.get("promoCode", ""),
        }
        for idx, aff in enumerate(affiliates[:10])
    ]


# ---------------------------------------------------------------------------
# Stage 3: Independent QA Auditor
# ---------------------------------------------------------------------------

def check_url_alive(url: str, timeout: int = 8) -> tuple[bool, int]:
    """Check if URL is reachable (falls back to GET if HEAD returns 404/405)."""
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


def audit_dataset(
    datasets: dict[str, list[dict[str, Any]]],
    affiliates: list[dict[str, Any]],
    check_http: bool = True,
) -> list[str]:
    """Independent QA check. Returns list of failure messages (empty = PASS)."""
    errors: list[str] = []
    aff_by_name = {a["name"].lower(): a["url"] for a in affiliates}

    for category, items in datasets.items():
        if not items:
            errors.append(f"[{category}] Empty dataset")
            continue
        seen_names: set[str] = set()
        for item in items:
            name = (item.get("name") or "").strip()
            desc = (item.get("desc") or "").strip()
            url = (item.get("url") or "").strip()
            if not name or not desc or not url.startswith("http"):
                errors.append(f"[{category}] Invalid item fields: {item}")
                continue
            if name.lower() in seen_names:
                errors.append(f"[{category}] Duplicate item: {name}")
            seen_names.add(name.lower())

            # Affiliate integrity lock check
            if name.lower() in aff_by_name and url != aff_by_name[name.lower()]:
                errors.append(f"[{category}] Affiliate URL mismatch for {name}: {url}")

            if check_http:
                ok, code = check_url_alive(url)
                if not ok:
                    errors.append(f"[{category}] Dead URL ({code}) for {name}: {url}")

    return errors


# ---------------------------------------------------------------------------
# Stage 4: Publisher
# ---------------------------------------------------------------------------

def save_outputs(datasets: dict[str, list[dict[str, Any]]]) -> None:
    """Write validated JSON files to data/ai/."""
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    updated_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    for category, items in datasets.items():
        out_path = OUT_DIR / f"{category}.json"
        payload = {"updated": updated_at, "category": category, "items": items}
        with open(out_path, "w", encoding="utf-8", newline="\n") as f:
            json.dump(payload, f, ensure_ascii=False, indent=2)


def main() -> int:
    print("Stage 1: Collecting AI data...")
    affiliates = load_affiliates()
    raw_opensource = collect_github_ai()
    raw_models = collect_huggingface_models()
    raw_news = collect_ai_news()

    print("Stage 2: Curating & matching affiliate links...")
    datasets = {
        "tools": build_affiliate_tools_top10(affiliates),
        "opensource": curate_list(raw_opensource, affiliates),
        "models": curate_list(raw_models, affiliates),
        "news": curate_list(raw_news, affiliates),
    }

    print("Stage 3: Independent QA audit...")
    check_http = os.environ.get("SKIP_HTTP_CHECK") != "1"
    errors = audit_dataset(datasets, affiliates, check_http=check_http)
    if errors:
        print("AUDIT FAILED:")
        for err in errors:
            print("  -", err)
        return 1

    print("Stage 4: Publishing validated JSONs...")
    save_outputs(datasets)
    for cat, items in datasets.items():
        print(f"  PASS {cat}.json ({len(items)} items)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
