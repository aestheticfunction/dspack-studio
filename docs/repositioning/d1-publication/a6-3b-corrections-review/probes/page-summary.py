#!/usr/bin/env python3
"""REVIEW-ONLY (second round). Summarises the page-level control runs: for each control build, the tests that failed and
the assertion each failed at (the first expected value or locator the runner printed).
Usage: page-summary.py <out-dir with page-*-run.txt>"""
import re, sys, pathlib
O = pathlib.Path(sys.argv[1])
for f in sorted(O.glob("page-*-run.txt")):
    t = f.read_text(); head = t.split("\n\n", 1)[0]
    print(f"== {f.name[5:7]}"); print(head)
    tot = re.findall(r"^\s+(\d+ (?:passed|failed))", t, re.M); print("   totals:", ", ".join(tot), "|", re.search(r"^exit \d+", t, re.M).group(0))
    for m in re.finditer(r"^\s+\d+\) \[composer-experimental\] › e2e/composer-a6-3b-corrections\.spec\.ts:(\d+):\d+ › (.*?)\n(.*?)(?=^\s+\d+\) \[|\Z)", t, re.M | re.S):
        line, title, body = m.groups()
        short = re.sub(r"^(C[0-9, to]+).*? › ", r"\1 › ", title)[:78]
        err = re.search(r"Error: (.*)", body); loc = re.search(r"Locator: (.*)", body); exp = re.search(r"Expected(?: substring| string| pattern)?: (.*)", body); at = re.search(r"^\s+>\s*(\d+) \|(.*)", body, re.M)
        print(f"   FAILED {short}")
        print(f"          {(err.group(1) if err else '?')[:110]}" + (f" | locator {loc.group(1)[:70]}" if loc else "") + (f" | expected {exp.group(1)[:90]}" if exp else ""))
        if at: print(f"          at spec line {at.group(1)}: {at.group(2).strip()[:120]}")
