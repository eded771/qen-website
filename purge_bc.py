import glob, json, os

removed = []
for path in glob.glob("data/qen10/oc/*.json"):
    with open(path, "r", encoding="utf-8") as f:
        raw = f.read()
    # Remove any file generated from the misrouted BC ArcGIS server
    if "City of Anaheim Open Data" in raw or "VICTORIA ST" in raw or "2ND AVE" in raw:
        os.remove(path)
        removed.append(os.path.basename(path))

# Keep only verified California OC JSON files in data/lists.json
valid_slugs = {os.path.splitext(os.path.basename(p))[0] for p in glob.glob("data/qen10/oc/*.json")}
lists_path = os.path.join("data", "lists.json")
with open(lists_path, "r", encoding="utf-8") as f:
    lists_data = json.load(f)

oc_entry = next((c for c in lists_data.get("cities", []) if c.get("code") == "oc"), None)
if oc_entry:
    oc_entry["types"] = sorted(
        [t for t in oc_entry.get("types", []) if t.get("slug") in valid_slugs],
        key=lambda x: x["label"]
    )

with open(lists_path, "w", encoding="utf-8") as f:
    json.dump(lists_data, f, indent=1, ensure_ascii=False)

for script in ["build_oc.py", "build_oc_towing.py"]:
    if os.path.exists(script):
        os.remove(script)

print("Removed BC files:", removed)
print("Clean OC categories left:", sorted(valid_slugs))
