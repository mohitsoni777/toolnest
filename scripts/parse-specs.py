#!/usr/bin/env python3
"""Parse docs/08_STANDARD_TOOLS/*.md into data/spec-catalog.json.

The spec files use several layouts, so the parser works on segments
separated by ---- or ==== lines and reads Name/Category/Priority/
Description/Features keys inside each segment.
"""
import json, os, re, collections

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SPEC_DIR = os.path.join(ROOT, "docs", "08_STANDARD_TOOLS")
OUT = os.path.join(ROOT, "data", "spec-catalog.json")

STUDIOS = [
    # prefix, file, slug, name
    ("UTIL", "AI_Free_Utility_Studio.md", "utility", "Utility Studio"),
    ("BIZ", "Business_Studio.md", "business", "Business Studio"),
    ("CSS", "CSS_&_UI_Studio.md", "css", "CSS & UI Studio"),
    ("CONV", "Converter_Studio.md", "converter", "Converter Studio"),
    ("DEVPRO", "Developer_Productivity_Studio.md", "dev-productivity", "Developer Productivity Studio"),
    ("DEV", "Developer_Studio.md", "developer", "Developer Studio"),
    ("EDU", "Education_Studio.md", "education", "Education Studio"),
    ("FIN", "Finance_Studio.md", "finance", "Finance Studio"),
    ("HEALTH", "Health_&_Fitness_Studio.md", "health", "Health & Fitness Studio"),
    ("IMG", "Image_Studio.md", "image", "Image Studio"),
    ("LEGAL", "Legal_&_Documentation_Studio.md", "legal", "Legal & Documentation Studio"),
    ("PROD", "Productivity_Studio.md", "productivity", "Productivity Studio"),
    ("REAL", "Real_Estate_Studio.md", "real-estate", "Real Estate Studio"),
    ("SEC", "Security_Studio.md", "security", "Security Studio"),
    ("TXT", "Text_Studio.md", "text", "Text Studio"),
    ("AGRI", "agriculture-studio.md", "agriculture", "Agriculture Studio"),
    ("AUTO", "automotive-studio.md", "automotive", "Automotive Studio"),
    ("CALC", "calculator_studio.md", "calculator", "Calculator Studio"),
    ("CAREER", "career-resume-studio.md", "career", "Career & Resume Studio"),
    ("COLOR", "color_studio.md", "color", "Color Studio"),
    ("SUPPORT", "customer-support-studio.md", "support", "Customer Support Studio"),
    ("ECOM", "ecommerce-studio.md", "ecommerce", "E-commerce Studio"),
    ("ENG", "engineering-studio.md", "engineering", "Engineering Studio"),
    ("FOOD", "food-restaurant-studio.md", "food", "Food & Restaurant Studio"),
    ("HR", "hr-studio.md", "hr", "HR Studio"),
    ("LANG", "language-learning-studio.md", "language", "Language Learning Studio"),
    ("MFG", "manufacturing-studio.md", "manufacturing", "Manufacturing Studio"),
    ("MKT", "marketing_studio.md", "marketing", "Marketing Studio"),
    ("MATH", "mathematics-studio.md", "math", "Mathematics Studio"),
    ("PDF", "pdf_studio.md", "pdf", "PDF Studio"),
    ("SALES", "sales-studio.md", "sales", "Sales Studio"),
    ("SCI", "science-studio.md", "science", "Science Studio"),
    ("SEO", "seo.studio.md", "seo", "SEO Studio"),
    ("SOCIAL", "social-media-studio.md", "social", "Social Media Studio"),
    ("TRAVEL", "travel-tourism-studio.md", "travel", "Travel & Tourism Studio"),
]

ID_LINE = re.compile(r"^([A-Z][A-Z0-9]{1,7})-(\d{3,4})$")
H3 = re.compile(r"^#{2,4}\s+([A-Z][A-Z0-9]{1,7})-(\d{3,4})\s*[—–-]+\s*(.+?)\s*$")
SEP = re.compile(r"^\s*(-{5,}|={5,}|#\s*={5,})\s*$")
KEYS = {"Name", "ID", "Category", "Priority", "Description", "Features", "Studio",
        "Difficulty", "Launch Version", "Estimated Build Time", "Frontend", "Backend",
        "Offline", "SEO", "Competition", "Inputs", "Outputs", "Options", "Modes",
        "Formats", "Supported Formats", "Notes", "Engine", "Pipeline", "Export",
        "Input", "Output", "Shortcuts", "Keyboard Shortcuts", "Validation",
        "Use Cases", "Examples", "Libraries", "Acceptance Criteria", "Edge Cases",
        "UI", "Workspace", "Tabs", "Actions", "Settings", "Status", "Version"}
LIST_KEYS = {"Features", "Inputs", "Outputs", "Options", "Modes", "Formats",
             "Supported Formats", "Input", "Output", "Use Cases", "Examples",
             "Acceptance Criteria", "Edge Cases", "Actions", "Settings", "Validation"}


def slugify(name):
    s = name.lower().replace("&", " and ").replace("+", " plus ").replace("→", " to ").replace("->", " to ").replace("⇄", " ").replace("↔", " ")
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return re.sub(r"-{2,}", "-", s)


def clean(line):
    s = line.strip()
    s = re.sub(r"^#+\s*", "", s)
    s = s.replace("**", "").strip()
    return s


