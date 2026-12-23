#!/usr/bin/env python3
"""Inspector Safety acceptance review: tables from the reviewer's probe's observations (outputs/accept/*.jsonl).

Usage: summarise-accept.py <outputs/accept directory> [label ...]      (labels default to every *-observations.jsonl)
Part H (hazard map): for each route and size, the places pressed, the places at which the acting button was under the
pressed control's box at any frame or tick, the least sideways and least overall clearance, and how the row was placed.
"""
import json, sys, glob, os, collections

def rows(path):
    return [json.loads(l) for l in open(path) if l.strip()]

def hazard(label, rs):
    by = collections.defaultdict(list)
    for r in rs:
        if r.get("p") == "H": by[r["route"]].append(r)
    if not by: return
    print(f"== {label}: hazard map (one press at every place; 21 points of the pressed box watched every frame and tick)")
    print(f"{'route':26} {'sizes':>5} {'places':>6} {'hazard places':>13} {'sizes with a hazard':>19} {'least sideways':>14} {'least clear':>11}  how placed (places)")
    tot = [0, 0, 0]
    for route in sorted(by):
        rs2 = by[route]; places = sum(r["places"] for r in rs2); hz = sum(r["hazards"] for r in rs2)
        hs = [r["size"] for r in rs2 if r["hazards"]]
        how = collections.Counter()
        for r in rs2:
            for o in r["out"]:
                h = o.get("how") or {}
                how["beside" + (", buttons changed over" if h.get("swapped") else "") if o["aside"] >= 8 else "above or below" + (", space added" if h.get("over") or h.get("under") else "")] += 1
        la = min([r["leastAside"] for r in rs2 if r["leastAside"] is not None] or [float("nan")]); lc = min([r["least"] for r in rs2 if r["least"] is not None] or [float("nan")])
        tot[0] += len(rs2); tot[1] += places; tot[2] += hz
        print(f"{route:26} {len(rs2):5} {places:6} {hz:13} {len(hs):19} {la:14} {lc:11}  {dict(how)}")
        if hs: print(f"{'':26} with a hazard: {', '.join(hs)}")
    print(f"{'total':26} {tot[0]:5} {tot[1]:6} {tot[2]:13}")
    # Where the clearance is vertical only (the acknowledged limit): sizes and least vertical clearance.
    lim = collections.defaultdict(list); passing = collections.defaultdict(list)
    for route in by:
        for r in by[route]:
            v = [o["vertical"] for o in r["out"] if o["aside"] < 8]
            if v: lim[route].append((r["size"], len(v), r["places"], min(v)))
            for o in r["out"]:
                if o.get("hitFrames") or o.get("hitTicks"):
                    passing[route].append((r["size"], o["at"], o.get("hitFrames"), o.get("firstHitFrame"), o.get("most"), o.get("hitTicks"), o.get("ticks"), o["aside"], o["vertical"]))
    if lim:
        print("   clear above or below only (no free column), by route: size (places of all, least vertical clearance px)")
        for route in sorted(lim):
            print(f"   {route}: " + "; ".join(f"{s} ({n} of {p}, {m})" for s, n, p, m in lim[route]))
    if passing:
        print("   where the acting button was under the pressed box at some moment: frames it was seen at (of 45), the first of them, most points (of 21), ticks of the 250 ms loop, and where it came to rest")
        for route in sorted(passing):
            ps = passing[route]
            sizes = sorted(set(p[0] for p in ps), key=lambda s: [int(x) for x in s.split("x")])
            print(f"   {route}: {len(ps)} places at {len(sizes)} sizes ({', '.join(sizes)}); frames seen {min(p[2] for p in ps)} to {max(p[2] for p in ps)}, first at frame {min(p[3] for p in ps if p[3] is not None)} to {max(p[3] for p in ps if p[3] is not None)}; most points {max(p[4] for p in ps)}; ticks {min(p[5] for p in ps)} to {max(p[5] for p in ps)} of about {int(sum(p[6] for p in ps)/len(ps))}; at rest beside by {min(p[7] for p in ps)} to {max(p[7] for p in ps)} px, above or below by {min(p[8] for p in ps)} to {max(p[8] for p in ps)} px")
    print()

def main():
    d = sys.argv[1]
    labels = sys.argv[2:] or sorted(os.path.basename(p)[: -len("-observations.jsonl")] for p in glob.glob(os.path.join(d, "*-observations.jsonl")))
    for label in labels:
        rs = rows(os.path.join(d, f"{label}-observations.jsonl"))
        hazard(label, rs)

main()
