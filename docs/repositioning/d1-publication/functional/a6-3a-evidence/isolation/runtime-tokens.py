"""A6.3a: what differs between two webpack runtimes once the chunk-hash map is normalised?

    python3 -I runtime-tokens.py <checkpoint-runtime.js> <head-runtime.js>

The runtime maps chunk ids to content hashes, so when a chunk changes its entry changes; the minifier then
assigns its short local names afresh. The chunk-hash entries are normalised, both files split into tokens
(identifiers, numbers, single characters), and every token difference is listed with its count.
"""
import re, sys, difflib
from collections import Counter
H = re.compile(r'(\d+):"([0-9a-f]{16})"')
T = re.compile(r'[A-Za-z_$][\w$]*|\d+|\S')
a, b = (H.sub(lambda m: m.group(1) + ':"H"', open(p).read()) for p in sys.argv[1:3])
ta, tb = T.findall(a), T.findall(b)
print(f"tokens: checkpoint {len(ta)}, head {len(tb)}")
c = Counter()
for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, ta, tb, autojunk=False).get_opcodes():
    if op != "equal":
        c[(op, " ".join(ta[i1:i2]), " ".join(tb[j1:j2]))] += 1
for (op, x, y), n in c.most_common():
    print(f"  {n} x {op}: {x!r} -> {y!r}")
names = {t for (op, x, y) in c for t in (x + " " + y).split() if t not in {","}}
print("tokens involved:", sorted(names))
