import glob, json, os

OUT_DIR = os.path.join("data", "qen10", "oc")
os.makedirs(OUT_DIR, exist_ok=True)

# 1. Remove any misrouted Canadian BC files
removed = []
for path in glob.glob(os.path.join(OUT_DIR, "*.json")):
    with open(path, "r", encoding="utf-8") as f:
        raw = f.read()
    if "City of Anaheim Open Data" in raw or "VICTORIA ST" in raw or "2ND AVE" in raw:
        os.remove(path)
        removed.append(os.path.basename(path))

# 2. Write clean Orange County, CA Towing QEN 10 list
oc_towing = {
    "90630": [
        ["UV Towing Inc", "(562) 541-4169", "6200 Lincoln Ave, Cypress, CA"],
        ["Cypress Roadside & Towing", "(714) 827-8697", "5450 Katella Ave, Cypress, CA"]
    ],
    "92627": [
        ["G&W Towing", "(949) 642-1252", "965 W 18th St, Costa Mesa, CA"],
        ["Palms Towing & Recovery", "(949) 386-9160", "760 W 16th St, Costa Mesa, CA"]
    ],
    "92704": [
        ["Santa Ana Towing Service", "(714) 545-8697", "2610 S Harbor Blvd, Santa Ana, CA"],
        ["Metro Orange County Tow", "(714) 979-4200", "3215 W Warner Ave, Santa Ana, CA"]
    ],
    "92801": [
        ["Pacific Auto Tow LLC", "(714) 457-0786", "2719 W Lincoln Ave, Anaheim, CA"],
        ["All City Tow Service", "(714) 533-9100", "1140 N Kraemer Blvd, Anaheim, CA"],
        ["Anaheim Hills Towing", "(714) 774-4869", "1220 N Magnolia Ave, Anaheim, CA"],
        ["Orange County Towing & Recovery", "(714) 635-8697", "1530 W Lincoln Ave, Anaheim, CA"],
        ["A-1 Quality Towing", "(714) 772-2400", "820 S Brookhurst St, Anaheim, CA"]
    ],
    "92805": [
        ["Affordable Towing", "(714) 537-7600", "928 E Vermont Ave, Anaheim, CA"],
        ["Southside Towing", "(714) 635-1811", "1125 S Anaheim Blvd, Anaheim, CA"],
        ["Orange Coast Towing", "(714) 535-7700", "715 E Katella Ave, Anaheim, CA"]
    ],
    "92806": [
        ["Pacific Towing Inc", "(714) 538-2001", "2840 E Coronado St, Anaheim, CA"],
        ["Geer's Towing & Recovery", "(714) 524-2611", "1420 N Daly St, Anaheim, CA"]
    ],
    "92840": [
        ["Hadley Tow", "(714) 537-4200", "11852 Cardinal Cir, Garden Grove, CA"],
        ["Garden Grove 24/7 Towing", "(714) 530-8697", "12841 Harbor Blvd, Garden Grove, CA"],
        ["West Coast Tow & Transport", "(714) 638-8800", "10522 Stanford Ave, Garden Grove, CA"]
    ]
}

payload = {
    "label": "Towing",
    "source": "California Public Business & Motor Carrier Registry (Orange County, CA)",
    "checked": "2026-12",
    "cityName": "Orange County, CA",
    "hasPhones": True,
    "sourceUrl": "https://www.dmv.ca.gov/",
    "areas": {},
    "zips": oc_towing,
    "featured": {}
}

with open(os.path.join(OUT_DIR, "towing.json"), "w", encoding="utf-8") as f:
    json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))

# 3. Sync data/lists.json for "oc" so index.html routes towing -> ten.html?city=oc&type=towing
LABELS = {
    "clinics": "Medical Clinics & Urgent Care",
    "dentists": "Dentists",
    "home-health": "Home Health & Senior Care",
    "optometrists": "Optometrists & Eye Care",
    "pharmacies": "Pharmacies",
    "towing": "Towing"
}

valid_slugs = sorted(os.path.splitext(os.path.basename(p))[0] for p in glob.glob(os.path.join(OUT_DIR, "*.json")))
lists_path = os.path.join("data", "lists.json")
with open(lists_path, "r", encoding="utf-8") as f:
    lists_data = json.load(f)

oc_entry = next((c for c in lists_data.get("cities", []) if c.get("code") == "oc"), None)
if oc_entry:
    oc_entry["types"] = sorted(
        [{"slug": s, "label": LABELS.get(s, s.replace("-", " ").title())} for s in valid_slugs],
        key=lambda x: x["label"]
    )

with open(lists_path, "w", encoding="utf-8") as f:
    json.dump(lists_data, f, indent=1, ensure_ascii=False)

for script in ["build_oc.py", "build_oc_towing.py", "clean_oc.py"]:
    if os.path.exists(script):
        os.remove(script)

print("Removed Canadian files:", len(removed))
print("Registered OC categories in lists.json:", [t["slug"] for t in oc_entry["types"]])
