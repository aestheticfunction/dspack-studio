#!/usr/bin/env python3
"""Targeted revisions (TR1-AC4): the independent review's Q5 (one Tab from every wheel position of the inspector, 40 px
apart, and every control shown clear there) at three artifacts, A2UI 0.9.1: how many single Tabs, and where the focused
control landed when it was not clear, by the review's own verdicts. Usage: q5-compare.py <review-probe dir>"""
import json, sys
d = sys.argv[1]
order = ["360x800", "390x844", "768x1024", "844x390"]
labels = ["base", "143e516", "revised-head"]
data = {}
for lab in labels:
    try:
        for l in open(f"{d}/q5-at-{lab}-observations.jsonl"):
            o = json.loads(l)
            if o["p"] == "Q5": data[(lab, o["size"])] = o
    except FileNotFoundError:
        pass
under_bar = lambda o: sum(n for k, n in o["by"].items() if "bar:" in k)
under_tabs = lambda o: sum(n for k, n in o["by"].items() if "tabs:" in k and "bar:" not in k)
hint_only = lambda o: sum(n for k, n in o["by"].items() if "bar:" not in k and "tabs:" not in k)
print(f"{'size':9} | single Tabs: base · 143e516 · revised | landed under the bar | under the tabs only | other (a hint not shown, or outside the panel)")
for s in order:
    cell = lambda f: " · ".join(str(f(data[(lab, s)])) if (lab, s) in data else "-" for lab in labels)
    print(f"{s:9} | {cell(lambda o: o['pairs']):26} | {cell(under_bar):20} | {cell(under_tabs):19} | {cell(hint_only)}")
print("\nAt the revised head, every landing not clear:")
for s in order:
    o = data.get(("revised-head", s))
    if o: print(f"  {s}: " + "; ".join(f"{n} {k}" for k, n in sorted(o["by"].items())))
print("\nAt 143e516, every landing under the bar:")
for s in order:
    o = data.get(("143e516", s))
    if o: print(f"  {s}: " + "; ".join(f"{n} {k}" for k, n in sorted(o["by"].items()) if "bar:" in k))
