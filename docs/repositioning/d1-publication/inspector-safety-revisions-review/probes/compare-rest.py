#!/usr/bin/env python3
"""Inspector Safety revisions review: where the buttons rest in one run of the view probe against another, place by place
(the same route, size, text and scroll position): how many rest at the same distance from the pressed box, how many
differ and by how much, and at how many a button is not wholly in view or the question is partly under the tabs.
Usage: compare-rest.py <outputs/view directory> <label A> <label B> [<label A> <label B> ...]"""
import json, sys, collections
D = sys.argv[1]
def places(n):
    out = {}
    for r in (json.loads(l) for l in open(f"{D}/{n}-observations.jsonl")):
        if r.get("p") != "V": continue
        for p in r["places"]: out[(r["route"], r["size"], r["text"], p["at"])] = p
    return out
clear = lambda p: max(p["aside"], p["vertical"])
outview = lambda p: any(b["above"] > 0.5 or b["below"] > 0.5 or b["onTop"] < 5 for b in p["buttons"])
under = lambda p: p.get("questionUnderTabs", 0) > 0.5
sets = []
for xn, yn in zip(sys.argv[2::2], sys.argv[3::2]):
    x = places(xn); y = places(yn); common = sorted(set(x) & set(y))
    d = [(k, round(clear(x[k]), 1), round(clear(y[k]), 1)) for k in common]
    same = [t for t in d if abs(t[1] - t[2]) < 0.05]; one = [t for t in d if 0.05 <= abs(t[1] - t[2]) <= 1.05]
    closer = [t for t in d if t[2] < t[1] - 1.05]; further = [t for t in d if t[2] > t[1] + 1.05]
    print(f"A = {xn}\nB = {yn}")
    print(f"   places in both: {len(common)}; rest at the same distance: {len(same)}; differ by 1 px or less: {len(one)}; B closer by more: {len(closer)} (by {min((t[1]-t[2] for t in closer), default=0):.1f} to {max((t[1]-t[2] for t in closer), default=0):.1f} px); B further by more: {len(further)} (by up to {max((t[2]-t[1] for t in further), default=0):.1f} px)")
    print(f"   least distance: A {min(t[1] for t in d)} px, B {min(t[2] for t in d)} px; a button not wholly in view: A {sum(outview(x[k]) for k in common)}, B {sum(outview(y[k]) for k in common)}; question partly under the tabs: A {sum(under(x[k]) for k in common)}, B {sum(under(y[k]) for k in common)}")
    print("   differing by more than 1 px, by route:", dict(collections.Counter(k[0] for k, a, b in closer + further)))
    sets.append(set(k for k, a, b in closer + further))
if len(sets) == 3:
    a, b, c = sets
    print(f"places differing by more than 1 px: in the first pair {len(a)}; in the second {len(b)}; in the third {len(c)}; in the second and the third and not the first: {len((b & c) - a)}")
