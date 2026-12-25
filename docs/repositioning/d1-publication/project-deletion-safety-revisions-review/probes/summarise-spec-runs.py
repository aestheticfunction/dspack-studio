#!/usr/bin/env python3
"""Second review: runs of the candidate's spec, tabulated. For each log (Playwright's list reporter): tests passed and
failed, and the failed ones grouped by the test's number (D1 to D19), with their titles.
Usage: summarise-spec-runs.py <log>..."""
import re, sys, os, collections
for path in sys.argv[1:]:
    ok, bad = [], []
    for line in open(path, errors="replace"):
        m = re.match(r"\s+([✓✘])\s+\d+ \[[^\]]+\] › \S+ › (.*?)(?: \((?:\d+(?:\.\d+)?(?:ms|s|m))\))?\s*$", line)
        if not m: continue
        title = m.group(2).split(" › ")[-1]
        (ok if m.group(1) == "✓" else bad).append(title)
    group = lambda t: (re.match(r"(D\d+)", t) or re.match(r"(.{0,12})", t)).group(1)
    by = collections.Counter(group(t) for t in bad)
    print(f"{os.path.basename(path)[:-4]}: {len(ok) + len(bad)} tests run, {len(ok)} passed, {len(bad)} failed" + (": " + ", ".join(f"{k} x{v}" for k, v in sorted(by.items(), key=lambda kv: int(kv[0][1:]) if kv[0][1:].isdigit() else 0)) if bad else ""))
    for t in sorted(bad): print(f"      failed: {t[:190]}")
