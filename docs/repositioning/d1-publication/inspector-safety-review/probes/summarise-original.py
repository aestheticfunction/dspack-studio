#!/usr/bin/env python3
"""Inspector Safety acceptance review: tables from the ORIGINAL review's probes' observations (outputs/original-probe).

Part C/CT (zz-review-tr3.spec.ts): Remove… (or a data field's Remove) pressed once at every place against the bar; the
removing button's box compared with the pressed one once the panel has settled. Reported as the original review did:
places at which the two share area, of places pressed at which the confirmation opened; and the least sideways distance.
Part CX/CXT: the double press for real: whether the state was removed.

Usage: summarise-original.py <outputs/original-probe directory> <label> ...
"""
import json, sys, os, collections

def main():
    d = sys.argv[1]
    for label in sys.argv[2:]:
        p = os.path.join(d, f"{label}-observations.jsonl")
        if not os.path.exists(p): print(f"== {label}: no observations"); continue
        rs = [json.loads(l) for l in open(p) if l.strip()]
        print(f"== {label}")
        for r in sorted((r for r in rs if r.get("p") in ("C", "CT")), key=lambda r: (r["v"], r["how"], r["size"])):
            for case in r["out"]:
                rows = case["rows"]; opened = [x for x in rows if x.get("opened")]
                sh = [x for x in opened if x.get("shares")]
                under = collections.Counter(x.get("underThePoint") for x in opened)
                ax = [x["apartX"] for x in opened if x.get("apartX") is not None]
                print(f"  {r['v']:5} {r['how']:5} {r['size']:9} {case['case'][:44]:44} pressed {len(rows):3}, opened {len(opened):3}, sharing area {len(sh):3}, least sideways {min(ax) if ax else '-'}; under the pressed point: {dict(under)}")
        for r in (r for r in rs if r.get("p") in ("CX", "CXT")):
            print("  " + json.dumps({k: v for k, v in r.items() if not isinstance(v, (list, dict))}) + " " + json.dumps(r.get("out", r.get("tries", "")))[:600])
        print()

main()
