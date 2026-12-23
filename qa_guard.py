#!/usr/bin/env python3
"""
QEN.US Pre-Commit & Pre-Deploy Safety Guard
Blocks:
  1. Korean/Hangul characters in any public web asset (.html/.js/.json/.css/.xml)
  2. Known back-button trap / exit-hijack domains (blocked_domains.txt)
  3. Invalid AdSense manual slots (data-ad-slot="auto"), invalid JSON, or JS syntax errors
  4. (--browser) Homepage whitespace gaps, horizontal overflow, or local 4xx/5xx errors
  5. (--check-links) Live Playwright audit for back-button traps and exit-intent hijacks
"""
import argparse
import functools
import http.server
import json
import os
import re
import socketserver
import subprocess
import sys
import tempfile
import threading

ROOT = os.path.dirname(os.path.abspath(__file__))
HANGUL_RE = re.compile(r"[\uac00-\ud7af]")
WEB_EXTS = (".html", ".js", ".json", ".css", ".xml")
SKIP_FILES = {"qa_guard.py", "blocked_domains.txt"}


def load_blocklist():
    path = os.path.join(ROOT, "blocked_domains.txt")
    if not os.path.exists(path):
        return []
    entries = []
    for raw in open(path, encoding="utf-8"):
        line = raw.strip().lower()
        if line and not line.startswith("#"):
            entries.append(line)
    return entries


def iter_web_files():
    for root_dir, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in (".git", ".github", "node_modules", "__pycache__")]
        for fn in sorted(files):
            if fn in SKIP_FILES:
                continue
            if fn.endswith(WEB_EXTS):
                yield os.path.join(root_dir, fn)


def check_static():
    errors = []
    blocklist = load_blocklist()
    has_node = subprocess.run(["node", "-v"], capture_output=True).returncode == 0

    for path in iter_web_files():
        rel = os.path.relpath(path, ROOT)
        txt = open(path, encoding="utf-8", errors="replace").read()
        low = txt.lower()

        # 1. Zero Hangul rule
        if HANGUL_RE.search(txt):
            sample = HANGUL_RE.findall(txt)[:5]
            errors.append(f"[HANGUL] {rel}: found Korean characters {sample}")

        # 2. Blocklist check
        for blocked in blocklist:
            if blocked in low:
                errors.append(f"[BLOCKED_DOMAIN] {rel}: contains forbidden pattern '{blocked}'")

        # 3. Invalid AdSense slot="auto"
        if path.endswith(".html") and ('data-ad-slot="auto"' in low or "data-ad-slot='auto'" in low):
            errors.append(f"[ADSENSE] {rel}: invalid data-ad-slot='auto' breaks layout and returns HTTP 400")

        # 4. JSON validation
        if path.endswith(".json"):
            try:
                json.loads(txt)
            except Exception as exc:
                errors.append(f"[JSON] {rel}: {exc}")

        # 5. JS syntax validation
        if has_node and path.endswith(".js"):
            r = subprocess.run(["node", "--check", path], capture_output=True, text=True)
            if r.returncode != 0:
                errors.append(f"[JS] {rel}: {r.stderr.strip()}")
        elif has_node and path.endswith(".html"):
            for idx, m in enumerate(re.finditer(r"<script([^>]*)>([\s\S]*?)</script>", txt, re.I)):
                attrs, code = m.group(1), m.group(2)
                if "src=" in attrs.lower() or not code.strip():
                    continue
                if "application/ld+json" in attrs.lower():
                    try:
                        json.loads(code)
                    except Exception as exc:
                        errors.append(f"[JSON_LD] {rel}#script{idx + 1}: {exc}")
                    continue
                ext = ".mjs" if "module" in attrs.lower() else ".js"
                with tempfile.NamedTemporaryFile("w", suffix=ext, delete=False, encoding="utf-8") as tf:
                    tf.write(code)
                    tname = tf.name
                r = subprocess.run(["node", "--check", tname], capture_output=True, text=True)
                os.unlink(tname)
                if r.returncode != 0:
                    errors.append(f"[INLINE_JS] {rel}#script{idx + 1}: {r.stderr.strip()}")

    return errors


