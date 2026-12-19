# QEN-AI-10 — PROJECT-MAP

> **Single Source of Truth** for `https://qen.us` (`C:\Users\eded7\dev\qen-website`).
> Any AI agent working on this repository must read this file first and **never overwrite `data/affiliates.json`**.

---

## A. 9 Root Categories (Fixed)

| # | Root Category | Definition |
|---|---|---|
| 1 | **AI Tools** | Ready-to-use apps that produce results |
| 2 | **AI Rankings** | Real-time leaderboards & rankings (the heart of QEN.US) |
| 3 | **AI Models & Marketplace** | Model hubs, open weights, datasets, assets |
| 4 | **AI Services & Infra** | APIs, cloud inference, vector DBs, frameworks |
| 5 | **Build with AI** | Prompts, Skills, Agents, MCP, Workflows (promoted from `Claude Top 10`) |
| 6 | **AI News & Media** | News, newsletters, podcasts, analysis |
| 7 | **Learn AI** | Video courses, structured learning, tutors, docs (expanded from `learn by video`) |
| 8 | **AI Community** | Forums, Discord, Reddit, competitions |
| 9 | **AI Jobs & Money** | Job boards, freelance, side hustles, monetization |

### Cross-Cut Tags (Not Root Categories)
- `vendor`: `claude`, `openai`, `google`, `opensource`, etc.
- `price`: `free`, `free-trial`, `under10`, `paid`
- `user`: `beginner`, `creator`, `dev`, `business`
- `city`: existing QEN.US city filter
- `Claude Top 10` is preserved as a `vendor:claude` filtered view.
- Even with 10,000+ items, each `(category × tag)` view displays only the **Top 10**.

---

## B. Single JSON Schema

- **Category files**: `data/<category>/<subcategory>.json` (sorted by `rank`)
- **Affiliate lock**: `data/affiliates.json` (10 verified live affiliate URLs; collector must never overwrite)
- **Manifest**: `data/index.json`

```json
{
  "id": "elevenlabs",
  "rank": 1,
  "prev_rank": 3,
  "category": "ai-tools",
  "subcategory": "voice-audio",
  "title": "ElevenLabs",
  "desc": "Clone your voice in 30s · Free trial",
  "url": "https://elevenlabs.io",
  "affiliate_url": "https://try.elevenlabs.io/jrr934rcgkaz",
  "is_affiliate": true,
  "tags": ["vendor:elevenlabs", "price:free-trial", "user:creator"],
  "source": "affiliates+curated",
  "score": 98.5,
  "clicks": 0,
  "updated_at": "2026-12-19T06:00Z"
}
```

Required fields: `id`, `rank`, `category`, `title`, `url`, `score`, `updated_at`.

---

## C. Free Data Sources (Official APIs First)

- **AI Tools**: Product Hunt GraphQL API + `data/affiliates.json` + curated seed
- **Rankings**: GitHub Search API, Hugging Face Trending API, LiveBench (GitHub raw), Chatbot Arena (HF dataset)
- **Models & Marketplace**: Hugging Face API, Replicate, Civitai, Kaggle, OpenRouter
- **Services & Infra**: OpenRouter API, GitHub stars
- **Build with AI**: GitHub Search API (`topic: mcp`, `llm-agent`, `prompt-engineering`)
- **News & Media**: Official RSS (TechCrunch, The Verge, VentureBeat, MIT) + Hacker News API
- **Learn AI**: YouTube Data API
- **Community**: Reddit JSON, HF, GitHub, Kaggle
- **Jobs & Money**: RemoteOK API, Remotive API, HN "Who is hiring"

---

## D. Independent QA Audit (Agent 4 Gate)

Deployment is **blocked** unless all 4 checks pass:
1. **Affiliate Integrity**: 0 mismatches against `data/affiliates.json`.
2. **Schema & Data**: 0 empty titles/descriptions, 0 duplicates, valid JSON.
3. **URL Reachability**: All URLs alive (`HTTP 200` via `HEAD` → `GET` fallback; `403`/`429` bot-blocks allowed).
4. **Freshness**: `updated_at` must be within **24 hours** (otherwise `FAIL`).

---

## E. Monetization & Conversion Rules

- **Dual-Linking**: Item name → `affiliate_url` (if present) or `url`; Category title & `more...` → Top 10 list.
- **Top 1–3 Priority**: Verified affiliate tools prioritized on tie-breaks.
- **Action-Oriented Copy**: e.g. `"Clone your voice in 30s · Free trial"` instead of generic nouns.
- **Bundles (Stacks)**: e.g. `"10-Min Shorts Stack = Systeme.io + OpusClip + ElevenLabs"`.
- **FTC Compliance**: `#ad` disclosure always visible.

---

## F. Living Rank Engine & SNS Loop

- **Click Tracking**: `Open ↗` increments `clicks` counter (`Firestore` + `localStorage`).
- **Weekly Re-ranking**: `clicks` drives `rank` updates and `▲` / `▼` badges.
- **SNS Auto-Card**: On rank change, generate 760px Top 10 card image + `#ad` caption in `/sns/` for `@global.tldr`.
