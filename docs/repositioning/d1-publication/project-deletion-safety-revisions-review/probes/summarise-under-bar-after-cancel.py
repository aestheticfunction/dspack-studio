#!/usr/bin/env python3
"""Second review: from probe 7's observations, where the page stood after each press that cancelled (one that reached
"Keep it"), against where it stood before the first press. Usage: summarise-under-bar-after-cancel.py <label>=<glob>..."""
import json, sys, glob, collections
for arg in sys.argv[1:]:
    label, pat = arg.split("=", 1)
    R = [json.loads(l) for f in sorted(glob.glob(pat)) for l in open(f)]
    cancels = back = 0; far = 0.0; kept_open = 0; by_mode = collections.Counter(); off_mode = collections.Counter()
    for o in R:
        if abs(o["moved"][0]) > 1 and all("Keep it" not in c for c in o["clicks"]): kept_open += 1
        for i, c in enumerate(o["clicks"]):
            if c.startswith("button:Keep it") and i < len(o["moved"]):
                cancels += 1; by_mode[o["mode"]] += 1; d = abs(o["moved"][i]); far = max(far, d)
                if d <= 1: back += 1
                else: off_mode[o["mode"]] += 1
    moved = sum(1 for o in R if abs(o["moved"][0]) > 1)
    print(f"{label}: {len(R)} sequences; asking moved the page in {moved}; presses that cancelled by reaching \"Keep it\": {cancels} ({dict(by_mode)}); after them the page stood within 1 px of where it began in {back}, further in {cancels - back} ({dict(off_mode)}), at most {far} px")
    print(f"   sequences in which asking moved the page and no press cancelled (each later press met the question's own words or buttons): {kept_open}")