def parse_h3(lines, prefix):
    tools, cur = [], None
    for raw in lines:
        m = H3.match(raw.strip())
        if m:
            if cur: tools.append(cur)
            cur = {"id": f"{m.group(1)}-{m.group(2)}", "name": m.group(3).strip(),
                   "category": "", "priority": "", "description": "", "features": []}
            continue
        if cur is None: continue
        s = raw.strip()
        if s.startswith("# ") or s.startswith("## "):
            tools.append(cur); cur = None; continue
        mc = re.search(r"\*\*Category:\*\*\s*([^•*]+)", s)
        if mc: cur["category"] = mc.group(1).strip()
        mp = re.search(r"\*\*Priority:\*\*\s*(P\d)", s)
        if mp: cur["priority"] = mp.group(1)
        if s.startswith(("- ", "• ")):
            cur["features"].append(s[2:].strip())
        elif s and not s.startswith(("**", "---", "#")) and not cur["description"]:
            cur["description"] = s
    if cur: tools.append(cur)
    return [t for t in tools if t["id"].startswith(prefix + "-")]


def parse_segments(lines, prefix):
    segs, cur = [], []
    for raw in lines:
        if SEP.match(raw):
            segs.append(cur); cur = []
        else:
            cur.append(raw)
    segs.append(cur)

    records = []   # dicts with id + fields
    last = None
    for seg in segs:
        toks = [clean(l) for l in seg if clean(l)]
        if not toks: continue
        kv = collections.OrderedDict()
        key = None
        ids_here = []
        explicit_id = None
        for i, t in enumerate(toks):
            if t in KEYS:
                key = t
                continue
            if ID_LINE.match(t):
                if key == "ID":
                    explicit_id = t
                    key = None
                    continue
                ids_here.append(t)
                continue
            if key is None:
                continue
            if key in LIST_KEYS:
                if t.startswith(("•", "-", "*")) or True:
                    kv.setdefault(key, []).append(t.lstrip("•-* ").strip())
            elif key == "Description":
                kv["Description"] = (kv.get("Description", "") + " " + t).strip()
            else:
                kv.setdefault(key, t)
        tool_id = explicit_id or (ids_here[0] if ids_here else None)
        if ids_here and "Name" not in kv:
            # "# DEV-001" followed by "# JSON Formatter" heading style
            idx = toks.index(ids_here[0])
            if idx + 1 < len(toks):
                nxt = toks[idx + 1]
                if nxt not in KEYS and not ID_LINE.match(nxt) and len(nxt) < 70 and "→" not in nxt:
                    kv["Name"] = nxt
        if tool_id and tool_id.startswith(prefix + "-"):
            if last and last["id"] == tool_id:
                rec = last
            else:
                rec = {"id": tool_id, "kv": collections.OrderedDict()}
                records.append(rec)
                last = rec
            for k, v in kv.items():
                if k not in rec["kv"]:
                    rec["kv"][k] = v
        elif not tool_id and kv and last is not None:
            # content block that belongs to the previous ID-only block
            for k, v in kv.items():
                if k not in last["kv"]:
                    last["kv"][k] = v
    out = []
    for r in records:
        kv = r["kv"]
        feats = []
        for k in ("Features", "Inputs", "Outputs", "Options", "Modes", "Formats", "Supported Formats"):
            if isinstance(kv.get(k), list):
                feats += kv[k]
        pr = kv.get("Priority", "")
        pr = pr if re.fullmatch(r"P\d", pr or "") else ""
        out.append({"id": r["id"], "name": kv.get("Name", "") if isinstance(kv.get("Name"), str) else "",
                    "category": kv.get("Category", "") if isinstance(kv.get("Category"), str) else "",
                    "priority": pr, "description": kv.get("Description", "") if isinstance(kv.get("Description"), str) else "",
                    "features": feats[:30]})
    return out


def main():
    catalog = []
    for prefix, fn, slug, name in STUDIOS:
        lines = open(os.path.join(SPEC_DIR, fn), encoding="utf-8").read().splitlines()
        if any(H3.match(l.strip()) for l in lines):
            tools = parse_h3(lines, prefix)
        else:
            tools = parse_segments(lines, prefix)
        # merge duplicates (same id seen twice) keeping the richest record
        merged = collections.OrderedDict()
        for t in tools:
            if t["id"] not in merged:
                merged[t["id"]] = t
            else:
                m = merged[t["id"]]
                for k in ("name", "category", "priority", "description"):
                    if not m[k] and t[k]: m[k] = t[k]
                if not m["features"] and t["features"]: m["features"] = t["features"]
        tools = sorted(merged.values(), key=lambda t: int(t["id"].split("-")[1]))
        seen_slugs = set()
        for t in tools:
            t["studio"] = slug
            base = slugify(t["name"]) if t["name"] else t["id"].lower()
            t["slug"] = base if base not in seen_slugs else f'{base}-{t["id"].split("-")[1].lstrip("0") or "0"}'
            seen_slugs.add(t["slug"])
        catalog.append({"prefix": prefix, "file": fn, "slug": slug, "name": name, "tools": tools})
    json.dump(catalog, open(OUT, "w"), indent=1, ensure_ascii=False)
    total = sum(len(s["tools"]) for s in catalog)
    noname = [(s["slug"], t["id"]) for s in catalog for t in s["tools"] if not t["name"]]
    nopri = [(s["slug"], t["id"]) for s in catalog for t in s["tools"] if not t["priority"]]
    pri = collections.Counter(t["priority"] or "?" for s in catalog for t in s["tools"])
    dupslug = collections.Counter((s["slug"], t["slug"]) for s in catalog for t in s["tools"])
    for s in catalog:
        print(f'{len(s["tools"]):4d} {s["slug"]:18s} P0={sum(1 for t in s["tools"] if t["priority"]=="P0"):3d}')
    print("TOTAL", total, "| priorities", dict(pri))
    print("missing names:", len(noname), noname[:8])
    print("missing priority:", len(nopri), nopri[:8])
    print("duplicate slugs within a studio:", [k for k, v in dupslug.items() if v > 1][:10])

if __name__ == "__main__":
    main()
