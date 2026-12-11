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
Rules (PROJECT.md): public government data only, no license claims.
Optional "local_area_codes": [..] drops out-of-area numbers (head offices). Numbers with 555 are dropped.
If the data has no phone numbers, set "phone_required": false and "address_field"; ten.html then links each name to Google Maps.
Existing "featured" entries in an output file are kept.
"""
import json, os, re, sys
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def clean_phone(p):
    d = re.sub(r"\D", "", str(p or ""))
    if len(d) == 11 and d.startswith("1"):
        d = d[1:]
    if len(d) != 10 or d[0] in "01" or d[3:6] == "555":   # 555 = placeholder numbers
        return None
    return d

def clean_name(n):
    n = re.sub(r"\s+", " ", str(n or "")).strip()
    if not n:
        return None
    if n.isupper():  # "K.M.D. HOME REPAIR LLC" -> "K.M.D. Home Repair LLC"
        keep = {"LLC", "NYC", "USA", "HVAC", "II", "III", "IV", "CPM", "NW", "NE", "SW", "SE", "DC"}
        def fix(m):
            w = m.group(0)
            if m.start() > 0 and n[m.start() - 1].isdigit():
                return w.lower()                      # 54TH -> 54th
            return w if len(w) == 1 or w in keep else w.capitalize()
        n = re.sub(r"[A-Za-z']+", fix, n)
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
        if cfg.get("zip_prefixes") and not z.startswith(tuple(cfg["zip_prefixes"])):
            continue
        need_phone = cfg.get("phone_required", True)
        phone = clean_phone(r.get(cfg.get("phone_field"))) if cfg.get("phone_field") else None
        if phone and cfg.get("local_area_codes") and phone[:3] not in cfg["local_area_codes"]:
            phone = None   # out-of-area number is usually a head office, not the store
        name = next((clean_name(r.get(f)) for f in cfg["name_fields"] if r.get(f)), None)
        addr = clean_name(r.get(cfg["address_field"])) if cfg.get("address_field") else ""
        key = (z, phone or (name or "").lower() + "|" + (addr or "").lower())
        if not name or (need_phone and not phone) or key in seen[slug]:
            continue
        seen[slug].add(key)
        if len(buckets[slug][z]) < cfg.get("keep_per_zip", 20):
            buckets[slug][z].append([name, phone or ""] + ([addr] if addr else []))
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
                "cityName": cfg["city_name"], "hasPhones": cfg.get("phone_required", True),
                "sourceUrl": cfg.get("sourceUrl", ""),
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
