# Second targeted revisions (TR4-AC3): N-5 at a520dda and at the head, from zz-ir-n5.spec.ts's observations. For each
# size and field: positions reached by one Tab; the band (the field left ending from half a pixel under the bar's top
# to 8 px above it), with each position's gap and its focus indicator's gap (negative: under the bar), and whether the
# band is the same at the two builds; positions with the field, its ring or Summary's hint (less than 8 px) under the bar.
# Usage: n5-compare.py <a.jsonl> <b.jsonl>
import json, sys
def load(f):
    d = {}
    for line in open(f):
        o = json.loads(line)
        d[(o["size"], o["field"])] = o
    return d
a, b = load(sys.argv[1]), load(sys.argv[2])
print("size | field | positions A, B | band A, B | band same | field under the bar A, B | ring under the bar A, B | hint short of 8 px A, B")
for k in sorted(set(a) | set(b)):
    A, B = a.get(k), b.get(k)
    band = lambda o: [(r["at"], r["gap"], r["ringGap"]) for r in o["bandRows"]] if o else None
    print(f"{k[0]} | {k[1]} | {A and A['positions']}, {B and B['positions']} | {A and A['band']}, {B and B['band']} | {'yes' if band(A) == band(B) else 'NO'} | {A and A['underBar']}, {B and B['underBar']} | {A and len(A['ringUnderBar'])}, {B and len(B['ringUnderBar'])} | {A and A['hintNot8']}, {B and B['hintNot8']}")
print()
for k in sorted(b):
    if b[k]["band"]:
        print(f"{k[0]} {k[1]} band at B (at, gap, ring gap): {[(r['at'], r['gap'], r['ringGap']) for r in b[k]['bandRows']]}")
