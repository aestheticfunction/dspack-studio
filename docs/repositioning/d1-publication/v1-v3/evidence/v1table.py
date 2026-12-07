# The tables of V1.md section 5: python3 v1table.py before.json after.json
import json, sys
before = {(r["width"], r["context"], r["name"]): r for r in json.load(open(sys.argv[1]))}
after = {(r["width"], r["context"], r["name"]): r for r in json.load(open(sys.argv[2]))}
print("| Width | Context | Header before (px) | Bar after (px) | Rows (compaction) | Destination rows, before → after | Position, before → after | Overflow, before → after | Chip (px) | “Projects” visible, marker drawn whole |")
print("|---|---|---|---|---|---|---|---|---|---|")
for k in sorted(after, key=lambda k: (-k[0], ["projects", "project", "sample"].index(k[1]), k[2])):
    a = after[k]; b = before.get(k, {})
    ctx = {"projects": "Projects", "sample": "Sample", "project": f"Project, {k[2]} name"}[k[1]]
    dr = lambda r: "—" if not r or r.get("destRows", 0) == 0 else str(r["destRows"])
    whole = k[1] == "projects" or (a["keptVisible"] and (a.get("keptCut") or 0) <= 0)
    vis = ("yes" if a["projectsVisible"] else "no") + (", —" if k[1] == "projects" else (", yes" if whole else f", no (cut {a.get('keptCut')} px)"))
    print(f"| {k[0]} | {ctx} | {b.get('height','—')} | {a['height']} | {a['rows']}{' (' + a['compact'] + ')' if a['compact'] else ''} | {dr(b)} → {dr(a)} | {b.get('position','—')} → {a['position']} | {b.get('overflowX','—')} → {a['overflowX']} | {a['chipWidth'] if a['chipWidth'] is not None else '—'} | {vis} |")
print()
print("| Width | Sample's canvas frame top, before (px) | after (px) |")
print("|---|---|---|")
for k in sorted([k for k in after if k[1] == "sample"], key=lambda k: -k[0]):
    print(f"| {k[0]} | {before.get(k, {}).get('frameTop', '—')} | {after[k]['frameTop']} |")
