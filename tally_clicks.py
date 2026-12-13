# Adds up last month's customer clicks (Firestore "clicks", public read) and re-ranks lists:
# more clicks = higher, no clicks = lower. Ties keep the current order.
#   - product/health Top 10s (data/top10, "picks": true)
#   - local QEN 10 lists by ZIP (data/qen10/<city>/<type>.json); paid "featured" stay on top
#   - every other Top 10 page (guides, menu-word pages, card-title pages): data/order/<list>.json,
#     clicked names first (most clicks first); the page keeps everything else in its usual order after them
# Public rankings (AI lists) are never re-ranked. Run on the 1st of each month (GitHub Action clicks.yml),
# then update_charts.py saves the new order so the real ▲/▼ arrows show.
import json, os, glob, sys, datetime, urllib.request, urllib.parse

BASE = "https://firestore.googleapis.com/v1/projects/qent-39136/databases/(default)/documents/clicks"

def last_month():
    return (datetime.date.today().replace(day=1) - datetime.timedelta(days=1)).strftime("%Y-%m")

def all_clicks():
    token = ""
    while True:
        url = BASE + "?pageSize=300" + ("&pageToken=" + urllib.parse.quote(token) if token else "")
        with urllib.request.urlopen(url, timeout=30) as r:
            data = json.load(r)
        for d in data.get("documents", []):
            f = d.get("fields", {})
            s = lambda k: f.get(k, {}).get("stringValue", "")
            n = int(f.get("n", {}).get("integerValue", 0) or 0)
            yield s("list"), s("month"), s("item"), n
        token = data.get("nextPageToken")
        if not token:
            break

month = sys.argv[1] if len(sys.argv) > 1 else last_month()
clicks = {}
for lst, m, item, n in all_clicks():
    if m == month and lst and item:
        clicks.setdefault(lst, {})
        clicks[lst][item] = clicks[lst].get(item, 0) + max(n, 0)

def rank(rows, score):
    return sorted(rows, key=lambda r: (-score.get(r[0], 0), rows.index(r)))

changed = 0
for f in sorted(glob.glob("data/top10/*.json")):
    slug = os.path.basename(f)[:-5]
    d = json.load(open(f))
    sc = clicks.get("top:" + slug)
    if not d.get("picks") or not sc:
        continue
    new = rank(d["items"], sc)
    if new != d["items"]:
        d["items"] = new; d["rankedMonth"] = month
        json.dump(d, open(f, "w"), indent=1, ensure_ascii=False); changed += 1

for f in sorted(glob.glob("data/qen10/*/*.json")):
    city, typ = f.split(os.sep)[-2], os.path.basename(f)[:-5]
    d = json.load(open(f)); touched = False
    for z, rows in d.get("zips", {}).items():
        sc = clicks.get(f"local:{city}:{typ}:{z}")
        if not sc:
            continue
        new = rank(rows, sc)
        rz = d.setdefault("rankedZips", [])
        if z not in rz:
            rz.append(z); touched = True
        if new != rows:
            d["zips"][z] = new; touched = True
    if touched:
        json.dump(d, open(f, "w"), ensure_ascii=False, separators=(",", ":")); changed += 1
os.makedirs("data/order", exist_ok=True)
for key, sc in clicks.items():
    if not key.startswith(("guide:", "cat:", "group:")):
        continue
    f = os.path.join("data/order", key.replace(":", "__").replace("/", "__") + ".json")
    old = json.load(open(f)) if os.path.exists(f) else []
    names = list(dict.fromkeys(list(sc) + old))
    new = sorted(names, key=lambda n: (-sc.get(n, 0), old.index(n) if n in old else len(old)))
    if new != old:
        json.dump(new, open(f, "w"), ensure_ascii=False); changed += 1

print(f"{month}: {sum(len(v) for v in clicks.values())} clicked items, {changed} files re-ranked")
