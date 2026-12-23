#!/usr/bin/env python3
"""Inspector Safety revisions review: the two-taps probe's observations (zz-accept2-instant.spec.ts), one block a case.

For each hold and gap: of the trials, how many had the second tap's click delivered to the acting button (stopped, so
nothing acted), and the time from the first click to the second touch as the page saw it. Then Playwright's own tap sent
twice, and what the real attempts did.
Usage: summarise-instant.py <observations.jsonl>..."""
import json, sys, collections
for f in sys.argv[1:]:
    rows = [json.loads(l) for l in open(f) if l.strip()]
    print(f"== {f.split('/')[-1].replace('-observations.jsonl','')}: {len(rows)} cases")
    T = collections.Counter()
    for o in rows:
        print(f"  {o['route']} {o['size']} A2UI {o['v']}" + (f", processor slowed {o['throttle']} times" if o['throttle'] > 1 else ""))
        by = collections.defaultdict(list)
        for s in o["scan"]: by[(s["hold"], s["gap"])].append(s)
        for (hold, gap) in sorted(by):
            ss = by[(hold, gap)]; hit = [s for s in ss if s["would"] > 0]
            bt = sorted(s["between"] for s in ss if s["between"] is not None)
            two = sum(1 for s in ss if s["clicks"] >= 2)
            print(f"    held {hold:3} ms, {gap:3} ms between: on the acting button in {len(hit)} of {len(ss)}; two clicks arrived in {two}; second touch {bt[0] if bt else '-'} to {bt[-1] if bt else '-'} ms after the first click")
            T[("scan", gap >= 60 or hold >= 60)] += len(ss); T[("hit", gap >= 60 or hold >= 60)] += len(hit)
        own = o["own"]; hit = [s for s in own if s["would"] > 0]
        print(f"    Playwright's own tap, twice, nothing between: on the acting button in {len(hit)} of {len(own)}")
        T["own"] += len(own); T["own hit"] += len(hit)
        real = o["real"]
        print(f"    for real: {len(real)} attempts; acted in {sum(1 for s in real if s['acted'])}" + (f" (held {real[0]['hold']} ms, {real[0]['gap']} ms between{', own tap' if real[0]['own'] else ''})" if real else " (nothing had landed, so none was made)"))
        T["real"] += len(real); T["acted"] += sum(1 for s in real if s["acted"])
    print(f"  totals: with neither hold nor gap of 60 ms or more: on the acting button in {T[('hit', False)]} of {T[('scan', False)]}; with a hold or a gap of 60 ms or more: {T[('hit', True)]} of {T[('scan', True)]}; own tap twice: {T['own hit']} of {T['own']}; for real: acted in {T['acted']} of {T['real']} attempts")
    print()
