#!/usr/bin/env python3
"""Inspector Safety acceptance review: the ORIGINAL review's keyboard walks (zz-review-ir.spec.ts parts Q1 and Q2;
outputs/original-probe). Q2 is the walk in which IR-RL-5 was found: Withdraw approval… or Restore approval… open in the
inspector, Tab and Shift+Tab through it and from every wheel position; each stop classed by what covers it.
Usage: summarise-walk.py <outputs/original-probe directory> <label> [label ...]"""
import json, sys, os, collections
def main():
    d = sys.argv[1]
    for label in sys.argv[2:]:
        p = os.path.join(d, f"{label}-observations.jsonl")
        if not os.path.exists(p): print(f"== {label}: no observations"); continue
        rs = [json.loads(l) for l in open(p)]
        print(f"== {label}: {len(rs)} records")
        for r in sorted((r for r in rs if r["p"] == "Q1"), key=lambda r: (r["v"], r["size"])):
            f, b = r["forward"], r["backward"]
            print(f"  Q1 {r['v']:5} {r['size']:9} forward {f['stops']} stops {f['by']}; backward {b['stops']} stops {b['by']}; not clear: {(f['not'] + b['not'])[:3]}")
        for r in sorted((r for r in rs if r["p"] == "Q2"), key=lambda r: (r["v"], r["which"], r["size"])):
            f, b, w = r["forward"], r["backward"], r.get("wheel") or {}
            nb = [x for x in r.get("inBar", []) if x["verdict"] != "clear"]
            print(f"  Q2 {r['v']:5} {r['which']:9} {r['size']:9} opened on {r['opened']['id']}: {r['opened']['verdict']}; Tab {f['by']}; Shift+Tab {b['by']}; its own buttons not clear: {len(nb)} of {len(r.get('inBar', []))}; wheel: {w.get('stops')} stops from {w.get('positions')} positions, not clear {len(w.get('notClear', []))}" + (f"; e.g. {json.dumps((f['not'] + b['not'] + w.get('notClear', []))[:2])[:260]}" if (f['not'] or b['not'] or w.get('notClear')) else ""))
        print()
main()
