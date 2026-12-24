#!/usr/bin/env python3
"""Second review: the pinch trace (rv-pinch-trace.mjs), read for one thing its own summariser does not say: after a tap on
"Keep it", is Remove again where it stood in what is seen before the first tap, down and across?
Usage: summarise-after-keep-back.py <label>=<observations.jsonl>[,<more>...] ..."""
import json, sys
for arg in sys.argv[1:]:
    label, paths = arg.split("=", 1)
    R = [json.loads(l) for p in paths.split(",") for l in open(p)]
    R = [o for o in R if o.get("trace")]  # a sequence the page could not be drawn to has none
    n = same = 0; worst = 0.0; side = 0.0; focus = 0
    for o in R:
        t = o["trace"]; start = t[0]
        for a, b in zip(t, t[1:]):
            if a["under"] == "button:Keep it" and b["removeTopInSeen"] is not None and start["removeTopInSeen"] is not None and b["under"] != "button:Keep it":
                d = abs(b["removeTopInSeen"] - start["removeTopInSeen"]); s = abs(b["removeLeftInSeen"] - start["removeLeftInSeen"])
                n += 1; same += d <= 1 and s <= 1; worst = max(worst, d); side = max(side, s); focus += b["focus"].startswith("project-delete-")
    print(f"{label}: {len(R)} sequences on a pinched page; Remove shown again after a tap on \"Keep it\" {n} times; within 1 px of where it stood before the first tap, down and across, in {same}; at most {worst:.1f} px up or down and {side:.1f} px sideways from it; the focus on Remove in {focus}")
