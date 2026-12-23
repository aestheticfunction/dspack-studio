#!/usr/bin/env python3
"""Inspector Safety acceptance review: tables from the timing probe (zz-accept-window.spec.ts; outputs/window).

W1: for each case, of the single presses watched, how many showed the acting button under the pressed item at all, and
    the first and last moments (ms after the first press's click) and the longest unbroken span.
W2: of the second presses sent through the input pipeline, by how long the press was held: how many had their
    pointerdown delivered to the acting button (and the gaps after the first click at which that happened), how many had
    their CLICK delivered to it (what would act), and whether the combination that landed most then acted for real.

Usage: summarise-window.py <outputs/window directory> [label ...]
"""
import json, sys, glob, os, collections

def main():
    d = sys.argv[1]
    labels = sys.argv[2:] or sorted(os.path.basename(p)[: -len("-observations.jsonl")] for p in glob.glob(os.path.join(d, "*-observations.jsonl")))
    for label in labels:
        print(f"== {label}")
        for l in open(os.path.join(d, f"{label}-observations.jsonl")):
            o = json.loads(l)
            print(f"  {o['route']} {o['size']} {o['how']} A2UI {o['v']}" + (f", processor slowed {o['throttle']} times" if o["throttle"] > 1 else "") + f": {o['pointsUnder']} of 21 points of the item were under the acting button at some moment; pressed at {o['point']}")
            for rate in sorted(set(t["rate"] for t in o["times"])):
                ts = [t for t in o["times"] if t["rate"] == rate]; hit = [t for t in ts if t["first"] >= 0]
                spans = [b - a for t in hit for a, b in t["spans"]]
                print(f"    W1 at speed 1/{rate}: confirmation shown {min(t['shown'] for t in ts)} to {max(t['shown'] for t in ts)} ms after the click; under the item in {len(hit)} of {len(ts)} presses" + (f", between {min(t['first'] for t in hit)} and {max(t['last'] for t in hit)} ms; longest unbroken span {max(spans):.1f} ms" if hit else ""))
            by = collections.defaultdict(list)
            for s in o["scan"]: by[s["hold"]].append(s)
            for hold in sorted(by):
                ss = by[hold]; dn = [s for s in ss if s["downOnActing"]]; ck = [s for s in ss if s["would"] > 0]
                gaps = sorted(s["gap"] for s in dn if s["gap"] is not None)
                print(f"    W2 held {hold:2} ms: {len(ss)} second presses; pointerdown on the acting button {len(dn)}" + (f" (at {gaps[0]} to {gaps[-1]} ms after the first click)" if gaps else "") + f"; CLICK on the acting button {len(ck)}" + (f" (delays {sorted(set(s['delay'] for s in ck))}, gaps {sorted(s['gap'] for s in ck)})" if ck else ""))
            real = o["real"]
            print("    for real (nothing stopped): " + (f"{len(real)} sent at delay {real[0]['delay']} ms, held {real[0]['hold']} ms; ACTED {sum(1 for x in real if x['acted'])}" if real else "nothing to send: no click landed on the acting button"))
        print()

main()
