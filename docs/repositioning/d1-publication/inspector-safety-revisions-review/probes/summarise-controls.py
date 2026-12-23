#!/usr/bin/env python3
"""Inspector Safety revisions review: every control's run in one table, from the per-control summaries
(outputs/candidate-spec/control-<name>.txt, written by summarise-candidate.py).

For each control: tests passed and failed; then, by family of test, how many failed and on which assertion. A failure
raised by the test's own helper before any assertion (a TypeError) is marked NOT AN ASSERTION and is not counted as the
control being caught. Usage: summarise-controls.py <outputs/candidate-spec directory>"""
import re, sys, os, glob
d = sys.argv[1]
def order(p):
    n = os.path.basename(p)[8:-4]; m = re.match(r"t(\d+)(.*)", n)
    return (0, int(m.group(1)), m.group(2)) if m else (1, 0, n)
for f in sorted(glob.glob(os.path.join(d, "control-*.txt")), key=order):
    name = os.path.basename(f)[8:-4]; fam = None; rows = []; head = ""
    for l in open(f):
        m = re.match(r"== (\S+): (\d+) tests: (.*)", l)
        if m: head = f"{m.group(2)} tests, {m.group(3)}"; continue
        m = re.match(r"\s+([A-Z]\d+[a-z]?)\s+(\d+) tests:\s+(\d+) passed,\s+(\d+) failed", l)
        if m: fam = (m.group(1), int(m.group(2)), int(m.group(4))); continue
        m = re.match(r"\s+(\d+) x line (\d+): (.*)", l)
        if m and fam: rows.append((fam[0], fam[1], int(m.group(1)), m.group(2), m.group(3).strip()))
    asserted = sum(r[2] for r in rows if not r[4].startswith("TypeError")); helper = sum(r[2] for r in rows if r[4].startswith("TypeError"))
    print(f"control {name}: {head}; failed on an assertion: {asserted}; failed in the test's helper before any assertion: {helper}" + ("" if asserted else "   ** NOT CAUGHT by these tests **"))
    for r in rows:
        print(f"    {r[0]:4} {r[2]:2} of {r[1]:2} at line {r[3]}: {r[4]}" + ("   (NOT AN ASSERTION)" if r[4].startswith("TypeError") else ""))
