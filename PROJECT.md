# QEN.US — project notes

Read this first in any new conversation about qen.us.
Big plan (stages 1–14, brainstorm, research): the private Claude Doc plan (owner only).

## What qen.us is
- A Craigslist-style, English-only, US-targeted site. Text and links, no upkeep cost.
- **Seniors and caregivers come first** (moms and grandmas). Big text, tap to call.
- In a word: a business phone book plus free help, deals, and people-connecting.

## Settings
| Item | Value |
| --- | --- |
| Repo | github.com/eded771/qen-website (one GitHub account only — multiple free accounts break GitHub ToS) |
| Local folder | C:\Users\eded7\qen-website |
| Hosting | GitHub Pages (≤1 GB site, ~100 GB/month). Move to Cloudflare Pages before any paid feature. |
| Firebase project | qent-39136 — sign-in: Google + Email/Password only (Phone off). Only user kept: eded771@gmail.com |
| AdSense | ca-pub-1960831233821388 |
| Amazon tag | sale4all0b20-20 |
| Blog | qenus.blogspot.com — "QEN Guide: Free help, local deals, real people" (English only; no posts yet) |
| Contact email | eded771@gmail.com |
| Blog | qenus.blogspot.com — "QEN Guide: Free help, local deals, real people" (English only; no posts yet) |

## Files
| File | What it does |
| --- | --- |
| build_site.py | Generates labels.js and index.html from index_template.html (119 categories, 20 cities). Run: `python build_site.py` |
| links.js | Link builders per category (Amazon, Craigslist, eBay, Fiverr…) |
| links.html | Shows one category's links (`?cat=` or `?group=`) |
| directory.html | **Free help phone book** — 10 cities, 10 sections, reads data/public-directory.json |
| data/public-directory.json | Phone book data (national + per-city entries) |
| tutors.html | Tutor list (everyone) — booking / become a tutor (members only) |
| login.html | Log in / sign up; supports `?next=page.html` |
| web.html | "Get a website" page |
| auth.js, db.js, firestore.rules | Firebase login and database |
| board.css, post.html, list.html, view.html | Board pages |

