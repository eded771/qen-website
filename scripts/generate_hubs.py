import json
import pathlib

ROOT = pathlib.Path(r"C:\Users\eded7\dev\qen-website")

HUBS = [
    ("build-with-ai", "Build with AI", "build-with-ai-top10.html", [
        ("prompts", "Prompts"), ("agents", "Agents"), ("mcp-servers", "MCP Servers"),
        ("skills", "Skills"), ("workflows", "Workflows"), ("coding-agents", "Coding Agents"),
        ("custom-gpts", "Custom GPTs"), ("templates", "Templates"),
        ("fine-tuning", "Fine-tuning"), ("extensions", "Extensions"),
    ]),
    ("models-marketplace", "Models & Marketplace", "models-marketplace-top10.html", [
        ("llms", "Open LLMs"), ("image-models", "Image Models"), ("video-models", "Video Models"),
        ("audio-models", "Audio Models"), ("model-hubs", "Model Hubs"), ("datasets", "Datasets"),
        ("prompt-markets", "Prompt Markets"), ("gpu-compute", "GPU / Compute"),
        ("embeddings", "Embeddings"), ("fine-tune-platforms", "Fine-tune Platforms"),
    ]),
    ("services-infra", "Services & Infra", "services-infra-top10.html", [
        ("model-apis", "Model APIs"), ("cloud-ai", "Cloud AI"), ("inference", "Inference"),
        ("vector-db", "Vector DB"), ("agent-frameworks", "Agent Frameworks"), ("rag", "RAG"),
        ("observability", "Observability & Eval"), ("guardrails", "Guardrails"),
        ("speech-vision", "Speech & Vision APIs"), ("fine-tune-apis", "Fine-tune APIs"),
    ]),
    ("ai-rankings", "AI Rankings", "ai-rankings-top10.html", [
        ("model-quality", "Model Quality"), ("coding-agents", "Coding & Agents"),
        ("benchmarks", "Benchmarks"), ("speed", "Speed"), ("price", "Price"),
        ("api-usage", "API Usage"), ("oss-trending", "OSS Trending"),
        ("trending-models", "Trending Models"), ("new-launches", "New Launches"),
        ("most-used", "Most-Used Tools"),
    ]),
    ("news-media", "News & Media", "news-media-top10.html", [
        ("news-sites", "News Sites"), ("newsletters", "Newsletters"), ("podcasts", "Podcasts"),
        ("youtube", "YouTube"), ("x-twitter", "X / Twitter"), ("analysis", "Analysis"),
        ("research-papers", "Research Papers"), ("release-trackers", "Release Trackers"),
        ("funding", "Funding"), ("forums", "Forums"),
    ]),
    ("learn-ai", "Learn AI", "learn-ai-top10.html", [
        ("beginner-start", "Beginner Start"), ("video-courses", "Video Courses"),
        ("structured-courses", "Structured Courses"), ("prompt-eng", "Prompt Eng"),
        ("build-tutorials", "Build Tutorials"), ("docs-guides", "Docs / Guides"),
        ("by-language", "By Language"), ("books", "Books"),
        ("certifications", "Certifications"), ("tutors", "Tutors"),
    ]),
    ("community", "Community", "community-top10.html", [
        ("reddit", "Reddit"), ("discord", "Discord"), ("github", "GitHub"),
        ("hugging-face", "Hugging Face"), ("kaggle", "Kaggle"), ("creators", "Creators"),
        ("slack", "Slack"), ("forums", "Forums"), ("meetups", "Meetups"),
        ("x-communities", "X Communities"),
    ]),
    ("jobs-money", "Jobs & Money", "jobs-money-top10.html", [
        ("ai-engineering", "AI Engineering"), ("ml-research", "ML / Research"),
        ("data-labeling", "Data / Labeling"), ("prompt-work", "Prompt Work"),
        ("content-creative", "Content / Creative"), ("product-pm", "Product / PM"),
        ("freelance", "Freelance"), ("side-hustles", "Side Hustles"),
        ("remote-boards", "Remote Boards"), ("monetization", "Monetization"),
    ]),
]

