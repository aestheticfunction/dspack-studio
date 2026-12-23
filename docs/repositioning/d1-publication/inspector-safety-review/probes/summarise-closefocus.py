#!/usr/bin/env python3
"""Inspector Safety acceptance review: the close-and-focus probe (zz-accept-closefocus.spec.ts; outputs/closewait).
Usage: summarise-closefocus.py <outputs/closewait directory> <label> [label ...]"""
import json, sys, os, collections
def main():
    d = sys.argv[1]
    for label in sys.argv[2:]:
        print(f"== {label}")
        for l in open(os.path.join(d, f"{label}-observations.jsonl")):
            o = json.loads(l)
            for mode, rs in o["out"].items():
                what = {"none": "CF1 closed, nothing else done", "at-once": "CF2 the version button focused at once", "after": "CF3 the version button focused once the toggle had focus"}[mode]
                t = sorted(r["toggleAt"] for r in rs)
                after = collections.Counter(str(r["focusAfter"]) for r in rs); key = collections.Counter(str(r["afterArrowUp"]) for r in rs)
                sc = collections.Counter(r.get("pageScrolledBy") for r in rs); u0 = collections.Counter(str(r.get("underCloseWhenGone")) for r in rs); u1 = collections.Counter(str(r.get("underCloseAfter")) for r in rs)
                print(f"  {o['size']:8} A2UI {o['v']} {what}: {len(rs)} times; sheet gone {sorted(set(r['goneAt'] for r in rs))} ms after the click; the toggle has focus after {t[0]} to {t[-1]} ms (median {t[len(t)//2]}); focus 150 ms later {dict(after)}" + (f"; ArrowUp then leaves focus on {dict(key)}" if mode != "none" else "") + (f"; the page scrolled by {dict(sc)} px; where Close was pressed: when the sheet has gone {dict(u0)}, afterwards {dict(u1)}" if "pageScrolledBy" in rs[0] else ""))
        print()
main()
