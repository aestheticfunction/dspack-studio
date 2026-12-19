#!/usr/bin/env python3
"""L-2 review: summarize a vitest JSON report: totals, and for each failing test the first line of its failure
message; group the case labels (the text before the first ':' or ' (') by outcome. Usage: unit-summary.py report.json"""
import json, sys, re, collections
r = json.load(open(sys.argv[1]))
tests = [t for f in r["testResults"] for t in f["assertionResults"]]
by = collections.Counter(t["status"] for t in tests)
print(f"tests {len(tests)}: " + ", ".join(f"{k} {v}" for k, v in sorted(by.items())))
label = lambda t: re.match(r"([A-Z]\d+[a-z]?)", t["title"]).group(1) if re.match(r"([A-Z]\d+[a-z]?)", t["title"]) else t["title"][:20]
cases = collections.defaultdict(collections.Counter)
msgs = collections.defaultdict(collections.Counter)
for t in tests:
    cases[label(t)][t["status"]] += 1
    if t["status"] == "failed":
        m = (t.get("failureMessages") or [""])[0].split("\n")[0]
        msgs[label(t)][m[:230]] += 1
for k in sorted(cases):
    print(f"  {k:5} " + ", ".join(f"{s} {n}" for s, n in sorted(cases[k].items())))
print("failure messages, by case (count x first line):")
for k in sorted(msgs):
    for m, n in msgs[k].most_common():
        print(f"  {k:5} {n} x {m}")
