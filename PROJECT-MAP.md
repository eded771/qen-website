# PROJECT-MAP.md — QEN-AI-10  (https://qen.us)
> 모든 AI(안티그래비티·클로드)는 작업 전 이 파일을 먼저 읽는다 = 단일 원본.
> data/affiliates.json 제휴 실링크는 절대 덮어쓰지 않는다(변조 시 배포 중단).
> 제휴 링크 삽입·관리는 대표님이 직접 한다. 안티는 구조/데이터만 만든다.

## 1. 정체성
QEN.US = 흩어진 AI 순위·도구·정보·잡을 한 장에 모으는 "AI Top 10 메타 허브".
- 모든 카드는 항상 정확히 10개 ("Top 10"이 브랜드). 넘치면 more.
- AI는 글로벌 → 도시(city) 없음. (도시는 EVERYDAY LIFE 전용.)

## 2. 두 개의 축
- 세로축 = 동사(무엇을 하려고) → 9 근본 카테고리
- 가로 오버레이 = 정렬 탭 + 필터 칩 (페이지 아님, 모든 카드 공통)

## 3. 9 근본 × 10 서브  (서브 = WHAT = 페이지)
1. AI Tools (쓴다)        : Chatbots·Writing·Image·Video·Voice & Music·Coding·
                            Design & Slides·Research & Search·Meetings & Notes·Automation
2. Build with AI (만든다) : Prompts·Agents·MCP Servers·Skills·Workflows·Coding Agents·
                            Custom GPTs·Templates·Fine-tuning·Extensions
3. Models & Marketplace (구한다): LLMs·Image Models·Video Models·Audio Models·Model Hubs·
                            Datasets·Prompt Markets·GPU/Compute·Embeddings·Fine-tune Platforms
4. Services & Infra (개발한다): Model APIs·Cloud AI·Inference·Vector DB·Agent Frameworks·
                            RAG·Observability & Eval·Guardrails·Speech/Vision APIs·Fine-tune APIs
5. AI Rankings (비교한다) : Model Quality·Coding & Agents·Benchmarks·Speed·Price·API Usage·
                            OSS Trending·Trending Models·New Launches·Most-Used Tools
6. News & Media (읽는다)  : News Sites·Newsletters·Podcasts·YouTube·X/Twitter·Analysis·
                            Research Papers·Release Trackers·Funding/Business·Forums
7. Learn AI (배운다)      : Beginner Start·Video Courses·Structured Courses·Prompt Eng·
                            Build Tutorials·Docs/Guides·By Language·Books·Certifications·Tutors
8. Community (모인다)     : Reddit·Discord·GitHub·Hugging Face·Kaggle·Creator Communities·
                            Slack·Forums·Meetups/Events·X Communities
9. Jobs & Money (번다)    : AI Engineering·ML/Research·Data/Labeling·Prompt Work·
                            Content/Creative·Product/PM·Freelance·Side Hustles·Remote Boards·Monetization
(10개 넘는 서브는 more 뒤로.)

## 4. 4역할 규칙 (무한 Top 10 길들이기)
- WHAT  (LLMs, Skills, Datasets…)      → 서브 = 페이지 ✅
- HOW   (인기·속도·가격·최신·평점)      → 한 카드 안의 "정렬 탭" (페이지 X)
- FILTER(claude만·무료만·초보용)         → 칩 필터 (페이지 X)
- ENTITY(Hugging Face·ChatGPT·Llama)    → 리스트의 "항목" (페이지 X)
→ 검색 수요 없는 슬라이스(예: "top10 .md 파일")는 만들지 않는다(버림).
→ 속성·엔티티는 절대 페이지를 만들지 않는다. (도시만 페이지를 낳았듯, 여기선 아무것도 안 낳음)

## 5. 네비게이션 3단계
index 박스(인기 서브 10 + more) → 허브 페이지(전체 서브 목록) → Top10 카드
- 서브 클릭   → ai-top10.html?cat=<root>&sub=<sub>
- more/제목   → <root>-top10.html  (예: ai-tools-top10.html, jobs-top10.html 패턴 재사용)

## 6. 카드 규칙 (위계)
- 항상 정확히 10개. #1 크게(로고+행동문구+Open↗+▲) / #2-3 중간 / #4-10 한 줄.
- 오버레이: 정렬 탭[인기·빠른·싼·최신·평점] + 필터 칩. 데이터 있는 탭만 노출.
- 첫 배포는 prev_rank 없음 → ▲▼ 배지 숨김(가짜 변동 금지).
- 760px 통일 카드, 데이/나이트, 모바일 1단.

## 7. 단일 JSON 스키마 (모든 카테고리 공통)
data/<root>/<sub>.json = rank 정렬 배열
{
  "id":"slug", "rank":1, "prev_rank":null,
  "category":"ai-tools", "subcategory":"voice",
  "title":"", "desc":"행동형 한 줄",
  "url":"", "affiliate_url":null, "is_affiliate":false,
  "tags":["vendor:","price:","user:"],
  "source":"", "score":0, "clicks":0,
  "updated_at":"ISO8601"
}
필수: id·rank·category·subcategory·title·url·score·updated_at
affiliate_url은 대표님 전용 필드 → 수집기가 절대 쓰지 않음.

## 8. 데이터 소스 (무료 우선 ✅ / 2차·수동 🔴)
Tools: Product Hunt API ✅ + 큐레이션 seed
Models/Services: Hugging Face API ✅·GitHub Search API ✅·OpenRouter ✅·Replicate ✅·Civitai ✅·Kaggle ✅
Build: GitHub Search API ✅(topic: mcp, llm-agent, prompt-engineering)
News: RSS ✅·Hacker News API ✅·Reddit JSON ✅
Learn: YouTube Data API ✅
Jobs: RemoteOK API ✅·Remotive API ✅
Rankings/디렉터리(Arena·TAAFT·Futurepedia 등): 🔴 2차·수동(핵심 의존 금지)

## 9. 외부 검수(에이전트4) — 통과해야만 배포
1) affiliates.json 대조, 제휴 변조 0건
2) 스키마·빈 제목/설명·중복·JSON 문법오류 0건
3) 전체 URL 생존(200, HEAD→GET)
4) 신선도: updated_at 유효. "24시간 이내" 규칙은 자동수집 필드에만 적용.

## 10. 실행 단계
P0 지도 고정 → P1 AI Tools 1개 완주 → P2 유입·클릭 측정 → P3 복제(8개) → P4 매일 자동운영
