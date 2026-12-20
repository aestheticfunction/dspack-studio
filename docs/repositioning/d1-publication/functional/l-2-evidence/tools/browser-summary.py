"""Summarize a Playwright JSON report: totals, then each test's project, title, status, its first error line
(ANSI removed) and any "positions" annotation (B2's per-position outcomes).
Usage: python3 browser-summary.py <report.json>"""
import json, re, sys
from collections import Counter
d = json.load(open(sys.argv[1]))
rows = []
def walk(s):
    for sp in s.get("specs", []):
        for t in sp["tests"]:
            r = t["results"][-1]
            err = re.sub(r"\x1b\[[0-9;]*m", "", (r.get("error") or {}).get("message", "")).split("\n")[0]
            ann = [a.get("description", "") for a in t.get("annotations", []) + r.get("annotations", []) if a.get("type") == "positions"]
            rows.append((t["projectName"], sp["title"], r["status"], err, ann[:1]))
    for c in s.get("suites", []):
        walk(c)
for s in d["suites"]:
    walk(s)
print("totals:", dict(Counter(r[2] for r in rows)))
for p, title, st, err, ann in rows:
    print(f"{'PASS' if st == 'passed' else 'FAIL'} | {p} | {title}" + (f"\n       {err}" if err else ""))
    for a in ann:
        for pos in json.loads(a):
            print("       position", json.dumps(pos, ensure_ascii=False))
