"""Turn public government business records into QEN 10 data files.

Usage:
  python tools/make_qen10.py CONFIG.json RECORDS.json

RECORDS.json is a JSON array of records as the city's open-data API returns them.
CONFIG.json says which fields to use, for example (NYC, DCWP licenses):

{
  "city": "nyc", "city_name": "New York City",
  "source": "NYC Open Data - Legally Operating Businesses (DCWP)",
  "checked": "2026-12",
  "name_fields": ["dba_trade_name", "business_name"],
  "phone_field": "contact_phone",
  "zip_field": "address_zip",
  "area_field": "address_borough",
  "type_field": "business_category",
  "types": {"Home Improvement Contractor": ["home-repair", "Home Repair"],
            "Locksmith": ["locksmith", "Locksmiths"]},
  "keep_per_zip": 20
}

Output:
  data/qen10/<city>/<type>.json   {label, source, checked, areas{zip}, zips{zip: [[name, phone], ...]}}
  data/lists.json                  catalog used by ten.html
Rules (PROJECT.md): public government data only, phone required, no license claims.
Existing "featured" entries in an output file are kept.
"""
import json, os, re, sys
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def clean_phone(p):
    d = re.sub(r"\D", "", str(p or ""))
    if len(d) == 11 and d.startswith("1"):
        d = d[1:]
    return d if len(d) == 10 and d[0] not in "01" else None

def clean_name(n):
    n = re.sub(r"\s+", " ", str(n or "")).strip()
    if not n:
        return None
    if n.isupper():  # "K.M.D. HOME REPAIR LLC" -> "K.M.D. Home Repair LLC"
        keep = {"LLC", "NYC", "USA", "HVAC", "II", "III", "IV", "CPM"}
        n = re.sub(r"[A-Za-z']+", lambda m: m.group(0) if len(m.group(0)) == 1 or m.group(0) in keep else m.group(0).capitalize(), n)
    return n

def main(cfg_path, rec_path):
    cfg = json.load(open(cfg_path, encoding="utf-8"))
    recs = json.load(open(rec_path, encoding="utf-8"))
    city = cfg["city"]
    out_dir = os.path.join(ROOT, "data", "qen10", city)
    os.makedirs(out_dir, exist_ok=True)

    buckets = defaultdict(lambda: defaultdict(list))   # slug -> zip -> rows
    areas = defaultdict(dict)
    seen = defaultdict(set)
    for r in recs:
        t = cfg["types"].get(r.get(cfg["type_field"], ""))
        if not t:
            continue
        slug = t[0]
        z = str(r.get(cfg["zip_field"], ""))[:5]
        if not re.fullmatch(r"\d{5}", z):
            continue
        phone = clean_phone(r.get(cfg["phone_field"]))
        name = next((clean_name(r.get(f)) for f in cfg["name_fields"] if r.get(f)), None)
        if not phone or not name or (z, phone) in seen[slug]:
            continue
        seen[slug].add((z, phone))
        if len(buckets[slug][z]) < cfg.get("keep_per_zip", 20):
            buckets[slug][z].append([name, phone])
        if cfg.get("area_field") and r.get(cfg["area_field"]):
            areas[slug].setdefault(z, r[cfg["area_field"]])

    made = []
    for raw, (slug, label) in cfg["types"].items():
        if slug not in buckets:
            continue
        path = os.path.join(out_dir, slug + ".json")
        featured = {}
        if os.path.exists(path):
            featured = json.load(open(path, encoding="utf-8")).get("featured", {})
        data = {"label": label, "source": cfg["source"], "checked": cfg["checked"],
                "areas": dict(sorted(areas[slug].items())),
                "zips": dict(sorted(buckets[slug].items())), "featured": featured}
        json.dump(data, open(path, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
        made.append((slug, label, len(data["zips"]), os.path.getsize(path)))

    # catalog
    cat_path = os.path.join(ROOT, "data", "lists.json")
    cat = json.load(open(cat_path, encoding="utf-8")) if os.path.exists(cat_path) else {"top": [], "cities": []}
    entry = next((c for c in cat["cities"] if c["code"] == city), None)
    if not entry:
        entry = {"code": city, "name": cfg["city_name"], "types": []}
        cat["cities"].append(entry)
    for slug, label, _, _ in made:
        if not any(t["slug"] == slug for t in entry["types"]):
            entry["types"].append({"slug": slug, "label": label})
    entry["types"].sort(key=lambda t: t["label"])
    json.dump(cat, open(cat_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    for slug, label, nz, size in made:
        print(f"{city}/{slug}.json  {label}: {nz} ZIPs, {size/1024:.1f} KB")

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
