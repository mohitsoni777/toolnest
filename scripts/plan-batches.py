#!/usr/bin/env python3
"""Split unbuilt tools into builder batches. Usage: plan-batches.py [P0|P1] [batch_size] [wave_tag]"""
import json, os, re, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
want = sys.argv[1] if len(sys.argv) > 1 else "P0"
size = int(sys.argv[2]) if len(sys.argv) > 2 else 14
tag = sys.argv[3] if len(sys.argv) > 3 else ""
cat = json.load(open(os.path.join(root, "data", "spec-catalog.json")))
built = set()
for s in cat:
    d = os.path.join(root, "features", s["slug"], "tools")
    if not os.path.isdir(d): continue
    for slug in os.listdir(d):
        m = os.path.join(d, slug, "meta.ts")
        if os.path.exists(m):
            mm = re.search(r'\bid:\s*"([A-Z0-9]+-\d+)"', open(m).read())
            if mm: built.add(mm.group(1))
batches = []
for s in cat:
    if want == "P0":
        todo = [t for t in s["tools"] if t["id"] not in built and t["priority"] in ("P0", "")]
    else:
        todo = [t for t in s["tools"] if t["id"] not in built and t["priority"] not in ("P0", "")]
    n = max(1, round(len(todo) / size)) if todo else 0
    per = -(-len(todo) // n) if n else 0
    for i in range(n):
        chunk = todo[i*per:(i+1)*per]
        if chunk:
            batches.append({"id": f'{s["slug"]}-{want.lower()}{tag}-{i+1}', "studio": s["slug"], "name": s["name"], "file": s["file"],
                            "tools": [{"id": t["id"], "slug": t["slug"], "name": t["name"], "category": t["category"], "priority": t["priority"] or "P0"} for t in chunk]})
json.dump(batches, open(os.path.join(root, ".check", f"batches-{want}{tag}.json"), "w"), indent=1)
print(len(batches), "batches,", sum(len(b["tools"]) for b in batches), "tools")
for b in batches: print(f'{b["id"]:28s} {len(b["tools"])}')
