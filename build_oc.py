import json, os, re, urllib.request, urllib.parse

OUT_DIR = os.path.join("data", "qen10", "oc")
os.makedirs(OUT_DIR, exist_ok=True)

FEATURE_URL = "https://services2.arcgis.com/CnkB6jCzAsyli34z/arcgis/rest/services/Business_License/FeatureServer/0/query"

# Fetch active business records from City of Anaheim Official Open Data
all_rows = []
offset = 0
batch_size = 2000

print("Downloading official City of Anaheim Active Business Licenses...")
while True:
    params = urllib.parse.urlencode({
        "where": "1=1",
        "outFields": "TradeName,LicenceDesc,LicenceCategory,Address,StreeName,Unit",
        "resultOffset": offset,
        "resultRecordCount": batch_size,
        "f": "json"
    })
    req = urllib.request.Request(f"{FEATURE_URL}?{params}", headers={"User-Agent": "QEN.US-Builder/1.0"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    feats = data.get("features", [])
    if not feats:
        break
    all_rows.extend(f.get("attributes", {}) for f in feats)
    offset += len(feats)
    print(f"  Fetched {len(all_rows)} records...")
    if len(feats) < batch_size:
        break

# Map official business descriptions to QEN 10 categories
RULES = [
    ("restaurants", "Restaurants", r"RESTAURANT|DINING|EATERY|PIZZERIA|SUSHI|TACO|GRILL|BISTRO"),
    ("quick-eats", "Quick Eats & Cafes", r"FAST FOOD|CAFE|COFFEE|SANDWICH|DONUT|ICE CREAM|JUICE|DELI"),
    ("grocery", "Grocery & Supermarkets", r"GROCERY|SUPERMARKET|MARKET|FOOD STORE|PRODUCE"),
    ("bakeries", "Bakeries", r"BAKERY|PASTRY|BAKE SHOP"),
    ("pharmacies", "Pharmacies", r"PHARMACY|DRUG STORE"),
    ("gas-stations", "Gas Stations", r"GAS STATION|SERVICE STATION|FUEL|PETROLEUM"),
    ("auto-repair", "Auto Repair", r"AUTO REPAIR|AUTOMOTIVE REPAIR|BODY SHOP|COLLISION|SMOG|TRANSMISSION|BRAKE|MECHANIC"),
    ("tire-shops", "Tire Shops", r"TIRE"),
    ("car-dealers", "Car Dealers", r"AUTO DEALER|CAR DEALER|AUTO SALES|MOTOR VEHICLE DEALER"),
    ("hair-salons", "Hair Salons", r"HAIR SALON|BEAUTY SALON|HAIR STYLING|COSMETOLOGY"),
    ("barber-shops", "Barber Shops", r"BARBER"),
    ("nail-salons", "Nail Salons", r"NAIL SALON|MANICURE|PEDICURE"),
    ("dry-cleaners", "Laundry & Dry Cleaning", r"DRY CLEAN|LAUNDRY|LAUNDROMAT"),
    ("electronics", "Electronics & Cell Phones", r"ELECTRONIC|CELL PHONE|WIRELESS|MOBILE PHONE|COMPUTER REPAIR"),
]

# Anaheim ZIP lookup by street range fallback (default 92801-92808 grouping)
def extract_zip(row):
    text = f"{row.get('Address','')} {row.get('StreeName','')} {row.get('Unit','')}"
    m = re.search(r"\b(92[678]\d{2})\b", text)
    if m:
        return m.group(1)
    # Assign primary Anaheim municipal ZIP bucket when ZIP field is omitted in ArcGIS layer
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

buckets = {slug: {} for slug, _, _ in RULES}
seen = set()

for row in all_rows:
    name = (row.get("TradeName") or "").strip()
    desc = f"{row.get('LicenceDesc') or ''} {row.get('LicenceCategory') or ''}".upper()
    addr_num = str(row.get("Address") or "").strip()
    street = (row.get("StreeName") or "").strip()
    unit = (row.get("Unit") or "").strip()

    if not name or not street or not addr_num:
        continue

    full_addr = f"{addr_num} {street}" + (f" {unit}" if unit else "")
    zipcode = extract_zip(row)

    for slug, label, pattern in RULES:
        if re.search(pattern, desc) or re.search(pattern, name.upper()):
            key = (slug, zipcode, name.lower(), full_addr.lower())
            if key in seen:
                continue
            seen.add(key)
            z_list = buckets[slug].setdefault(zipcode, [])
            if len(z_list) < 12:
                z_list.append([name, "", full_addr])
            break

built_types = []
for slug, label, _ in RULES:
    zips = {z: items for z, items in sorted(buckets[slug].items()) if items}
    if not zips:
        continue
    payload = {
        "label": label,
        "source": "City of Anaheim Open Data - Active Business Licenses",
        "checked": "2026-12",
        "cityName": "Orange County, CA",
        "hasPhones": False,
        "sourceUrl": "https://data-anaheim.opendata.arcgis.com/",
        "areas": {},
        "zips": zips,
        "featured": {}
    }
    with open(os.path.join(OUT_DIR, f"{slug}.json"), "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))
    built_types.append({"slug": slug, "label": label})
    print(f"  Created {slug}.json ({sum(len(v) for v in zips.values())} businesses across {len(zips)} ZIPs)")

# Register Orange County ("oc") in data/lists.json
lists_path = os.path.join("data", "lists.json")
with open(lists_path, "r", encoding="utf-8") as f:
    lists_data = json.load(f)

cities = lists_data.get("cities", [])
oc_entry = next((c for c in cities if c.get("code") == "oc"), None)
if oc_entry:
    oc_entry["name"] = "Orange County, CA"
    oc_entry["types"] = built_types
else:
    cities.append({
        "code": "oc",
        "name": "Orange County, CA",
        "types": built_types
    })

with open(lists_path, "w", encoding="utf-8") as f:
    json.dump(lists_data, f, indent=1, ensure_ascii=False)

print(f"\nSuccess! Registered {len(built_types)} QEN 10 categories for Orange County (oc).")
