"""Generate 760px SNS Top 10 card image + #ad caption in /sns/."""

import functools
import http.server
import json
import socketserver
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SNS_DIR = ROOT / "sns"
DATA_FILE = ROOT / "data" / "ai-tools" / "all.json"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def main() -> None:
    SNS_DIR.mkdir(parents=True, exist_ok=True)
    with open(DATA_FILE, "r", encoding="utf-8") as f:
        items = json.load(f)

    handler = functools.partial(QuietHandler, directory=str(ROOT))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{port}/"

    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": 900, "height": 1200})
        ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
        page = ctx.new_page()
        page.goto(base + "ai-top10.html?cat=tools", wait_until="domcontentloaded")
        page.wait_for_timeout(500)
        page.locator(".wrap").screenshot(path=str(SNS_DIR / "ai-tools-top10.png"))
        b.close()
    httpd.shutdown()

    top3 = items[:3]
    lines = [
        "🔥 AI Tools Top 10 — Updated Dec 2026 (#ad)",
        "",
        f"🥇 #1 {top3[0]['title']} — {top3[0]['desc']}",
        f"🥈 #2 {top3[1]['title']} — {top3[1]['desc']}",
        f"🥉 #3 {top3[2]['title']} — {top3[2]['desc']}",
        "",
        "Full Top 10 & direct links 👉 https://qen.us/ai-top10.html?cat=tools",
        "#AITools #QENUS #Top10 #Productivity #AI #ad",
    ]
    (SNS_DIR / "ai-tools-top10.txt").write_text("\n".join(lines), encoding="utf-8")
    print("SNS_GENERATED:", SNS_DIR / "ai-tools-top10.png", SNS_DIR / "ai-tools-top10.txt")


if __name__ == "__main__":
    main()
