import json, os, urllib.request, urllib.parse, time

OUT_DIR = os.path.join("data", "qen10", "ie")
os.makedirs(OUT_DIR, exist_ok=True)

# Inland Empire major ZIP codes (Riverside, San Bernardino, Ontario, Fontana, Corona, Rancho Cucamonga, Moreno Valley)
IE_ZIPS = [
    "92501", "92503", "92504", "92506", "92507", "92553",
    "92401", "92404", "92408", "92410",
    "91761", "91762", "91764", "91730",
    "92335", "92336", "92376", "92324",
    "92879", "92882"
]

# Official U.S. Federal Registry (CMS NPPES API) for verified Pharmacies, Clinics, Dental, Vision, Home Health
CMS_API = "https://npiregistry.cms.hhs.gov/api/"

CATEGORIES = [
    ("pharmacies", "Pharmacies", "Pharmacy"),
    ("dentists", "Dentists", "Dentist"),
    ("clinics", "Medical Clinics & Urgent Care", "Clinic/Center"),
    ("optometrists", "Optometrists & Eye Care", "Optometrist"),
    ("home-health", "Home Health & Senior Care", "Home Health"),
]

def query_nppes(zipcode, taxonomy_desc):
    params = urllib.parse.urlencode({
        "version": "2.1",
        "postal_code": zipcode,
        "taxonomy_description": taxonomy_desc,
        "limit": 15
    })
    req = urllib.request.Request(f"{CMS_API}?{params}", headers={"User-Agent": "QEN.US-OpenData/1.0"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8")).get("results", [])

built_types = []

for slug, label, tax_desc in CATEGORIES:
    print(f"Fetching {label} ({slug}) for Inland Empire ZIPs...")
    zips = {}
    has_any_phone = False

    for z in IE_ZIPS:
        try:
            results = query_nppes(z, tax_desc)
        except Exception as e:
            print(f"  ZIP {z} warning: {e}")
            continue

        entries = []
        seen = set()
        for r in results:
            basic = r.get("basic", {})
            name = (basic.get("organization_name") or f"{basic.get('first_name','')} {basic.get('last_name','')}").strip()
            if not name:
                continue

            # Pick primary practice location
            locs = [a for a in r.get("addresses", []) if a.get("address_purpose") == "LOCATION"]
            if not locs:
                locs = r.get("addresses", [])
            if not locs:
                continue

            loc = locs[0]
            addr1 = (loc.get("address_1") or "").strip()
            phone = (loc.get("telephone_number") or "").strip()
            if not addr1:
                continue

            key = (name.lower(), addr1.lower())
            if key in seen:
                continue
            seen.add(key)

            if phone:
                has_any_phone = True
            entries.append([name.title(), phone, addr1.title()])
            if len(entries) >= 12:
                break

        if entries:
            zips[z] = entries
        time.sleep(0.2)

    if zips:
        payload = {
            "label": label,
            "source": "U.S. HHS CMS National Plan & Provider Enumeration System (Public Registry)",
            "checked": "2026-12",
            "cityName": "Inland Empire, CA",
            "hasPhones": has_any_phone,
            "sourceUrl": "https://npiregistry.cms.hhs.gov/",
            "areas": {},
            "zips": zips,
            "featured": {}
        }
        with open(os.path.join(OUT_DIR, f"{slug}.json"), "w", encoding="utf-8") as f:
            json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))
        built_types.append({"slug": slug, "label": label})
        print(f"  Saved {slug}.json ({sum(len(v) for v in zips.values())} entries across {len(zips)} ZIPs)")

# Register Inland Empire ("ie") in data/lists.json
lists_path = os.path.join("data", "lists.json")
with open(lists_path, "r", encoding="utf-8") as f:
    lists_data = json.load(f)

cities = lists_data.get("cities", [])
ie_entry = next((c for c in cities if c.get("code") == "ie"), None)
if ie_entry:
    ie_entry["name"] = "Inland Empire, CA"
    ie_entry["types"] = built_types
else:
    cities.append({
        "code": "ie",
        "name": "Inland Empire, CA",
        "types": built_types
    })

with open(lists_path, "w", encoding="utf-8") as f:
    json.dump(lists_data, f, indent=1, ensure_ascii=False)

print(f"\nSuccess! Registered {len(built_types)} QEN 10 categories for Inland Empire (ie).")
