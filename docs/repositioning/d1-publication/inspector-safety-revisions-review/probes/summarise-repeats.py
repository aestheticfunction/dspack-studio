#!/usr/bin/env python3
"""Inspector Safety revisions review: the first review's parts D and DT run several times over (--repeat-each), by run.

summarise-parts.py groups repeats of one case together and lists a case that failed more than once fewer times than it
failed. This counts runs: for each part, route and size, how many runs there were and in how many a repeated press acted,
and at which gap; then the trials (a pair of presses, or four or five running) with 60 ms or more between the presses,
and how many of those acted. A run stops at the first trial in which a press acts.
Usage: summarise-repeats.py <observations.jsonl>..."""
import json, sys, collections
for f in sys.argv[1:]:
    rows = [json.loads(l) for l in open(f) if l.strip()]
    print(f"== {f.split('/')[-1].replace('-observations.jsonl','')}: {len(rows)} runs")
    c = collections.defaultdict(lambda: [0, 0, []]); late = latea = 0
    for r in rows:
        o = c[(r["p"], r["route"], r["size"])]; o[0] += 1; o[1] += 1 if r["acted"] else 0
        o[2] += [x.get("gap") for x in r["acted"]]
        seen = json.loads(r["seen"]) if isinstance(r["seen"], str) else r["seen"]
        for x in seen:
            if x.get("gap", 0) >= 60 or x.get("n"):
                late += 1; latea += bool(x.get("acted"))
    for k, v in sorted(c.items()):
        print(f"  {k[0]:<2} {k[1]:<22} {k[2]}: {v[0]} runs; a repeated press acted in {v[1]}" + (f", at gaps of {v[2]} ms" if v[2] else ""))
    for p, how in (("D", "by mouse"), ("DT", "by tap")):
        print(f"  {how}: acted in {sum(v[1] for k, v in c.items() if k[0] == p)} of {sum(v[0] for k, v in c.items() if k[0] == p)} runs")
    print(f"  trials with 60 ms or more between the presses (pairs, and four or five running): {late}; acted in {latea}")
