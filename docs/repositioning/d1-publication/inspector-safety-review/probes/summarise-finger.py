#!/usr/bin/env python3
"""Inspector Safety acceptance review: tables from the finger-width probe (zz-accept-finger.spec.ts; outputs/finger).

For each control and size: for each contact radius, the insets (px inside the control's box, at the point nearest the
acting button) at which the second tap's click landed on the acting button, with the distance from the tap to the
button; the mouse at the same point; and what happened for real.

Usage: summarise-finger.py <outputs/finger directory> [label ...]
"""
import json, sys, glob, os

def main():
    d = sys.argv[1]
    labels = sys.argv[2:] or sorted(os.path.basename(p)[: -len("-observations.jsonl")] for p in glob.glob(os.path.join(d, "*-observations.jsonl")))
    for label in labels:
        print(f"== {label}")
        rs = [json.loads(l) for l in open(os.path.join(d, f"{label}-observations.jsonl")) if l.strip()]
        for o in sorted(rs, key=lambda o: (o["route"], [int(x) for x in o["size"].split("x")])):
            aways = sorted(set(t["away"] for t in o["out"] if t["away"] is not None))
            print(f"  {o['route']} {o['size']} A2UI {o['v']}: the acting button rests {aways[0] if aways else '?'} px (1 px inside) to {aways[-1] if aways else '?'} px (16 px inside) from the tap")
            for radius in sorted(set(t["radius"] for t in o["out"])):
                ts = [t for t in o["out"] if t["radius"] == radius]; hit = [t for t in ts if t["onActing"]]
                notopen = [t["inset"] for t in ts if not t["opened"]]
                print(f"    contact {radius:2} px: second tap's click on the acting button at {len(hit)} of {len(ts)} insets" + (f": {[t['inset'] for t in hit]} px inside (the button {min(t['away'] for t in hit)} to {max(t['away'] for t in hit)} px away)" if hit else "") + (f"; first tap did not open at insets {notopen}" if notopen else ""))
            print(f"    mouse, 2 px inside, twice: {'on the acting button' if o['mouse']['onActing'] else 'not on the acting button'}")
            p = o["plain"]
            print(f"    for real, Playwright's own tap twice, {p['inset']} px inside ({p['away']} px from the button): second click on {p['secondClickOn']}; {'ACTED' if p['acted'] else 'nothing acted'}")
            if o.get("real"): print(f"    for real, contact {o['real']['radius']} px, {o['real']['inset']} px inside: {'ACTED' if o['real']['acted'] else 'nothing acted'}")
        fails = [l.strip()[:170] for l in open(os.path.join(d, f"{label}.txt")) if l.strip().startswith("✘")] if os.path.exists(os.path.join(d, f"{label}.txt")) else []
        for f in fails: print("  did not complete:", f)
        print()

main()
