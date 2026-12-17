#!/usr/bin/env python3
"""A6.3a independent review: compare two built artifacts file by file (the review's own script, not the record's).
Files whose names carry the build id are matched after replacing each tree's own build id; contents are compared raw,
then with each tree's build id and Next's per-build values normalised. Usage: compare-artifacts.py <a> <b>"""
import hashlib, os, re, sys
a, b = sys.argv[1], sys.argv[2]
def build_id(root):
    d = os.path.join(root, "_next/static")
    ids = [x for x in os.listdir(d) if os.path.isfile(os.path.join(d, x, "_buildManifest.js"))]
    return ids[0] if len(ids) == 1 else None
def files(root, bid):
    out = {}
    for dp, _, fs in os.walk(root):
        for f in fs:
            p = os.path.join(dp, f)
            out[os.path.relpath(p, root).replace(bid, "<BUILD>")] = p
    return out
ia, ib = build_id(a), build_id(b)
fa, fb = files(a, ia), files(b, ib)
print(f"build ids: {ia} | {ib}")
print(f"files: {len(fa)} | {len(fb)}; only in a: {sorted(set(fa)-set(fb))}; only in b: {sorted(set(fb)-set(fa))}")
def norm(data, bid):
    s = data.replace(bid.encode(), b"<BUILD>")
    s = re.sub(rb'"b":"[A-Za-z0-9_-]+"', b'"b":"<B>"', s)          # Next's build id in the flight payload
    s = re.sub(rb'\\"b\\":\\"[A-Za-z0-9_-]+\\"', b'\\"b\\":\\"<B>\\"', s)
    s = re.sub(rb'dpl=[A-Za-z0-9_-]+', b'dpl=<D>', s)
    s = re.sub(rb'"generatedAt":"[^"]+"', b'"generatedAt":"<T>"', s)
    s = re.sub(rb'generatedAt:"[^"]+"', b'generatedAt:"<T>"', s)
    s = re.sub(rb'20\d\d-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z', b'<TS>', s)
    return s
same = normed = 0
differ = []
for k in sorted(set(fa) & set(fb)):
    da, db = open(fa[k], "rb").read(), open(fb[k], "rb").read()
    if da == db: same += 1
    elif norm(da, ia) == norm(db, ib): normed += 1; print(f"  equal after per-build normalisation: {k}")
    else: differ.append(k); print(f"  DIFFERS: {k} ({len(da)} | {len(db)} bytes)")
print(f"byte-identical: {same}; equal after normalisation: {normed}; differing: {len(differ)}")
sys.exit(1 if differ or set(fa) ^ set(fb) else 0)
