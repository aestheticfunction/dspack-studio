#!/usr/bin/env python3
"""tally.py <report.json...>: Playwright's own JSON reports of one run's shards, summed; then each group (M1…) by result. A shard's text output can be cut off as it ends; its report is not."""
import collections, json, re, sys

total, groups, first = collections.Counter(), collections.defaultdict(collections.Counter), []


def walk(suite):
    for s in suite.get("specs", []):
        for t in s["tests"]:
            r = {"expected": "passed", "unexpected": "failed"}.get(t["status"], t["status"])
            total[r] += 1
            groups[(re.match(r"[A-Z]+\d+", s["title"]) or [s["file"]])[0]][r] += 1
            if r == "failed":
                m = re.sub(r"\x1b\[[0-9;]*m", "", (t["results"][-1].get("error") or {}).get("message", "")).strip().splitlines()
                first.append((s["title"][:120], (m or [""])[0][:200]))
    for c in suite.get("suites", []):
        walk(c)


for p in sys.argv[1:]:
    for s in json.load(open(p))["suites"]:
        walk(s)
print("total", dict(total))
for g in sorted(groups):
    print(f"  {g}: {dict(groups[g])}")
for t, m in sorted(first):
    print(f"✘ {t}\n    {m}")
