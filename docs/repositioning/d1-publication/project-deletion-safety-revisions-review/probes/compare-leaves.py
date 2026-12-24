#!/usr/bin/env python3
"""Second review: probe 9's leaves that are not cancels (Tab, another control), the head against 172449a: by how much the
page moved on the same leave at the two builds. Usage: compare-leaves.py <head observations> <172449a observations>"""
import json, sys
load = lambda p: {(o["size"], o["mode"], o["card"], o["place"], o["way"]): o for o in map(json.loads, open(p)) if "closed" in o}
A, B = load(sys.argv[1]), load(sys.argv[2])
for way in ("tab", "other", "scroll+tab"):
    ks = [k for k in A if k in B and k[4] == way]
    d = [abs(A[k]["cancelMoved"] - B[k]["cancelMoved"]) for k in ks]
    print(f"{way:11}: {len(ks)} pairs of the same leave; the page moved on leaving at the head in {sum(1 for k in ks if abs(A[k]['cancelMoved']) > 1)}, at 172449a in {sum(1 for k in ks if abs(B[k]['cancelMoved']) > 1)}; by the same amount within 1.5 px in {sum(1 for x in d if x <= 1.5)}, 1.5 to 2.5 px apart in {sum(1 for x in d if 1.5 < x <= 2.5)}, further apart in {sum(1 for x in d if x > 2.5)}")
    for k in ks:
        if abs(A[k]["cancelMoved"] - B[k]["cancelMoved"]) > 2.5: print(f"      {k[:4]}: head {A[k]['cancelMoved']} (the person had moved it {A[k]['personMoved']}), 172449a {B[k]['cancelMoved']} ({B[k]['personMoved']}); focus {A[k]['focus']} / {B[k]['focus']}")
