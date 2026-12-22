#!/usr/bin/env python3
"""Interaction-readiness second corrections review: the second review's pointer probe (zz-review-tr-pointer.spec.ts,
parts MP and MT) side by side at several builds. Presses delivered of presses placed, both A2UI versions and every
size of a run added together; one line a control, case and manner of press.
Usage: pointer-compare.py <name>=<observations.jsonl> ..."""
import json, sys, collections
builds = [a.split("=", 1) for a in sys.argv[1:]]
cells = {}; order = []; runs = {}
for name, path in builds:
    seen = set()
    for line in open(path):
        o = json.loads(line)
        if o.get("p") not in ("MP", "MT"): continue
        seen.add((o["v"], o["size"]))
        for r in o["rows"]:
            if not r["placed"]: continue
            key = (o["p"], r["target"], r["case"], r["how"])
            if key not in order: order.append(key)
            c = cells.setdefault((name, key), [0, 0, set()])
            c[0] += r["delivered"]; c[1] += r["placed"]; c[2].update(k for k in r.get("deliveredTo", {}))
    runs[name] = sorted(seen)
names = [n for n, _ in builds]
print("The pointer probe at several builds: presses delivered to the pressed control, of presses placed")
print("=" * 100)
for n in names: print("  %-8s runs: %s" % (n, "; ".join("A2UI %s %s" % r for r in runs[n])))
last = None; tot = {n: collections.Counter() for n in names}
def cls(key):
    if key[2].startswith("c"): return "clear of the bar (control)"
    if key[2].startswith("a"): return "F-3's case"
    return "F-2's case"
for key in order:
    if key[:2] != last:
        print("\n%s  %s" % ("mouse" if key[0] == "MP" else "tap  ", key[1])); last = key[:2]
    line = "   %-5s %-78s" % (key[3], key[2][:78])
    for n in names:
        c = cells.get((n, key))
        line += "  %s %s" % (n, ("%d of %d" % (c[0], c[1])) if c else "-")
        if c: tot[n][(key[0], key[3], cls(key), "d")] += c[0]; tot[n][(key[0], key[3], cls(key), "n")] += c[1]
    print(line)
print("\nTotals")
for how in (("MP", "held"), ("MP", "quick"), ("MT", "tap")):
    for k in ("F-2's case", "F-3's case", "clear of the bar (control)"):
        print("   %-5s %-28s %s" % (how[1], k, "   ".join("%s %d of %d" % (n, tot[n][how + (k, "d")], tot[n][how + (k, "n")]) for n in names)))