def check_browser():
    from playwright.sync_api import sync_playwright

    errors = []
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)

    class QuietHandler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=ROOT, **kwargs)

        def log_message(self, *args):
            pass

    httpd = socketserver.TCPServer(("127.0.0.1", 0), QuietHandler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()

    pages = [
        "index.html",
        "directory.html",
        "ten.html?top=ai-websites",
        "blog/index.html",
        "blog/top-10-free-senior-benefits-2026.html",
    ]
    for fn in sorted(os.listdir(ROOT)):
        if fn.endswith("-top10.html"):
            pages.append(fn)

    try:
        with sync_playwright() as p:
            b = p.chromium.launch(headless=True)
            for vp in [{"width": 1280, "height": 900}, {"width": 390, "height": 844}]:
                for path in pages:
                    page = b.new_page(viewport=vp)
                    perrs, bad = [], []
                    page.on("pageerror", lambda e: perrs.append(str(e)))
                    page.on(
                        "response",
                        lambda r: bad.append((r.status, r.url)) if r.status >= 400 and "127.0.0.1" in r.url else None,
                    )
                    page.goto(f"http://127.0.0.1:{port}/{path}", wait_until="networkidle", timeout=15000)
                    page.wait_for_timeout(300)
                    info = page.evaluate(
                        """() => {
                        const ko = (document.body.innerText.match(/[\\uac00-\\ud7af]+/g) || []).length;
                        const band = document.querySelector('.band');
                        const val = document.querySelector('.value-bar');
                        return {
                            ko,
                            overflow: document.documentElement.scrollWidth > window.innerWidth,
                            gapPx: band && val ? Math.round(band.getBoundingClientRect().top - val.getBoundingClientRect().bottom) : null
                        };
                    }"""
                    )
                    if info["ko"] > 0:
                        errors.append(f"[RENDER_HANGUL] {path} ({vp['width']}px): {info['ko']} tokens")
                    if info["overflow"]:
                        errors.append(f"[OVERFLOW] {path} ({vp['width']}px): horizontal overflow detected")
                    if path == "index.html" and info["gapPx"] is not None and info["gapPx"] > 40:
                        errors.append(f"[HOMEPAGE_GAP] index.html ({vp['width']}px): gapPx={info['gapPx']} > 40")
                    for pe in perrs:
                        errors.append(f"[PAGE_ERROR] {path}: {pe}")
                    for st, u in bad:
                        errors.append(f"[LOCAL_HTTP_{st}] {path}: {u}")
                    page.close()
            b.close()
    finally:
        httpd.shutdown()

    return errors


def collect_external_urls():
    urls = {}
    targets = ["index.html"]
    for fn in sorted(os.listdir(ROOT)):
        if fn.endswith(("-top10.html", "-top10.json", "-top10.js")):
            targets.append(fn)

    for rel in targets:
        txt = open(os.path.join(ROOT, rel), encoding="utf-8", errors="replace").read()
        for m in re.finditer(r'https?://[^\s"\'<>)]+', txt):
            u = m.group(0).rstrip(".,;:")
            if any(skip in u for skip in ("pagead2.googlesyndication.com", "tp-em.com", "formsubmit.co", "qen.us", "blog.qen.us", "fonts.googleapis.com", "gstatic.com", "firebase")):
                continue
            urls.setdefault(u, []).append(rel)
    return urls


def check_links():
    from playwright.sync_api import sync_playwright

    urls = collect_external_urls()
    traps = []
    warnings = []
    print(f"Auditing {len(urls)} external URLs for back-button / exit-intent traps...", flush=True)

    with sync_playwright() as p:
        b = p.chromium.launch(headless=True)
        for u, sources in sorted(urls.items()):
            page = b.new_page(viewport={"width": 1280, "height": 800})
            dialogs = []
            page.on("dialog", lambda d: (dialogs.append(f"{d.type}:{d.message[:50]}"), d.dismiss()))
            try:
                page.goto("about:blank")
                page.set_content("<a id='go' href='#'>home</a>")
                home_url = page.url
                resp = page.goto(u, wait_until="domcontentloaded", timeout=12000)
                status = resp.status if resp else 0
                page.wait_for_timeout(1200)
                flags = page.evaluate(
                    """() => {
                    const h = document.documentElement ? document.documentElement.innerHTML : '';
                    return {
                        beforeunload: !!window.onbeforeunload,
                        backTrapPattern: /backhijack|history\\.pushState\\([^)]*\\)[^;]{0,120}popstate|popstate[^;]{0,120}history\\.pushState/is.test(h),
                        exitIntentPopup: /EXIT-INTENT POPUP|defaultexitintent|exitIntent\\s*===\\s*true/i.test(h)
                    };
                }"""
                )
                try:
                    page.mouse.click(100, 100)
                except Exception:
                    pass
                page.wait_for_timeout(200)
                try:
                    page.go_back(timeout=4000)
                except Exception:
                    pass
                page.wait_for_timeout(400)
                stuck = page.url != home_url and "about:blank" not in page.url

                if dialogs or (stuck and (flags["beforeunload"] or flags["backTrapPattern"] or flags["exitIntentPopup"])):
                    traps.append(f"[TRAP_BLOCKED] {u} (in {sources[0]}): stuck={stuck} dialogs={dialogs} flags={flags}")
                elif stuck:
                    # Could be multi-hop HTTP redirect (e.g. shortener); report as info/warn
                    warnings.append(f"[REDIRECT_HOP] {u} (in {sources[0]}): go_back stopped at {page.url[:70]} (status={status})")
            except Exception as e:
                warnings.append(f"[FETCH_WARN] {u} (in {sources[0]}): {str(e)[:80]}")
            finally:
                page.close()
        b.close()

    for w in warnings:
        print("WARN:", w)
    return traps


def main():
    parser = argparse.ArgumentParser(description="QEN.US safety, hijack-blocker, and layout QA guard")
    parser.add_argument("--browser", action="store_true", help="Run desktop & mobile Playwright layout QA")
    parser.add_argument("--check-links", action="store_true", help="Audit external Top 10 links for back-button/exit traps")
    args = parser.parse_args()

    errors = check_static()
    if args.browser:
        errors.extend(check_browser())
    if args.check_links:
        errors.extend(check_links())

    if errors:
        print("QA_GUARD FAILED:")
        for e in errors:
            print(" ", e)
        sys.exit(1)

    print("QA_GUARD PASSED: 0 errors")


if __name__ == "__main__":
    main()
