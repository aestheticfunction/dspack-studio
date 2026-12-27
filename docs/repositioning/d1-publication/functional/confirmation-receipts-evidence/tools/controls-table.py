#!/usr/bin/env python3
"""controls-table.py <dir of control outputs>: the table of section 14, from each control's own file."""
import re, sys, glob, os
rows = []
for p in sorted(glob.glob(os.path.join(sys.argv[1], "*.txt"))):
    t = re.sub(r"\x1b\[[0-9;]*[A-Za-z]", "", open(p).read())
    name = os.path.basename(p)[:-4]
    if not re.search(r"^# Taken out: (.*)$", t, re.M): continue  # a control's second run, with its own heading
    what = re.search(r"^# Taken out: (.*)$", t, re.M).group(1)
    grep = re.search(r"^# Run: the tests named by /(.*)/, against this build", t, re.M)
    n = lambda w: int(m.group(1)) if (m := re.search(rf"^\s+(\d+) {w}", t, re.M)) else 0
    failed, passed = n("failed"), n("passed")
    rows.append((name, what, grep.group(1) if grep else "", failed, passed))
print("| | Taken out | Tests that claim it | Result |")
print("|---|---|---|---|")
for name, what, grep, failed, passed in rows:
    result = f"**{failed} of {failed + passed} fail**" if failed else f"**None fails: {passed} of {passed} pass**"
    print(f"| **{name[0]}** | {what} | `{grep.replace(chr(124), chr(92) + chr(124))}` | {result} |")
