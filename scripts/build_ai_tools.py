"""P1: Build & QA-audit all 10 AI Tools subcategory JSONs (data/ai-tools/*.json).

Enforces PROJECT-MAP.md:
  - Single JSON schema (id, rank, prev_rank: null, category, subcategory, title, desc, url, affiliate_url, is_affiliate, tags, source, score, clicks, updated_at)
  - data/affiliates.json is read-only (never modified)
  - Independent QA Audit (Affiliate lock, Schema, URL reachability, updated_at validity)
"""

from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
AFFILIATES_PATH = ROOT / "data" / "affiliates.json"
OUT_DIR = ROOT / "data" / "ai-tools"
MANIFEST_FILE = ROOT / "data" / "index.json"
USER_AGENT = "QEN-AI-10-Pipeline/1.0 (+https://qen.us)"

# 10 subcategories for AI Tools (10 items each = 100 items)
SUBCATEGORIES: dict[str, list[tuple[str, str, str, list[str], float]]] = {
    "chatbots": [
        ("ChatGPT", "Ask, write, code & analyze anything in seconds · Free tier", "https://chatgpt.com", ["vendor:openai", "price:free", "user:beginner"], 99.0),
        ("Claude", "Deep reasoning, long docs & clean code · Free tier", "https://claude.ai", ["vendor:claude", "price:free", "user:dev"], 98.5),
        ("Google Gemini", "Multimodal AI integrated with Search & Workspace · Free tier", "https://gemini.google.com", ["vendor:google", "price:free", "user:beginner"], 97.5),
        ("CustomGPT.ai", "Train a custom AI chatbot on your own docs & site · No code", "https://customgpt.ai", ["vendor:customgpt", "price:paid", "user:business"], 96.5),
        ("Perplexity", "Real-time answers with live web citations · Free tier", "https://www.perplexity.ai", ["vendor:perplexity", "price:free", "user:beginner"], 96.0),
        ("Microsoft Copilot", "AI assistant built into Windows & Microsoft 365 · Free tier", "https://copilot.microsoft.com", ["vendor:microsoft", "price:free", "user:business"], 95.0),
        ("Poe", "Chat with multiple top AI models in one place · Free tier", "https://poe.com", ["vendor:poe", "price:free", "user:beginner"], 94.0),
        ("DeepSeek Chat", "Fast open-weight reasoning & coding chat · Free", "https://chat.deepseek.com", ["vendor:oss", "price:free", "user:dev"], 93.5),
        ("Grok", "Real-time AI assistant with X/web context · Free tier", "https://grok.com", ["vendor:xai", "price:free", "user:beginner"], 92.5),
        ("HuggingChat", "Open-source AI chat powered by top open models · Free", "https://huggingface.co/chat", ["vendor:oss", "price:free", "user:dev"], 91.5),
    ],
    "writing": [
        ("Rytr", "Write blogs, ads & emails 10x faster · Free plan available", "https://rytr.me", ["vendor:rytr", "price:free", "user:creator"], 98.0),
        ("Claude", "Long-form writing & editing with natural tone · Free tier", "https://claude.ai", ["vendor:claude", "price:free", "user:creator"], 97.5),
        ("ChatGPT", "Draft articles, scripts & emails from any prompt · Free tier", "https://chatgpt.com", ["vendor:openai", "price:free", "user:beginner"], 97.0),
        ("Jasper", "Enterprise marketing copy & brand voice platform", "https://www.jasper.ai", ["vendor:jasper", "price:paid", "user:business"], 95.5),
        ("Copy.ai", "GTM AI platform for marketing copy & sales workflows", "https://www.copy.ai", ["vendor:copyai", "price:free", "user:business"], 95.0),
        ("Grammarly", "Fix grammar, tone & clarity across every app · Free tier", "https://www.grammarly.com", ["vendor:grammarly", "price:free", "user:beginner"], 94.5),
        ("Writesonic", "SEO articles & AI marketing content generator · Free trial", "https://writesonic.com", ["vendor:writesonic", "price:free-trial", "user:creator"], 93.5),
        ("QuillBot", "Paraphrase, summarize & polish writing fast · Free tier", "https://quillbot.com", ["vendor:quillbot", "price:free", "user:beginner"], 93.0),
        ("Notion AI", "Write, summarize & organize notes inside Notion", "https://www.notion.com/product/ai", ["vendor:notion", "price:paid", "user:business"], 92.0),
        ("Sudowrite", "AI story & fiction writing partner for authors", "https://www.sudowrite.com", ["vendor:sudowrite", "price:paid", "user:creator"], 91.0),
    ],
    "image": [
        ("Aragon AI", "Turn selfies into studio headshots · 15% off code: STJNVIXX", "https://www.aragon.ai", ["vendor:aragon", "price:paid", "user:beginner"], 98.5),
        ("Midjourney", "Create photorealistic & artistic AI images on web", "https://www.midjourney.com", ["vendor:midjourney", "price:paid", "user:creator"], 98.0),
        ("ChatGPT Images", "Generate & edit images directly in chat · Free tier", "https://chatgpt.com", ["vendor:openai", "price:free", "user:beginner"], 97.0),
        ("Leonardo AI", "Game assets, concept art & product visuals · Free tier", "https://leonardo.ai", ["vendor:leonardo", "price:free", "user:creator"], 96.0),
        ("Ideogram", "Best AI image generator for clean text & logos · Free tier", "https://ideogram.ai", ["vendor:ideogram", "price:free", "user:creator"], 95.5),
        ("Flux (Black Forest)", "High-detail open-weight image generation", "https://blackforestlabs.ai", ["vendor:oss", "price:free", "user:dev"], 95.0),
        ("Adobe Firefly", "Commercially safe AI image & generative fill · Free tier", "https://www.adobe.com/products/firefly.html", ["vendor:adobe", "price:free", "user:creator"], 94.0),
        ("Canva Magic Media", "Turn text into images inside Canva designs · Free tier", "https://www.canva.com", ["vendor:canva", "price:free", "user:beginner"], 93.5),
        ("Remove.bg", "Remove image backgrounds in 5 seconds · Free tier", "https://www.remove.bg", ["vendor:removebg", "price:free", "user:beginner"], 92.5),
        ("Playground AI", "Create & remix graphics, posters & social visuals · Free tier", "https://playground.com", ["vendor:playground", "price:free", "user:creator"], 91.5),
    ],
    "video": [
        ("OpusClip", "Turn 1 long video into 10 viral Shorts with auto-captions", "https://www.opus.pro", ["vendor:opusclip", "price:free-trial", "user:creator"], 99.0),
        ("Fliki", "Turn blog posts into narrated videos in 2 minutes · Free plan", "https://fliki.ai", ["vendor:fliki", "price:free", "user:creator"], 98.0),
        ("Runway", "Gen-3/Gen-4 AI video generation & studio editing · Free tier", "https://runwayml.com", ["vendor:runway", "price:free", "user:creator"], 97.0),
        ("Kling AI", "High-motion cinematic AI video generator · Free tier", "https://klingai.com", ["vendor:kling", "price:free", "user:creator"], 96.0),
        ("Sora", "OpenAI text-to-video model for realistic scenes", "https://sora.com", ["vendor:openai", "price:paid", "user:creator"], 95.5),
        ("HeyGen", "Lifelike AI avatar videos & 1-click translation · Free tier", "https://www.heygen.com", ["vendor:heygen", "price:free", "user:business"], 95.0),
        ("Synthesia", "Enterprise AI training videos with studio avatars", "https://www.synthesia.io", ["vendor:synthesia", "price:paid", "user:business"], 94.0),
        ("InVideo", "Generate full YouTube & Shorts videos from text · Free tier", "https://invideo.io", ["vendor:invideo", "price:free", "user:creator"], 93.5),
        ("Luma Dream Machine", "Fast, realistic AI video from text & images · Free tier", "https://lumalabs.ai/dream-machine", ["vendor:luma", "price:free", "user:creator"], 92.5),
        ("Descript", "Edit video & podcasts just by editing text · Free tier", "https://www.descript.com", ["vendor:descript", "price:free", "user:creator"], 92.0),
    ],
    "voice-music": [
        ("ElevenLabs", "Clone your voice in 30s & dub videos in 29 languages · Free tier", "https://elevenlabs.io", ["vendor:elevenlabs", "price:free", "user:creator"], 99.0),
        ("Suno", "Create full songs with vocals from a text prompt · Free tier", "https://suno.com", ["vendor:suno", "price:free", "user:creator"], 98.0),
        ("Udio", "Studio-quality AI music & soundtrack generator · Free tier", "https://www.udio.com", ["vendor:udio", "price:free", "user:creator"], 96.5),
        ("Murf AI", "Studio AI voiceovers for videos & presentations · Free tier", "https://murf.ai", ["vendor:murf", "price:free", "user:business"], 95.5),
        ("Cartesia", "Ultra-low-latency streaming voice AI for apps", "https://www.cartesia.ai", ["vendor:cartesia", "price:free", "user:dev"], 94.5),
        ("Resemble AI", "Realistic AI voice cloning & speech synthesis · Free trial", "https://www.resemble.ai", ["vendor:resemble", "price:free-trial", "user:creator"], 94.0),
        ("Speechify", "Listen to PDFs, articles & books with AI voices · Free tier", "https://speechify.com", ["vendor:speechify", "price:free", "user:beginner"], 93.0),
        ("Descript", "Overdub voice & clean studio audio in one click · Free tier", "https://www.descript.com", ["vendor:descript", "price:free", "user:creator"], 92.5),
        ("Whisper (OpenAI)", "Open-source speech-to-text transcription · Free", "https://openai.com/index/whisper/", ["vendor:oss", "price:free", "user:dev"], 92.0),
        ("AIVA", "AI music composition assistant for creators · Free tier", "https://www.aiva.ai", ["vendor:aiva", "price:free", "user:creator"], 91.0),
    ],
    "coding": [
        ("Cursor", "AI-first code editor that writes & refactors whole features · Free tier", "https://www.cursor.com", ["vendor:cursor", "price:free", "user:dev"], 99.0),
        ("Claude Code", "Terminal coding agent for entire codebases", "https://claude.ai", ["vendor:claude", "price:paid", "user:dev"], 98.5),
        ("GitHub Copilot", "AI pair programmer inside VS Code & JetBrains · Free tier", "https://github.com/features/copilot", ["vendor:github", "price:free", "user:dev"], 97.5),
        ("Windsurf", "Agentic AI IDE built for fast full-stack coding · Free tier", "https://windsurf.com", ["vendor:windsurf", "price:free", "user:dev"], 96.5),
        ("v0 by Vercel", "Generate React & Tailwind UIs from prompts · Free tier", "https://v0.dev", ["vendor:vercel", "price:free", "user:dev"], 95.5),
        ("Bolt.new", "Build & deploy full-stack web apps in browser · Free tier", "https://bolt.new", ["vendor:stackblitz", "price:free", "user:creator"], 95.0),
        ("Lovable", "Turn plain English into working web apps · Free tier", "https://lovable.dev", ["vendor:lovable", "price:free", "user:beginner"], 94.5),
        ("Replit Agent", "Build, host & ship apps from a prompt · Free tier", "https://replit.com", ["vendor:replit", "price:free", "user:beginner"], 93.5),
        ("Aider", "Open-source AI pair programming in your terminal · Free", "https://aider.chat", ["vendor:oss", "price:free", "user:dev"], 92.5),
        ("Cline", "Autonomous coding agent extension for VS Code · Free", "https://cline.bot", ["vendor:oss", "price:free", "user:dev"], 92.0),
    ],
    "design": [
        ("Decktopus", "Generate pitch decks & slides in 60s · No design skills needed", "https://www.decktopus.com", ["vendor:decktopus", "price:paid", "user:business"], 99.0),
        ("Gamma", "Create presentations, docs & webpages in seconds · Free tier", "https://gamma.app", ["vendor:gamma", "price:free", "user:business"], 98.0),
        ("Canva Magic Studio", "All-in-one AI design, social posts & decks · Free tier", "https://www.canva.com", ["vendor:canva", "price:free", "user:beginner"], 97.5),
        ("Figma AI", "Generate UI layouts, prototypes & copy in Figma · Free tier", "https://www.figma.com", ["vendor:figma", "price:free", "user:dev"], 96.0),
        ("SlidesAI", "Turn text into Google Slides & PowerPoint decks · Free tier", "https://www.slidesai.io", ["vendor:slidesai", "price:free", "user:business"], 94.5),
        ("Beautiful.ai", "Smart slide templates that auto-format as you type", "https://www.beautiful.ai", ["vendor:beautifulai", "price:paid", "user:business"], 94.0),
        ("Framer AI", "Design & publish responsive websites with AI · Free tier", "https://www.framer.com", ["vendor:framer", "price:free", "user:creator"], 93.5),
        ("Looka", "Design a custom logo & brand kit in minutes", "https://looka.com", ["vendor:looka", "price:paid", "user:business"], 92.5),
        ("Pitch", "Collaborative presentation software with AI drafts · Free tier", "https://pitch.com", ["vendor:pitch", "price:free", "user:business"], 92.0),
        ("Relume", "Generate sitemaps & wireframes for websites fast · Free tier", "https://www.relume.io", ["vendor:relume", "price:free", "user:dev"], 91.0),
    ],
    "research": [
        ("Perplexity", "Live web search with cited, verifiable answers · Free tier", "https://www.perplexity.ai", ["vendor:perplexity", "price:free", "user:beginner"], 99.0),
        ("Google Gemini", "Deep Research across web & Google Workspace · Free tier", "https://gemini.google.com", ["vendor:google", "price:free", "user:beginner"], 98.0),
        ("ChatGPT Search", "Conversational web search with source links · Free tier", "https://chatgpt.com", ["vendor:openai", "price:free", "user:beginner"], 97.0),
        ("Elicit", "Analyze research papers & extract findings fast · Free tier", "https://elicit.com", ["vendor:elicit", "price:free", "user:dev"], 95.5),
        ("Consensus", "Evidence-based answers from peer-reviewed papers · Free tier", "https://consensus.app", ["vendor:consensus", "price:free", "user:beginner"], 95.0),
        ("NotebookLM", "Upload PDFs & turn them into grounded Q&A + audio · Free", "https://notebooklm.google.com", ["vendor:google", "price:free", "user:beginner"], 94.5),
        ("Scite", "Check how scientific papers are cited & supported", "https://scite.ai", ["vendor:scite", "price:free-trial", "user:dev"], 93.5),
        ("You.com", "Multi-model AI search & research assistant · Free tier", "https://you.com", ["vendor:you", "price:free", "user:beginner"], 92.5),
        ("Phind", "AI search engine built for developers & code · Free tier", "https://www.phind.com", ["vendor:phind", "price:free", "user:dev"], 92.0),
        ("Semantic Scholar", "AI-powered academic paper discovery · Free", "https://www.semanticscholar.org", ["vendor:oss", "price:free", "user:dev"], 91.0),
    ],
    "meetings": [
        ("Otter.ai", "Real-time meeting transcription & action items · Free tier", "https://otter.ai", ["vendor:otter", "price:free", "user:business"], 98.5),
        ("Fireflies.ai", "Record, transcribe & search Zoom/Meet calls · Free tier", "https://fireflies.ai", ["vendor:fireflies", "price:free", "user:business"], 98.0),
        ("Fathom", "Free AI meeting recorder & instant summaries · Free", "https://fathom.video", ["vendor:fathom", "price:free", "user:business"], 97.0),
        ("Granola", "AI notepad that enhances your own meeting notes · Free tier", "https://www.granola.ai", ["vendor:granola", "price:free", "user:business"], 96.0),
        ("tl;dv", "Record & clip key moments from Google Meet & Zoom · Free tier", "https://tldv.io", ["vendor:tldv", "price:free", "user:business"], 95.0),
        ("Krisp", "Remove background noise & transcribe calls · Free tier", "https://krisp.ai", ["vendor:krisp", "price:free", "user:business"], 94.0),
        ("Notion AI", "Turn messy meeting notes into clean action lists", "https://www.notion.com/product/ai", ["vendor:notion", "price:paid", "user:business"], 93.5),
        ("Read AI", "Automated meeting recaps & engagement metrics · Free tier", "https://www.read.ai", ["vendor:readai", "price:free", "user:business"], 92.5),
        ("Avoma", "AI meeting assistant for sales & customer teams", "https://www.avoma.com", ["vendor:avoma", "price:free-trial", "user:business"], 91.5),
        ("Supernormal", "Instant Google Meet & Zoom notes · Free tier", "https://www.supernormal.com", ["vendor:supernormal", "price:free", "user:business"], 91.0),
    ],
    "automation": [
        ("Systeme.io", "Build sales funnels & email automations free · 1-click setup", "https://systeme.io", ["vendor:systeme", "price:free", "user:business"], 99.0),
        ("Mangools", "Automate SEO keyword research & rank tracking", "https://mangools.com", ["vendor:mangools", "price:free-trial", "user:business"], 98.0),
        ("EmailOctopus", "Automate email sequences free up to 2,500 subscribers", "https://emailoctopus.com", ["vendor:emailoctopus", "price:free", "user:business"], 97.0),
        ("n8n", "Open-source workflow automation with native AI agents · Free", "https://n8n.io", ["vendor:oss", "price:free", "user:dev"], 96.5),
        ("Make", "Visual drag-and-drop automation for apps & AI · Free tier", "https://www.make.com", ["vendor:make", "price:free", "user:creator"], 96.0),
        ("Zapier", "Connect 7,000+ apps with AI-powered workflows · Free tier", "https://zapier.com", ["vendor:zapier", "price:free", "user:business"], 95.5),
        ("Activepieces", "Open-source no-code AI automation alternative · Free", "https://www.activepieces.com", ["vendor:oss", "price:free", "user:dev"], 94.0),
        ("Bardeen", "Automate browser tasks & scraping with AI · Free tier", "https://www.bardeen.ai", ["vendor:bardeen", "price:free", "user:creator"], 93.0),
        ("Relay.app", "Human-in-the-loop AI workflows for teams · Free tier", "https://www.relay.app", ["vendor:relay", "price:free", "user:business"], 92.0),
        ("Lindy", "Build personal AI assistants for email & scheduling", "https://www.lindy.ai", ["vendor:lindy", "price:free-trial", "user:business"], 91.5),
    ],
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


def build_all() -> tuple[dict[str, list[dict[str, Any]]], list[str]]:
    aff_map = load_affiliates()
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    out: dict[str, list[dict[str, Any]]] = {}
    errors: list[str] = []
    checked_urls: dict[str, tuple[bool, int]] = {}
    check_http = os.environ.get("SKIP_HTTP_CHECK") != "1"

    for sub, rows in SUBCATEGORIES.items():
        items: list[dict[str, Any]] = []
        seen_ids: set[str] = set()
        for idx, (title, desc, url, tags, score) in enumerate(rows, start=1):
            aff = aff_map.get(title.lower())
            aff_url = aff["url"] if aff else None
            item_id = slugify(title)
            if item_id in seen_ids:
                errors.append(f"[{sub}] Duplicate id: {item_id}")
            seen_ids.add(item_id)

            item = {
                "id": item_id,
                "rank": idx,
                "prev_rank": None,
                "category": "ai-tools",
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
            }
            if not title or not desc or not url.startswith("http"):
                errors.append(f"[{sub}] Invalid item: {title}")
            if aff and item["affiliate_url"] != aff["url"]:
                errors.append(f"[{sub}] Affiliate mismatch: {title}")

            if check_http:
                target = aff_url or url
                if target not in checked_urls:
                    checked_urls[target] = check_url_alive(target)
                ok, code = checked_urls[target]
                if not ok:
                    errors.append(f"[{sub}] Dead URL ({code}) for {title}: {target}")

            items.append(item)
        if len(items) != 10:
            errors.append(f"[{sub}] Expected 10 items, got {len(items)}")
        out[sub] = items

    return out, errors


def main() -> int:
    datasets, errors = build_all()
    if errors:
        print("AUDIT FAILED:")
        for e in errors:
            print("  -", e)
        return 1

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for sub, items in datasets.items():
        with open(OUT_DIR / f"{sub}.json", "w", encoding="utf-8", newline="\n") as f:
            json.dump(items, f, ensure_ascii=False, indent=2)

    manifest = {
        "updated_at": datasets["chatbots"][0]["updated_at"],
        "ai_tools_subcategories": [
            {"id": sub, "count": len(items), "file": f"data/ai-tools/{sub}.json"}
            for sub, items in datasets.items()
        ],
    }
    with open(MANIFEST_FILE, "w", encoding="utf-8", newline="\n") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)

    print(f"AUDIT PASS: {len(datasets)} subcategories × 10 items = {sum(len(v) for v in datasets.values())} items")
    return 0


if __name__ == "__main__":
    sys.exit(main())
