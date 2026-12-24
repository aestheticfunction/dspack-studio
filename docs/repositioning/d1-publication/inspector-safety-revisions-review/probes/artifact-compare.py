#!/usr/bin/env python3
"""Inspector Safety acceptance review: two built artifacts compared file by file.
Names and contents are compared after each artifact's own build id is replaced by a fixed word, and the random key Next
writes into each page's payload at every build ("$1","<21 characters>") by another; and (reported apart)
after webpack's content hashes in file names are replaced too. For each file that still differs: its size in each, and
how many of this increment's markers it holds (class names and identifiers the corrections introduce).
Usage: artifact-compare.py <artifact a> <artifact b> [label]"""
import hashlib, os, re, sys
a, b = sys.argv[1], sys.argv[2]
MARKERS = [b"cl-states__remove", b"cl-states__confirm", b"cl-withdraw__confirm", b"cl-withdraw", b"pg-halves", b"data-swapped", b"IS-RL", b"confirm-place"]
def build_id(d):
    ids = [n for n in os.listdir(os.path.join(d, "_next", "static")) if n not in ("chunks", "css", "media")]
    return ids[0] if len(ids) == 1 else None
KEY = re.compile(rb'(\$1\\?",\\?")[A-Za-z0-9_-]{21}(\\?")')
keys = [0]
def load(d):
    bid = build_id(d); out = {}
    for root, _, files in os.walk(d):
        for f in files:
            p = os.path.join(root, f); rel = os.path.relpath(p, d)
            data = open(p, "rb").read()
            if bid: rel = rel.replace(bid, "BUILD"); data = data.replace(bid.encode(), b"BUILD")
            data, n = KEY.subn(rb"\1KEY\2", data); keys[0] += n
            out[rel] = data
    return bid, out
ida, fa = load(a); idb, fb = load(b)
print(f"a: {a} (build id {ida}, {len(fa)} files)\nb: {b} (build id {idb}, {len(fb)} files)")
only_a = sorted(set(fa) - set(fb)); only_b = sorted(set(fb) - set(fa)); both = sorted(set(fa) & set(fb))
same = [f for f in both if fa[f] == fb[f]]; diff = [f for f in both if fa[f] != fb[f]]
print(f"same name: {len(both)}; identical after the build id: {len(same)}; differing: {len(diff)}; only in a: {len(only_a)}; only in b: {len(only_b)}")
def marks(data): return {m.decode(): data.count(m) for m in MARKERS if data.count(m)}
for f in diff: print(f"  differs: {f}: {len(fa[f])} -> {len(fb[f])} bytes; markers a {marks(fa[f])} b {marks(fb[f])}")
for f in only_a: print(f"  only in a: {f}: {len(fa[f])} bytes; markers {marks(fa[f])}")
for f in only_b: print(f"  only in b: {f}: {len(fb[f])} bytes; markers {marks(fb[f])}")
# Renamed by content hash: pair files only in one with files only in the other by name stem.
stem = lambda n: re.sub(r"[-.][0-9a-f]{16}(?=\.)", "", n)
pa = {stem(f): f for f in only_a}; pb = {stem(f): f for f in only_b}
for s in sorted(set(pa) & set(pb)):
    x, y = fa[pa[s]], fb[pb[s]]
    # how much differs: common prefix and suffix
    i = 0
    while i < min(len(x), len(y)) and x[i] == y[i]: i += 1
    j = 0
    while j < min(len(x), len(y)) - i and x[-1 - j] == y[-1 - j]: j += 1
    print(f"  renamed by content: {pa[s]} -> {pb[s]}: {len(x)} -> {len(y)} bytes; first difference at byte {i}; differing span {len(x) - i - j} -> {len(y) - i - j} bytes; markers a {marks(x)} b {marks(y)}")
tot = lambda fs: {m.decode(): sum(d.count(m) for d in fs.values()) for m in MARKERS}
print(f"markers in all of a: {tot(fa)}\nmarkers in all of b: {tot(fb)}")
print(f"per-build keys replaced in both: {keys[0]}")
print("IDENTICAL but for the build id and the per-build keys" if not diff and not only_a and not only_b else "DIFFERENT")
