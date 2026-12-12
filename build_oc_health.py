import json, os, urllib.request, urllib.parse, time

OUT_DIR = os.path.join("data", "qen10", "oc")
os.makedirs(OUT_DIR, exist_ok=True)

CMS_API = "https://npiregistry.cms.hhs.gov/api/"

OC_ZIPS = [
    "90630", "92840", "92841", "92843", "92844", "92845",
    "92801", "92802", "92804", "92805", "92806", "92807",
    "92701", "92703", "92704", "92705", "92706", "92707", "92708",
    "92602", "92604", "92606", "92612", "92614", "92618", "92620",
    "92626", "92627", "92646", "92647", "92648", "92649",
    "92683", "92831", "92832", "92833", "92835", "92865", "92866", "92867", "92868", "92869",
    "90620", "90621", "92630", "92653", "92677", "92691", "92692"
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

new_types = []

for slug, label, tax_desc in CATEGORIES:
    print(f"Fetching OC {label} ({slug})...")
    zips = {}
    has_any_phone = False

    for z in OC_ZIPS:
        try:
            results = query_nppes(z, tax_desc)
        except Exception:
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
        time.sleep(0.12)

    if zips:
        payload = {
            "label": label,
            "source": "U.S. HHS CMS National Plan & Provider Enumeration System (Public Registry)",
            "checked": "2026-12",
            "cityName": "Orange County, CA",
            "hasPhones": has_any_phone,
            "sourceUrl": "https://npiregistry.cms.hhs.gov/",
            "areas": {},
            "zips": zips,
            "featured": {}
        }
        with open(os.path.join(OUT_DIR, f"{slug}.json"), "w", encoding="utf-8") as f:
            json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))
        new_types.append({"slug": slug, "label": label})
        print(f"  Saved oc/{slug}.json ({sum(len(v) for v in zips.values())} entries across {len(zips)} ZIPs)")

# Merge into data/lists.json for "oc" without overwriting existing 14 categories
lists_path = os.path.join("data", "lists.json")
with open(lists_path, "r", encoding="utf-8") as f:
    lists_data = json.load(f)

oc_entry = next((c for c in lists_data.get("cities", []) if c.get("code") == "oc"), None)
if oc_entry:
    existing_map = {t["slug"]: t for t in oc_entry.get("types", [])}
    for nt in new_types:
        existing_map[nt["slug"]] = nt
    oc_entry["types"] = sorted(existing_map.values(), key=lambda x: x["label"])

with open(lists_path, "w", encoding="utf-8") as f:
    json.dump(lists_data, f, indent=1, ensure_ascii=False)

print(f"\nDone! OC now has {len(oc_entry['types'])} total QEN 10 categories.")
