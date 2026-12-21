#!/usr/bin/env python3
"""Targeted revisions (TR1-AC4): the independent review's Q1 at three artifacts, side by side. Counts are focus stops on
the review's walk (70 by Tab from the new field's name, then 90 by Shift+Tab), classed by the review's own verdicts:
w wholly, p partly. Usage: q1-compare.py <review-probe dir>"""
import json, sys
from collections import Counter
d = sys.argv[1]
order = ["320x568", "360x800", "390x844", "768x1024", "800x360", "844x390", "1024x768", "1440x900"]
labels = ["base", "143e516", "revised-head"]
def kinds(by):
    c = Counter()
    for v, n in by.items():
        if v == "clear": continue
        for part in v.split("+"):
            k, _, how = part.partition(":")
            if k in ("bar", "tabs"): c[f"{k} {how[0]}"] += n
    return c
data = {}
for lab in labels:
    for l in open(f"{d}/q1-at-{lab}-observations.jsonl"):
        o = json.loads(l)
        if o["p"] == "Q1": data[(lab, o["v"], o["size"])] = o
pair = lambda c, k: f"{c[k + ' w']},{c[k + ' p']}"
higher = []
for v in ["0.9.1", "1.0"]:
    print(f"A2UI {v}: base (91315e9, main's code) | 143e516 | revised head")
    print(f"  {'size':9} | by Shift+Tab, under the tabs (w,p) | by Tab, under the tabs (w,p) | under the bar, both ways (w,p)")
    for s in order:
        back = [kinds(data[(lab, v, s)]["backward"]["by"]) for lab in labels]
        fwd = [kinds(data[(lab, v, s)]["forward"]["by"]) for lab in labels]
        bar = [kinds(data[(lab, v, s)]["forward"]["by"]) + kinds(data[(lab, v, s)]["backward"]["by"]) for lab in labels]
        print(f"  {s:9} | {' | '.join(pair(c, 'tabs') for c in back):34} | {' | '.join(pair(c, 'tabs') for c in fwd):28} | {' | '.join(pair(c, 'bar') for c in bar)}")
        for k in ("tabs w", "tabs p"):
            if back[2][k] > back[1][k] or fwd[2][k] > fwd[1][k]: higher.append((v, s, k))
    print()
print("stops under the tabs higher at the revised head than at 143e516:", higher or "none")