## Rules we decided
1. Seniors first; every phone number is a big "Tap to call" button.
2. Phone book numbers come **only from official sites**, each with `source` and `checked` date. No scraping Google or Yelp.
3. Customers mostly read files (JSON). Firestore holds business sign-ups waiting for approval, and anonymous click counters for Top 10 lists (collection `clicks`, rules in firestore-clicks.rules — no personal data).
4. Members-only: Zoom learning, AI/language tutor booking, direct phone/text/email contact.
5. **NYC first.** Finish and sign off New York before the other 9 cities.
6. Show a preview first; upload only after the owner says yes.
7. Customers are wiser than us — show the real options, no hard selling.
8. **Look: only arrows and medals.** The only decorations are the ▲/▼ movement arrows and 🥇🥈🥉 for ranks 1–3. No other emoji, pictures, photos, icons or color decorations. White pages, black text, same text size for all 10 rows. Buttons that do something (Open, Tap to call, Print) stay.
9. **Top 10 pages:** big rank number, one arrow — ▲ green up, ▼ red down, ◀ yellow same rank, ▲ blue = Top 3 when ranks 1–3 did not move, with a legend line under the list (only when the rank really moved vs. the list's previous update, saved in data/charts/ by update_charts.py), and 🥇🥈🥉 next to ranks 1–3. Never fake movement.
10. **Customers make the ranking — on every Top 10.** Taps on any link/button in any Top 10 are counted (sent from ten.html to Firestore `clicks`, max once per item per browser per month). On the 1st tally_clicks.py re-ranks: product/health picks (data/top10), local ZIP lists (data/qen10, paid featured stay on top) and all other pages via data/order/. Public rankings copied from a named source (AI lists in data/top10 without "picks") keep their order; their arrows still react.
11. **Monthly order, once-a-month arrows.** The order of a clicked list changes only on the 1st. Arrows react once per item per month: the first customer click of the month turns that row ▲ green for everyone; more clicks (by anyone) change nothing. Not picked yet: ▲ blue (Top 3) or ◀ yellow. No red arrows on clicked lists. Lists without clicks (AI, public rankings) keep arrows from data/charts/.
12. **Everything is monthly.** Order changes on the 1st, chart snapshots are saved on the 1st (charts.yml), clicks are counted per month, each customer counts once per item per month. On a customer's first tap of the month their row's arrow turns green ▲ (with a small pop) as the only reaction — no text; more taps do nothing.

## Rules for any AI working on QEN
Any AI (Claude, ChatGPT, Antigravity, others) must read this file first and follow these rules.
1. **Never invent phone numbers, addresses, or facts.** Use official sites only (.gov, the agency's or nonprofit's own site). Every entry needs `source` (URL) and `checked` (date). If you can't confirm it, leave it out and say so.
2. **One file, one AI.** Don't edit a file another AI is working on. Work on your own git branch; never push straight to `main`.
3. **Owner approves first.** Show a preview; nothing goes live until the owner says yes.
4. **ZERO Korean anywhere in website files (English only — US audience).** Never put a single Korean/Hangul character (`[\uac00-\ud7af]`) anywhere in `.html`, `.js`, `.json`, `.css`, comments, placeholder slots (`Coming soon`), blog posts, or social posts. Run a regex check and verify 0 Hangul matches before reporting done or pushing.
5. **Keep it light.** Links first. No embedded videos (text link to YouTube only). Each page under 100 KB. Firebase only on pages that need login. 1–2 ad slots per page.
6. **Photos: one on our site, the rest outside.** Every listing (cars, homes, items, businesses, coupons, tutors) shows exactly 1 cover photo stored by us. More photos = one text link to the seller's own page ("📷 More photos ↗"), any number. Video = one YouTube link ("▶ Watch video ↗"), YouTube only.
7. **Cover photo safety:** auto-check (SafeSearch / Cloudflare scan) → owner approves → report button (report = auto-hide; 3 reports = account suspended). Strip GPS from photos. Seller's own photos only. If a seller changes a link, it needs approval again. Only allow-listed link sites (Facebook, Instagram, Threads, TikTok, Craigslist, OfferUp, Google Photos, YouTube…). Social posts are text links only — never pull a social photo in as the cover or embed a post. Show "You are leaving QEN.US" on outside links.
8. **Private data stays private.** Phone numbers and emails of members live only in Firestore and are shown to members only. Never put them in public JSON files — this repo is public.
9. Ask the owner before anything that costs money, deletes data, or creates accounts.
10. **Every list has 10 items (half page, top 5 in bold with a star).** Top part (AI) = "Top 10" copied as-is from a named public ranking (official App Store / Google Play charts, or a well-known published AI app ranking) - we never make our own ranking; always show source and date (e.g. "Ranking from Google Play Top Charts, Dec 2026"); ranks 1-5 bold; no paid spots inside the ranking; one "Sponsored" slot below #10. Bottom part (life/local) = "QEN 10" (never call it "Top"); ordered by ZIP with monthly rotation; the 5 bold slots are featured/founding spots, labeled "Featured" when paid; empty bold slot shows "Your business here - Get featured". Never pad a list with junk to reach 10.
11. **Business data = public government business registries only.** Use every category in them (not just licensed trades), shown as ZIP-based QEN 10 lists. With a phone number: tap to call. If the city's data has no phone numbers: the business name opens Google Maps (a link only - never copy Google data). Use only storefront categories when the data has addresses but no phones (no home-based businesses). Examples: NYC DCWP Legally Operating Businesses (~50 categories), NYC restaurant inspection data (all restaurants), city business registration open data (LA, Chicago, Philadelphia, San Francisco...). Never scrape or copy Google, Yelp, Yellow Pages or other commercial directories. OpenStreetMap only as a supplement with attribution under ODbL. (Houston and Phoenix use OSM. The main Overpass server has banned our connection - do not work around the ban; use city registries instead.) Phone numbers: drop 555 numbers and, where "local_area_codes" is set, out-of-area head-office numbers. Sources now in use: NYC DCWP, LA, Chicago, Philadelphia, San Francisco (DataSF registered businesses), Seattle (business license tax certificates, with phones), San Diego (business tax certificates), DC (Basic Business Licenses), Las Vegas (city business licenses, with phones), Boston (food establishment licenses, with phones). Still missing: Dallas, Atlanta, Miami, Denver, Orange County, Inland Empire. Every dataset gets a source and checked date; refresh monthly. We do not check or vouch for licenses or quality: never write "Licensed" or "Verified"; footer says "Listed from <city> public data (checked YYYY-MM). We don't check licenses or quality. Always get 3 quotes. Never pay in full upfront."
12. **Protect the homepage (`index.html`) layout and run pre-push QA.** Never insert unverified `<ins class="adsbygoogle">` blocks (especially invalid `data-ad-slot="auto"`), oversized blank spacers, or elements causing overlapping text or horizontal overflow (`scrollWidth > innerWidth`). Before reporting completion or pushing, always run `python qa_guard.py --browser` (and `python qa_guard.py --browser --check-links` whenever adding or editing external links) so blocked domains (`blocked_domains.txt`), back-button/exit-intent traps, Korean text, broken AdSense tags, and mobile/desktop layout errors are caught automatically.

## Where data lives
| Data | Place |
| --- | --- |
| Member accounts | Firebase Auth |
| Listing text, contacts, status | Firestore (contacts members-only) |
| Cover photos (1 per listing) | Cloudflare R2 `type/listingId/cover.webp` + `thumb.webp` (later, with the business form) |
| Public lists customers read | JSON files in this repo (approved only, no contacts) |
| Site images (logo, icons) | `assets/` in this repo |
| Videos | YouTube (link only) |
| Backup | Firestore text, weekly, to a private R2 folder |

Flow: submit → Firestore (pending) + R2 (cover) → owner approves → export city JSON → customers read JSON only.

## Phone book data
- Sections (in page order): help, aging, food, medicare, medicaid, legal, abuse, veterans, jobs, emergency.
- Entry: `{cat, name, phone, what, hours, url, source, checked}`
- Now: 7 national lines + NYC (17 entries), Houston (5), LA (5), Chicago (4), Philadelphia (3), San Diego (3), Fort Worth (3), Dallas (2), San Antonio (2). Phoenix shows national lines + "call 211".
- City order after NYC: Houston, San Antonio, Dallas, Fort Worth → Los Angeles, San Diego → Chicago, Phoenix, Philadelphia.

## Test on your PC
```
py -m http.server 8000 --directory C:\Users\eded7\qen-website
```
Then open http://localhost:8000/ (opening files directly with file:// will not work).

## Upload (publishes the live site)
```
cd C:\Users\eded7\qen-website
git add -A
git commit -m "what changed"
git push
```

## To do
- [x] NYC: add Citymeals on Wheels (food), HEAP, SNAP, VITA, ombudsman, caregiver support, Senior Medicare Patrol → preview → sign-off
- [x] Home page: big "Free help phone book for seniors & families" button at the top
- [ ] Finish remaining QEN 10 cities (Atlanta, Miami, Orange County, Inland Empire) and Phoenix phone book
- [ ] Business sign-up form → approval → JSON export
- [ ] Owner: AdSense check, affiliate sign-ups, first product and prices
- [ ] Later (not now): about once a month, re-rank the product Top 10s (gadgets & value, healthy foods, supplements) from public popularity rankings, so real ▲/▼ arrows appear. Never move ranks just to make arrows.
