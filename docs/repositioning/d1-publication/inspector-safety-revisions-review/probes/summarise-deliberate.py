#!/usr/bin/env python3
"""Inspector Safety revisions review: the on-purpose probe's observations (zz-accept2-deliberate.spec.ts).

By route and by tap or mouse: cases; the safe button on top and in the window where it rests; pressed once, it closed the
confirmation with nothing done and the authority's record unchanged; the acting button on top and in the window; pressed
once, it acted; what the authority then records; then every case in which something was not so.
Usage: summarise-deliberate.py <observations.jsonl>..."""
import json, sys, collections
for f in sys.argv[1:]:
    rows = [json.loads(l) for l in open(f) if l.strip()]
    print(f"== {f.split('/')[-1].replace('-observations.jsonl','')}: {len(rows)} cases")
    by = collections.defaultdict(list)
    for r in rows: by[(r["route"], r["how"])].append(r)
    bad = []
    for k in sorted(by):
        rs = by[k]
        ok = lambda b: b["onTop"] and b["inWindow"]
        safe = sum(1 for r in rs if ok(r["atRest"]["safe"])); act = sum(1 for r in rs if ok(r["againAtRest"]["acting"]))
        canc = sum(1 for r in rs if r["cancelled"] == {"closed": True, "acted": False, "record": "-"})
        acted = sum(1 for r in rs if r["acted"])
        rec = collections.Counter(r["record"] for r in rs); st = collections.Counter(f'{r["stood"]} -> {r["stands"]}' for r in rs)
        print(f"  {k[0]:24} by {k[1]:5}: {len(rs)} sizes ({', '.join(sorted((r['size'] for r in rs), key=lambda s: int(s.split('x')[0])))}); safe button pressable where it rests {safe}; it closed the confirmation and nothing was done {canc}; acting button pressable where it rests {act}; it acted {acted}; record {dict(rec)}; standing {dict(st)}")
        for r in rs:
            if not ok(r["atRest"]["safe"]) or not ok(r["againAtRest"]["acting"]) or r["cancelled"] != {"closed": True, "acted": False, "record": "-"} or not r["acted"]:
                bad.append((r["route"], r["size"], r["how"], "safe", r["atRest"]["safe"], "cancelled", r["cancelled"], "acting", r["againAtRest"]["acting"], "acted", r["acted"]))
    for b in bad: print("  NOT SO:", b)
    print()
