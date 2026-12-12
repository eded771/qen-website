import glob, json, os, urllib.parse

TAG = "sale4all0b20-20"

def add_tag(url):
    if not isinstance(url, str) or "amazon.com" not in url.lower():
        return url
    parsed = urllib.parse.urlsplit(url)
    q = urllib.parse.parse_qs(parsed.query, keep_blank_values=True)
    q["tag"] = [TAG]
    new_query = urllib.parse.urlencode(q, doseq=True)
    return urllib.parse.urlunsplit((parsed.scheme, parsed.netloc, parsed.path, new_query, parsed.fragment))

def patch_obj(obj):
    if isinstance(obj, dict):
        return {k: patch_obj(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [patch_obj(v) for v in obj]
    if isinstance(obj, str):
        return add_tag(obj)
    return obj

updated_files = 0
for path in glob.glob("data/**/*.json", recursive=True):
    with open(path, "r", encoding="utf-8") as f:
        raw = f.read()
    if "amazon.com" not in raw.lower():
        continue
    data = json.loads(raw)
    patched = patch_obj(data)
    new_raw = json.dumps(patched, indent=1, ensure_ascii=False)
    if new_raw != raw:
        with open(path, "w", encoding="utf-8") as f:
            f.write(new_raw)
        updated_files += 1
        print("Updated:", path)

print(f"Done! Patched {updated_files} JSON files with tag={TAG}")
