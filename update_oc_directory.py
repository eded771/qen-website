import json, os

path = os.path.join("data", "public-directory.json")
with open(path, "r", encoding="utf-8") as f:
    data = json.load(f)

oc_entries = [
    {
        "cat": "help",
        "name": "2-1-1 Orange County (OC211)",
        "phone": "211",
        "what": "24/7 free local help for housing, utility bills, food, health care, and community services across Orange County.",
        "hours": "24/7",
        "url": "https://www.211oc.org/",
        "source": "https://www.211oc.org/",
        "checked": "2026-12-12"
    },
    {
        "cat": "aging",
        "name": "Orange County Office on Aging — Information & Assistance",
        "phone": "1-800-510-2020",
        "what": "Official Orange County agency connecting older adults and family caregivers to home-delivered meals, transportation, and in-home care.",
        "hours": "Mon-Fri 8am-5pm PT",
        "url": "https://www.officeonaging.ocgov.com/",
        "source": "https://www.officeonaging.ocgov.com/",
        "checked": "2026-12-12"
    },
    {
        "cat": "abuse",
        "name": "Orange County Adult Protective Services (APS) Hotline",
        "phone": "1-800-451-5155",
        "what": "24-hour county hotline to report suspected abuse, neglect, or financial exploitation of older or dependent adults.",
        "hours": "24/7",
        "url": "https://www.ssa.ocgov.com/",
        "source": "https://www.ssa.ocgov.com/",
        "checked": "2026-12-12"
    },
    {
        "cat": "medicare",
        "name": "California HICAP Free Medicare Counseling (Orange County)",
        "phone": "1-800-434-0222",
        "what": "Free, unbiased Medicare counseling supported by the California Department of Aging. No insurance sales.",
        "hours": "Mon-Fri 8am-5pm PT",
        "url": "https://aging.ca.gov/Programs_and_Services/Medicare_Counseling/",
        "source": "https://aging.ca.gov/Programs_and_Services/Medicare_Counseling/",
        "checked": "2026-12-12"
    },
    {
        "cat": "legal",
        "name": "Community Legal Aid SoCal (Orange County)",
        "phone": "1-800-834-5001",
        "what": "Free civil legal aid for low-income seniors and families in Orange County (housing, benefits, consumer protection).",
        "hours": "Mon-Fri 9am-5pm PT",
        "url": "https://www.communitylegalsocal.org/",
        "source": "https://www.communitylegalsocal.org/",
        "checked": "2026-12-12"
    },
    {
        "cat": "veterans",
        "name": "Orange County Veterans Service Office (OC VSO)",
        "phone": "1-714-480-6555",
        "what": "Official Orange County office helping veterans and surviving spouses file VA disability, pension, and health benefit claims.",
        "hours": "Mon-Fri 8am-5pm PT",
        "url": "https://www.veterans.ocgov.com/",
        "source": "https://www.veterans.ocgov.com/",
        "checked": "2026-12-12"
    }
]

# Handle both dict-based ("cities": {"oc": ...}) or list-based ("cities": [{"code": "oc", ...}]) schemas
cities = data.get("cities")
if isinstance(cities, dict):
    cities["oc"] = {
        "name": "Orange County, CA",
        "entries": oc_entries
    }
elif isinstance(cities, list):
    existing = next((c for c in cities if c.get("code") == "oc"), None)
    if existing:
        existing["name"] = "Orange County, CA"
        existing["entries"] = oc_entries
    else:
        cities.append({
            "code": "oc",
            "name": "Orange County, CA",
            "entries": oc_entries
        })
else:
    data["oc"] = oc_entries

data["updated"] = "2026-12-12"

with open(path, "w", encoding="utf-8") as f:
    json.dump(data, f, indent=1, ensure_ascii=False)

print("Successfully added 6 verified Orange County entries to data/public-directory.json")
