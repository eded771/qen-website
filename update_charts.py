# Weekly chart snapshot: saves the order of every Top 10 / Guide 10 list so the
# Top 10 pages can show real movement (▲ ▼ — NEW RE), last week, peak and weeks on chart.
# A new entry is saved only when a list's order really changes, so arrows compare with the last update.
# GitHub Actions run it on the 1st of every month (charts.yml, and clicks.yml after the re-rank). Safe to run any time.
import json, os, glob, datetime

CITIES = ["nyc","la","chi","hou","phx","phl","sa","sd","dal","fw","sf","sea","atl","mia","bos","dc","den","lv","oc","ie"]
DIR = "data/charts"
KEEP = 52

def week_of(d):  # Monday of the week
    return (d - datetime.timedelta(days=d.weekday())).isoformat()

def names(items):
    out, seen = [], set()
    for it in items:
        n = it[0]
        if n in seen: continue
        seen.add(n); out.append(n)
        if len(out) == 10: break
    return out

lists = {}
for f in sorted(glob.glob("data/top10/*.json")):
    d = json.load(open(f))
    lists["top:" + os.path.basename(f)[:-5]] = names(d.get("items", []))
for f in sorted(glob.glob("data/guides/*.json")):
    d = json.load(open(f)); slug = os.path.basename(f)[:-5]
    city_items = d.get("cityItems") or {}
    if city_items:
        for c in CITIES:
            lists[f"guide:{slug}:{c}"] = names(city_items.get(c, []) + d.get("items", []))
    else:
        lists[f"guide:{slug}"] = names(d.get("items", []))

# Local QEN 10 lists that customers' clicks have re-ranked (ZIPs listed in "rankedZips").
for f in sorted(glob.glob("data/qen10/*/*.json")):
    d = json.load(open(f))
    city, typ = f.split(os.sep)[-2], os.path.basename(f)[:-5]
    for z in d.get("rankedZips", []):
        rows = d["zips"].get(z, [])
        feat = (d.get("featured") or {}).get(z, [])[:5]
        rest = [r for r in rows if not any(x[0] == r[0] and x[1] == r[1] for x in feat)]
        lists[f"local:{city}:{typ}:{z}"] = names(feat + rest)

os.makedirs(DIR, exist_ok=True)
today = datetime.date.today().isoformat()
for key, order in lists.items():
    f = os.path.join(DIR, key.replace(":", "__") + ".json")
    weeks = json.load(open(f)) if os.path.exists(f) else []
    if weeks and weeks[-1]["o"] == order:
        continue                        # no change: nothing to save
    weeks.append({"w": today, "o": order})
    json.dump(weeks[-KEEP:], open(f, "w"), separators=(",", ":"), ensure_ascii=False)
print(len(lists), "lists checked on", today)
