#!/usr/bin/env python3
"""Inspector Safety acceptance review: one table from the inventory probe's observations (outputs/inventory).

For each control and size: the places pressed once, the places at which the acting button was then under the pressed
control's box (of 21 points watched), the most points it covered, the least sideways clearance, whether the real double
press acted (and at which gap and point), and what the page then offered that could take it back.

Usage: summarise-inventory.py <outputs/inventory directory> [label ...]
"""
import json, sys, glob, os

def main():
    d = sys.argv[1]
    labels = sys.argv[2:] or sorted(os.path.basename(p)[: -len("-observations.jsonl")] for p in glob.glob(os.path.join(d, "*-observations.jsonl")))
    for label in labels:
        print(f"== {label}")
        rs = [json.loads(l) for l in open(os.path.join(d, f"{label}-observations.jsonl")) if l.strip()]
        print(f"  {'control':10} {'size':9} {'by':5} {'places':>6} {'acting under box':>16} {'most pts':>8} {'least sideways':>14}  double press")
        for o in sorted(rs, key=lambda o: (o["id"], o["how"], [int(x) for x in o["size"].split("x")])):
            tries = "; ".join((f"{p['nearEdge']} px inside the near edge ({p.get('aside', '?')} px from the acting button)" if "nearEdge" in p else f"{p['gap']} ms at {p['fx']}") + f": {'ACTED' if p['acted'] else p.get('note', 'no')}" for p in o["presses"])
            end = ("ACTED (" + tries + "); offered after: " + (", ".join(o["offeredAfter"]) or "nothing")) if o["acted"] else ("nothing acted" + (f" ({tries})" if o["presses"] else " (no place to press twice)"))
            print(f"  {o['id']:10} {o['size']:9} {o['how']:5} {o['places']:6} {o['sharing']:16} {o['mostPoints']:8} {o['leastAside']:14}  {end}")
        fails = [l.strip()[:200] for l in open(os.path.join(d, f"{label}.txt")) if l.strip().startswith("✘")] if os.path.exists(os.path.join(d, f"{label}.txt")) else []
        for f in fails: print("  did not complete:", f)
        print()

main()
