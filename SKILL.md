---
name: qen-website-maintenance
description: QEN.US(eded771/qen-website) 포털의 운영 규칙, 빌드 파이프라인, 시니어 우선 UI 원칙 및 블로그(qenus.blogspot.com) 연동 기준을 정의하는 스킬 문서
---

# QEN.US 웹사이트 운영 및 수정 가이드 (`SKILL.md`)

## 1. 프로젝트 핵심 원칙 및 설정 (`PROJECT.md` 기준)
- **로컬 경로:** `C:\Users\eded7\qen-website`
- **저장소:** `https://github.com/eded771/qen-website` (GitHub Pages 호스팅, 페이지당 100KB 이하 유지)
- **타깃 및 핵심 가치:** 미국·미국인 전용 영어 사이트(**`.html`·`.js`·`.json`·`.css` 공개 파일의 텍스트·데이터·예비 슬롯·주석 어디에도 한글 단 1자도 절대 금지**, `[\uac00-\ud7af]` 0건 필수). 시니어와 보호자(Seniors & caregivers) 최우선 — 큰 글씨, 탭하여 바로 전화 걸기("Tap to call") 버튼 필수.
- **연결 블로그:** `qenus.blogspot.com` ("QEN Guide: Free help, local deals, real people", 영문 전용)
- **수익화:** Google AdSense (`ca-pub-1960831233821388`), Amazon Associates (`sale4all0b20-20`)

---

## 2. 파일 구조 및 수정 원칙

### 수정 대상 원본 파일
- **`index_template.html`:** 메인 홈페이지 원본 레이아웃. 상·하단 메뉴 및 버튼 배치 시 이 파일을 수정합니다.
- **`build_site.py`:** `index_template.html`을 기반으로 119개 카테고리, 20개 도시 데이터를 결합해 `labels.js`와 `index.html`을 자동 생성하는 스크립트.
- **`links.js` / `links.html`:** 카테고리별 외부 링크 빌더(Amazon, Craigslist, eBay, Fiverr 등) 및 카테고리 링크 뷰어.
- **`directory.html` & `data/public-directory.json`:** 10개 도시, 10개 섹션 무료 도움 전화번호부.
- **`PROJECT.md`:** 모든 AI 작업자가 가장 먼저 읽어야 하는 마스터 규칙 문서.

### 자동 생성 및 주의 파일 (직접 수정 금지)
- **`index.html` / `labels.js`:** `build_site.py` 실행으로 덮어씌워지는 산출물이므로 직접 편집하지 않습니다.
- **`CNAME` / `ads.txt` / `.well-known/`:** 도메인·애드센스·토큰 인증 파일이므로 임의 수정·삭제를 금지합니다.

---

## 3. 절대 준수 작업 규칙
1. **데이터 출처 엄수:** 전화번호·주소는 반드시 정부(.gov)나 해당 기관·비영리단체 공식 사이트에서만 가져오며, 모든 항목에 `source`(URL)와 `checked`(날짜)를 기록합니다. (Google, Yelp 등 상업 디렉터리 스크래핑 금지)
2. **가벼운 링크 중심 구조:** 동영상은 유튜브 텍스트 링크(`▶ Watch video ↗`)만 사용하고 직접 임베드하지 않습니다.
3. **개인정보 보호:** 회원의 전화번호·이메일은 Firestore에만 보관하고 공개 JSON 파일에 절대 넣지 않습니다.
4. **작업 브랜치 및 승인:** `main` 브랜치에 바로 푸시하지 않고 작업 브랜치에서 미리보기를 먼저 확인한 뒤 승인 후 반영합니다.
5. **한글 0자(Zero Hangul) 강제 검증:** 모든 `.html`, `.js`, `.json`, `.css` 파일의 코드·데이터·예비 슬롯(`Coming soon`)·주석까지 한글 1자도 금지합니다. 완료 보고·푸시 전 정규식(`[\uac00-\ud7af]`) 검사 결과 0건이어야 합니다.
6. **첫 화면(`index.html`) 레이아웃 보호 & 해킹/트랩 자동 차단 QA:**
   - 첫 화면 상단·`Start here:` 아래에 `data-ad-slot="auto"` 같은 미검증 `<ins class="adsbygoogle">` 슬롯, 거대한 빈 공백, 가로 넘침(`scrollWidth > innerWidth`)을 만드는 요소를 절대 넣지 않습니다.
   - `blocked_domains.txt`에 등록된 트랩/이탈방지 위험 도메인이나 뒤로가기(`Back`)를 막는 외부 링크를 절대 넣지 않습니다.
   - 수정 후에는 반드시 `python qa_guard.py --browser` (외부 링크 추가·수정 시 `--check-links` 포함)를 실행해 한글 0건·트랩 0건·레이아웃 정상(`gapPx <= 40`, 가로 넘침 없음)을 통과한 뒤에만 보고·푸시합니다. (`pre-commit` Git 훅이 기본 정적 차단을 자동 수행합니다.)

---

## 4. 로컬 테스트 및 배포 명령어

### 로컬 미리보기 서버 실행 (`file://` 직접 열기 금지)
```powershell
py -m http.server 8000 --directory C:\Users\eded7\qen-website
```
브라우저에서 `http://localhost:8000/`으로 접속해 데스크톱·모바일 첫 화면, 링크 404 여부, 한글 0자 여부를 확인합니다.