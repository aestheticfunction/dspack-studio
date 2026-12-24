#!/usr/bin/env python3
"""Second review: probe 9 with the browser's scroll anchoring off, so that whatever moves the page on a cancel is the
product. For every leave after the person scrolled: did the product move the page; was that needed (would Remove, which
gets the focus, otherwise have stood outside what is seen, the application bar counted); and was it the least movement
that brings it into view. Usage: summarise-put-back-own.py <observations.jsonl>"""
import json, sys, collections
R = [json.loads(l) for l in open(sys.argv[1])]; D = [o for o in R if "closed" in o]
assert all(o.get("anchoring") is False for o in D), "this summary is for runs with scroll anchoring off"
print(f"{len(D)} leaves with scroll anchoring off; sizes {sorted(set(o['size'] for o in D), key=lambda s: tuple(map(int, s.split('x'))))}")
for way in collections.OrderedDict((o["way"], 1) for o in D):
    W = [o for o in D if o["way"] == way]; last = way.split("+")[-1]; scrolledFirst = "+" in way and not way.startswith(("there-and-back", "one-px"))
    moved = [o for o in W if abs(o["cancelMoved"]) > 1]
    line = f"   {way:22}: {len(W):4}; the leave moved the page in {len(moved)}"
    if not scrolledFirst and last in ("keep", "escape", "enter", "bare"):
        line += f"; Remove within 1 px of where it was pressed in {sum(1 for o in W if o['off'] is not None and abs(o['off']) <= 1)}"
    elif last in ("keep", "escape"):
        # Where Remove would have stood had the page been left alone: its place now, less what the cancel moved.
        needed = least = unneeded = 0; ex = []
        for o in moved:
            top = o["removeTop"] + o["cancelMoved"]; bottom = o["removeBottom"] + o["cancelMoved"]
            out = top < o["bar"] - 0.5 or bottom > o["windowHeight"] + 0.5
            if out: needed += 1
            else: unneeded += 1; ex.append((o["size"], o["mode"], o["card"], o["place"], o["cancelMoved"], round(top, 1), round(bottom, 1), o["bar"]))
            if out and (abs(o["removeTop"] - o["bar"]) <= 1.5 or abs(o["removeBottom"] + 12 - o["windowHeight"]) <= 1.5): least += 1
        hidden = sum(1 for o in W if abs(o["cancelMoved"]) <= 1 and not o["inView"])
        line += f": Remove would otherwise have been out of view in {needed} of them, and in {least} of those it was moved no further than to the bar's foot or to 12 px above the window's bottom edge; moved though it was in view in {unneeded}; left alone and out of view in {hidden}; Remove in view after in {sum(1 for o in W if o['inView'])}; focus on Remove in {sum(1 for o in W if (o['focus'] or '').startswith('project-delete-'))}"
        if ex: line += f"\n      moved though in view: {ex[:5]}"
    else:
        line += f"; focus {dict(collections.Counter((o['focus'] or '?').split('-rv-')[0][:22] for o in W))}"
    print(line)
