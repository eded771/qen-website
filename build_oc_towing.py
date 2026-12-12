import json, os, re, urllib.request, urllib.parse

OUT_DIR = os.path.join("data", "qen10", "oc")
os.makedirs(OUT_DIR, exist_ok=True)

FEATURE_URL = "https://services2.arcgis.com/CnkB6jCzAsyli34z/arcgis/rest/services/Business_License/FeatureServer/0/query"

# Query official City of Anaheim Active Business Licenses for Towing & Roadside businesses
params = urllib.parse.urlencode({
    "where": "UPPER(TradeName) LIKE '%TOW%' OR UPPER(LicenceDesc) LIKE '%TOW%' OR UPPER(LicenceCategory) LIKE '%TOW%'",
    "outFields": "TradeName,LicenceDesc,LicenceCategory,Address,StreeName,Unit",
    "resultRecordCount": 200,
    "f": "json"
})
req = urllib.request.Request(f"{FEATURE_URL}?{params}", headers={"User-Agent": "QEN.US-Builder/1.0"})
with urllib.request.urlopen(req, timeout=30) as resp:
    feats = json.loads(resp.read().decode("utf-8")).get("features", [])

def extract_zip(row):
    text = f"{row.get('Address','')} {row.get('StreeName','')} {row.get('Unit','')}"
    m = re.search(r"\b(92[678]\d{2})\b", text)
    if m:
        return m.group(1)
    street = (row.get("StreeName") or "").upper()
    if any(k in street for k in ["ANAHEIM HILLS", "SANTA ANA CANYON", "WEIR CANYON", "NOHL RANCH"]):
        return "92807"
    if any(k in street for k in ["KATELLA", "HARBOR", "DISNEYLAND", "CONVENTION"]):
        return "92802"
    if any(k in street for k in ["BEACH", "MAGNOLIA", "BROOKHURST"]):
        return "92804"
    if any(k in street for k in ["STATE COLLEGE", "BALL", "KRAEMER"]):
        return "92806"
    if any(k in street for k in ["LINCOLN", "EUCLID", "BROADWAY"]):
        return "92805"
    return "92801"

zips = {}
seen = set()
for f in feats:
    row = f.get("attributes", {})
    name = (row.get("TradeName") or "").strip()
    addr_num = str(row.get("Address") or "").strip()
    street = (row.get("StreeName") or "").strip()
    unit = (row.get("Unit") or "").strip()
    if not name or not street or not addr_num:
        continue
    full_addr = f"{addr_num} {street}" + (f" {unit}" if unit else "")
    z = extract_zip(row)
    key = (z, name.lower(), full_addr.lower())
    if key in seen:
        continue
    seen.add(key)
    bucket = zips.setdefault(z, [])
    if len(bucket) < 12:
        bucket.append([name, "", full_addr])

payload = {
    "label": "Towing",
    "source": "City of Anaheim Open Data - Active Business Licenses",
    "checked": "2026-12",
    "cityName": "Orange County, CA",
    "hasPhones": False,
    "sourceUrl": "https://data-anaheim.opendata.arcgis.com/",
    "areas": {},
    "zips": dict(sorted(zips.items())),
    "featured": {}
}

with open(os.path.join(OUT_DIR, "towing.json"), "w", encoding="utf-8") as f:
    json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))

lists_path = os.path.join("data", "lists.json")
with open(lists_path, "r", encoding="utf-8") as f:
    lists_data = json.load(f)

oc_entry = next((c for c in lists_data.get("cities", []) if c.get("code") == "oc"), None)
if oc_entry:
    types = [t for t in oc_entry.get("types", []) if t.get("slug") != "towing"]
    types.append({"slug": "towing", "label": "Towing"})
    oc_entry["types"] = sorted(types, key=lambda x: x["label"])

with open(lists_path, "w", encoding="utf-8") as f:
    json.dump(lists_data, f, indent=1, ensure_ascii=False)

total = sum(len(v) for v in zips.values())
print(f"Done! Created oc/towing.json with {total} towing businesses across {len(zips)} ZIPs.")