for cat, label, fname, subs in HUBS:
    all_items = []
    for idx, (sub_id, _sub_label) in enumerate(subs, start=1):
        p = ROOT / "data" / cat / f"{sub_id}.json"
        if p.exists():
            arr = json.loads(p.read_text(encoding="utf-8"))
            if arr:
                it = dict(arr[0])
                it["rank"] = idx
                all_items.append(it)
    (ROOT / "data" / cat / "all.json").write_text(
        json.dumps(all_items, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    btns = "\n".join(
        f'      <a class="hub-btn" href="ai-top10.html?cat={cat}&amp;sub={s}">{lbl} <span>Top 10 →</span></a>'
        for s, lbl in subs
    )
    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>All {label} Top 10 — qen.us</title>
  <link rel="stylesheet" href="./top10-list.css" />
  <style>
    .hub-grid {{ display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 10px; padding: 16px 22px 22px; }}
    .hub-btn {{ display: flex; align-items: center; justify-content: space-between; padding: 14px 16px; border: 1px solid #d4d4d8; border-radius: 8px; background: #ffffff; color: #111111; text-decoration: none; font-weight: 700; font-size: 15px; }}
    .hub-btn:hover {{ border-color: #000000; background: #f8fafc; }}
    .hub-btn span {{ font-size: 12px; font-weight: 600; color: #0b57d0; }}
    html.dark .hub-btn {{ background: #1e222b !important; color: #ffffff !important; border-color: #353b48 !important; }}
    html.dark .hub-btn span {{ color: #7cb3ff !important; }}
  </style>
</head>
<body>
  <div class="wrap">
    <h1>All {label} Top 10</h1>
    <p class="subtitle">Pick a category to view its Top 10 · Updated Dec 2026 · qen.us</p>
    <hr class="divider" />
    <div class="hub-grid">
{btns}
    </div>
    <hr class="divider" />
    <div id="list"></div>
    <div class="bottom-nav">
      <a class="back-link" href="index.html">← Back to QEN.US Home</a>
      <a href="ten.html">All lists</a>
    </div>
  </div>
<script>
  const medals = {{ 1: '🥇', 2: '🥈', 3: '🥉' }};
  fetch('./data/{cat}/all.json', {{ cache: 'no-cache' }})
    .then(r => r.json())
    .then(items => {{
      const list = Array.isArray(items) ? items.slice(0, 10) : [];
      document.getElementById('list').innerHTML = list.map((item, idx) => {{
        const rank = idx + 1;
        const tierCls = rank === 1 ? 'rank-1' : (rank <= 3 ? 'rank-2' : 'rank-compact');
        const href = item.affiliate_url || item.url || '#';
        return '<div class="row ' + tierCls + '"><div class="rank">' + rank + '</div><div class="medal">' + (medals[rank] || '') + '</div><div class="info"><div class="title">' + (item.title || item.name || '') + '</div><p class="desc">' + (item.desc || '') + '</p></div><a class="open-btn" data-id="' + (item.id || item.title || '') + '" href="' + href + '" target="_blank" rel="sponsored noopener noreferrer">Open ↗</a></div>';
      }}).join('');
      document.querySelectorAll('#list .open-btn[data-id]').forEach(btn => {{
        btn.addEventListener('click', () => {{
          const id = btn.dataset.id; if (!id) return;
          const listKey = 'ai:{cat}:all';
          const month = new Date().toISOString().slice(0, 7);
          const dedupeKey = 'qc:' + listKey + ':' + id;
          try {{ if (localStorage.getItem(dedupeKey) === month) return; localStorage.setItem(dedupeKey, month); }} catch (e) {{}}
          let h = 5381; for (const c of id) h = ((h * 33) ^ c.codePointAt(0)) >>> 0;
          const docId = (month + '__' + listKey + '__' + h.toString(36)).replace(/[/:]/g, '_');
          const root = 'projects/qent-39136/databases/(default)/documents';
          const body = {{ writes: [{{ update: {{ name: root + '/clicks/' + docId, fields: {{ list: {{ stringValue: listKey }}, month: {{ stringValue: month }}, item: {{ stringValue: id }} }} }}, updateMask: {{ fieldPaths: ['list', 'month', 'item'] }}, updateTransforms: [{{ fieldPath: 'n', increment: {{ integerValue: '1' }} }}] }}] }};
          try {{ fetch('https://firestore.googleapis.com/v1/' + root + ':commit', {{ method: 'POST', keepalive: true, headers: {{ 'Content-Type': 'application/json' }}, body: JSON.stringify(body) }}).catch(() => {{}}); }} catch (e) {{}}
        }});
      }});
    }});
</script>
<script src="chat-widget.js"></script>
</body>
</html>
"""
    (ROOT / fname).write_text(html, encoding="utf-8")

print("GENERATED 8 hub pages and 8 all.json files")
