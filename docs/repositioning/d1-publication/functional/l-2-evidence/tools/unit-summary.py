"""Summarize a vitest JSON report: totals, then each test's status and its first assertion line (ANSI removed).
Usage: python3 unit-summary.py <report.json>"""
import json, re, sys
from collections import Counter
d = json.load(open(sys.argv[1]))
rows = []
for f in d["testResults"]:
    for t in f["assertionResults"]:
        msg = re.sub(r"\x1b\[[0-9;]*m", "", (t.get("failureMessages") or [""])[0].split("\n")[0])
        rows.append((t["status"], t["fullName"], msg))
print("totals:", dict(Counter(r[0] for r in rows)))
for s, n, m in rows:
    print(f"{'PASS' if s == 'passed' else 'FAIL'} | {n}" + (f"\n       {m}" if m else ""))
