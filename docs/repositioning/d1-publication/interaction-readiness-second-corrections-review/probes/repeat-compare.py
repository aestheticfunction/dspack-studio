#!/usr/bin/env python3
"""Interaction-readiness second corrections review: the repeated presses (part D of zz-review-tr3.spec.ts) side by side
at four builds, from the summaries tr3-summary.py wrote. One line a placement and gap; only the run named (default
"0.9.1 390x844") is read from a summary that covers several runs.
Usage: repeat-compare.py <name>=<summary.txt> ... [--run "0.9.1 390x844"] [--part D|DT]"""
import re, sys
args = sys.argv[1:]
run = "0.9.1 390x844"; part = "D"
if "--run" in args: i = args.index("--run"); run = args[i + 1]; del args[i:i + 2]
if "--part" in args: i = args.index("--part"); part = args[i + 1]; del args[i:i + 2]
builds = [a.split("=", 1) for a in args]
def short(s):
    s = re.sub(r"\s+\[.*$", "", s).strip()
    s = s.replace("second delivered to the same control", "same control")
    s = s.replace("second LOST: lands on nothing that acts", "lost")
    s = s.replace("FIRST CLICK NOT DELIVERED to the control", "FIRST NOT DELIVERED")
    s = re.sub(r"the first click took the control away \(as it is meant to\); second on what replaced it: .*", "first took the control away", s)
    s = re.sub(r"the first click opened the element's own inspector.*", "first opened the element's inspector", s)
    s = re.sub(r"\(the first click opened ([a-z-]+); still open: [a-z-]+\)", r"(\1 stays open)", s)
    s = re.sub(r"; still open: [a-z-]+", "", s)
    return s
table = {}; order = []
for name, path in builds:
    text = open(path).read()
    start = text.find("\n%s. " % part); end = len(text)
    for nxt in ("\nDT. ", "\nC. ", "\nCT. ", "\nR. ", "\nT. ", "\nU", "\nfirst clicks delivered"):
        j = text.find(nxt, start + 4)
        if j != -1: end = min(end, j)
    head = None
    for line in text[start:end].splitlines():
        if " | " in line and not line.startswith(" "): head = line.strip(); continue
        m = re.match(r"\s+(\d+) ms: (.*)$", line)
        if not m or head is None: continue
        tag = re.search(r"\[(\d+) of (\d+) runs: (.*)\]\s*$", line)
        if tag and int(tag.group(2)) > 1 and tag.group(3) != "all" and run not in tag.group(3): continue
        key = (head, int(m.group(1)))
        if key not in table: table[key] = {}; order.append(key)
        table[key][name] = short(m.group(2))
names = [n for n, _ in builds]
print("Repeated presses (part %s), run %s: what the second press did, by build" % (part, run))
print("=" * 100)
last = None; same = differ = 0
for key in order:
    row = table[key]
    if len(row) < len(names): continue      # a placement not pressed at every build
    if key[0] != last: print("\n" + key[0]); last = key[0]
    vals = [row[n] for n in names]
    if len(set(vals)) == 1: same += 1; print("   %4d ms: every build: %s" % (key[1], vals[0]))
    else:
        differ += 1; print("   %4d ms:" % key[1])
        for n in names: print("        %-8s %s" % (n, row[n]))
print("\nplacements and gaps pressed at every build: %d; the same outcome at every build: %d; differing: %d" % (same + differ, same, differ))
