import json, os, urllib.request, urllib.parse, time

CMS_API = "https://npiregistry.cms.hhs.gov/api/"

CITIES = [
    ("atl", "Atlanta, GA", [
        "30303", "30305", "30306", "30307", "30308", "30309",
        "30310", "30311", "30312", "30313", "30314", "30315",
        "30316", "30318", "30324", "30326", "30327", "30328",
        "30331", "30342"
    ]),
    ("mia", "Miami, FL", [
        "33125", "33126", "33127", "33128", "33129", "33130",
        "33131", "33132", "33133", "33134", "33135", "33136",
        "33137", "33138", "33139", "33142", "33145", "33147",
        "33150", "33155"
    ])
]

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

lists_path = os.path.join("data", "lists.json")
with open(lists_path, "r", encoding="utf-8") as f:
    lists_data = json.load(f)

cities_list = lists_data.get("cities", [])

for code, city_name, zip_list in CITIES:
    out_dir = os.path.join("data", "qen10", code)
    os.makedirs(out_dir, exist_ok=True)
    built_types = []
    print(f"\n=== Building {city_name} ({code}) ===")

    for slug, label, tax_desc in CATEGORIES:
        zips = {}
        has_any_phone = False
        for z in zip_list:
            try:
                results = query_nppes(z, tax_desc)
            except Exception as e:
                print(f"  {code} {z} warning: {e}")
                continue

            entries = []
            seen = set()
            for r in results:
                basic = r.get("basic", {})
                name = (basic.get("organization_name") or f"{basic.get('first_name','')} {basic.get('last_name','')}").strip()
                if not name:
                    continue
                locs = [a for a in r.get("addresses", []) if a.get("address_purpose") == "LOCATION"] or r.get("addresses", [])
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
            time.sleep(0.15)

        if zips:
            payload = {
                "label": label,
                "source": "U.S. HHS CMS National Plan & Provider Enumeration System (Public Registry)",
                "checked": "2026-12",
                "cityName": city_name,
                "hasPhones": has_any_phone,
                "sourceUrl": "https://npiregistry.cms.hhs.gov/",
                "areas": {},
                "zips": zips,
                "featured": {}
            }
            with open(os.path.join(out_dir, f"{slug}.json"), "w", encoding="utf-8") as f:
                json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))
            built_types.append({"slug": slug, "label": label})
            print(f"  Saved {code}/{slug}.json ({sum(len(v) for v in zips.values())} entries across {len(zips)} ZIPs)")

    entry = next((c for c in cities_list if c.get("code") == code), None)
    if entry:
        entry["name"] = city_name
        entry["types"] = built_types
    else:
        cities_list.append({"code": code, "name": city_name, "types": built_types})

with open(lists_path, "w", encoding="utf-8") as f:
    json.dump(lists_data, f, indent=1, ensure_ascii=False)

print("\nAll 20 cities now have QEN 10 data!")
