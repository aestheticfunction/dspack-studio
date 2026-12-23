#!/usr/bin/env python3
"""Interaction-readiness second corrections review: where a second press at the place Remove… was pressed can reach
the removing button, by window size and build. Reads the observations of part C (and CT) of zz-review-tr3.spec.ts.
For each size and build: places pressed, confirmations opened, places where the removing button's box, once the panel
has settled, shares area with the reachable part of the box that was pressed; and for those, how far above the bar
Remove… stood and the size of the shared area.
Usage: confirmation-table.py <name>=<observations.jsonl>[,<more.jsonl>] ..."""
import json, sys
builds = [a.split("=", 1) for a in sys.argv[1:]]
data = {}; sizes = []; cases = []
for name, paths in builds:
    for path in paths.split(","):
        for line in open(path):
            o = json.loads(line)
            if o.get("p") not in ("C", "CT"): continue
            for c in o["out"]:
                key = (o["p"], o["v"], o["size"], c["case"])
                if (o["p"], o["v"], o["size"]) not in sizes: sizes.append((o["p"], o["v"], o["size"]))
                if c["case"] not in cases: cases.append(c["case"])
                rows = c["rows"]
                opened = [r for r in rows if r.get("opened")]
                sh = [r for r in opened if r.get("shares")]
                cell = {"places": len(rows), "opened": len(opened), "shared": len(sh)}
                if sh:
                    clear = [r["pos"]["clear"] for r in sh if r["pos"].get("clear") is not None]
                    part = [r["pos"]["visible"] for r in sh if r["pos"].get("visible") is not None]
                    cell["clear"] = (min(clear), max(clear)) if clear else None
                    cell["partly"] = len(part)
                    cell["w"] = (min(r["shares"][2] - r["shares"][0] for r in sh), max(r["shares"][2] - r["shares"][0] for r in sh))
                    cell["h"] = (min(r["shares"][3] - r["shares"][1] for r in sh), max(r["shares"][3] - r["shares"][1] for r in sh))
                    cell["moved"] = (min(r["moved"] for r in sh), max(r["moved"] for r in sh))
                    cell["text"] = sorted({r.get("dangerText") or "" for r in sh})
                    o0 = sh[0]["openerWas"]; cell["opener"] = (round(o0[2] - o0[0], 1), round(o0[3] - o0[1], 1))
                cell["padding"] = sorted({r.get("padding") for r in opened if r.get("padding") is not None})
                cell["focus"] = sorted({str(r.get("focusOn")) for r in opened})
                data[(name,) + key] = cell
names = [n for n, _ in builds]
def area(v): return v[0] * 10000 + v[1]
for case in cases:
    print("\n" + case); print("-" * len(case))
    for p, v, size in sorted(sizes, key=lambda s: (s[0], s[1], [int(x) for x in s[2].split("x")][1], s[2])):
        cells = [data.get((n, p, v, size, case)) for n in names]
        if not any(cells): continue
        print("  %s, A2UI %s, %s:" % ("mouse" if p == "C" else "taps", v, size))
        for n, c in zip(names, cells):
            if not c: continue
            s = "      %-8s places %3d, opened %3d, SHARED %3d" % (n, c["places"], c["opened"], c["shared"])
            if c["shared"]:
                s += ": Remove standing %s px clear above the bar%s; shared area %.0f to %.0f px wide, %.0f to %.0f px high, of a pressed box %s x %s px; the panel had moved %s to %s px; the button reads %s" % (
                    ("%s to %s" % c["clear"]) if c["clear"] else "-", (" (and %d partly under it)" % c["partly"]) if c["partly"] else "",
                    c["w"][0], c["w"][1], c["h"][0], c["h"][1], c["opener"][0], c["opener"][1], c["moved"][0], c["moved"][1], c["text"])
            s += "   [scroll padding %s; focus then on %s]" % (",".join(c["padding"]) or "-", ",".join(c["focus"]))
            print(s)
print("\nTotals of shared places, by build (the state other declarations depend on; every size read):")
for n in names:
    tot = {}
    for k, c in data.items():
        if k[0] == n and c["shared"]: tot[(k[1], k[2])] = tot.get((k[1], k[2]), 0) + c["shared"]
    print("  %-8s %s" % (n, "; ".join("%s A2UI %s: %d" % ("mouse" if p == "C" else "taps", v, t) for (p, v), t in sorted(tot.items())) or "none"))
