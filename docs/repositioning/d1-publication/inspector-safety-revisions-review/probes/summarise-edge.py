#!/usr/bin/env python3
"""Inspector Safety revisions review: the edge-tap probe's observations (zz-accept2-edge.spec.ts), one line a case.

For each control, size and version: how far apart the control and the acting button rest (sideways; vertically), and for
each contact: the positions (px inside the edge; negative: outside) at which the first tap opened the confirmation, those
at which the second tap's click landed on the acting button, and what the real attempts did.
Usage: summarise-edge.py <observations.jsonl>..."""
import json, sys, collections
for f in sys.argv[1:]:
    rows = [json.loads(l) for l in open(f) if l.strip()]
    rows = [r for r in rows if r.get("p") == "E"]
    print(f"== {f.split('/')[-1].replace('-observations.jsonl','')}: {len(rows)} cases")
    tot = collections.Counter()
    for r in sorted(rows, key=lambda r: (r["route"], int(r["size"].split("x")[0]), r["size"])):
        radii = sorted(set(t["radius"] for t in r["out"]))
        parts = []
        landed_any = False
        for rad in radii:
            ts = [t for t in r["out"] if t["radius"] == rad]
            near = [t for t in ts if t["along"] == "nearest"]
            ends = [t for t in ts if t["along"] != "nearest"]
            opened = [t["inset"] for t in near if t["opened"]]
            landed = [f'{t["inset"]}' for t in near if t["onActing"]] + [f'{t["inset"]} at the {t["along"]}' for t in ends if t["onActing"]]
            tot["trials"] += len(ts); tot["opened"] += sum(1 for t in ts if t["opened"]); tot["landed"] += len(landed)
            landed_any = landed_any or bool(landed)
            out_opened = [i for i in opened if i < 0]
            parts.append(f"contact {rad} px: opened from outside the edge at {out_opened or 'none'}; second tap on the acting button at {landed or 'NONE'}")
        real = []
        for x in r["real"]:
            how = x.get("how") or f'contact {x.get("radius")} px, {x.get("inset")} px {"inside" if x.get("inset",0)>0 else "outside"}'
            real.append(f'{how}: {"ACTED" if x.get("acted") else "nothing acted"}' + ("" if x.get("opened", True) else " (the first tap opened nothing)"))
            tot["real"] += 1; tot["acted"] += 1 if x.get("acted") else 0
        tot["cases"] += 1; tot["cases landed"] += 1 if landed_any else 0
        print(f'  {r["route"]:24} {r["size"]:9} {r["v"]:5} apart: {r["apart"]["aside"]:6} sideways, {r["apart"]["vertical"]:6} vertically | ' + " | ".join(parts) + " | for real: " + "; ".join(real))
    print(f"  totals: {dict(tot)}")
    print()
