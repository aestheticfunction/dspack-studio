#!/usr/bin/env python3
"""L-2 review: summarize a Playwright JSON report: totals by project, each test's outcome with the first line of its
error, and any `positions` annotation (the L-2 spec's B2), counted. Usage: page-summary.py report.json"""
import json, sys, collections, re
r = json.load(open(sys.argv[1]))
rows = []
def walk(s, path):
    for sp in s.get("specs", []):
        for t in sp["tests"]:
            res = t["results"][-1] if t["results"] else {}
            err = (res.get("error") or {}).get("message", "")
            err = re.sub(r"\x1b\[[0-9;]*m", "", err).split("\n")[0][:200]
            rows.append((t["projectName"], sp.get("file", "").split("/")[-1].replace(".spec.ts", "") + ": " + sp["title"], t["status"], res.get("status"), len(t["results"]), err, t.get("annotations", []) + [a for x in t["results"] for a in x.get("annotations", [])]))
    for c in s.get("suites", []):
        walk(c, path + [c.get("title", "")])
for s in r["suites"]:
    walk(s, [])
tot = collections.Counter((p, st) for p, _, st, _, _, _, _ in rows)
print("totals: " + "; ".join(f"{p}: {st} {n}" for (p, st), n in sorted(tot.items())))
print(f"stats: {r.get('stats')}")
for p, title, st, rs, n, err, ann in sorted(rows):
    print(f"  [{p}] {rs:8} {title[:150]}" + (f"  (results {n})" if n != 1 else ""))
    if err: print(f"        {err}")
    seen = set()
    for a in ann:
        if a.get("type") == "positions" and a["description"] not in seen:
            seen.add(a["description"])
            pos = json.loads(a["description"])
            drawn = [x["k"] for x in pos if x.get("drawn")]
            print(f"        positions {len(pos)}: drawn across the change at {len(drawn)} ({drawn}); refused with: {sorted(set((x.get('unavailable') or '')[:60] for x in pos if not x.get('drawn')))}")
