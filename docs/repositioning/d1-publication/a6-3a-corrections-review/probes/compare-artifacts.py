#!/usr/bin/env python3
"""Compare two static exports file by file. Reports identical files, and for differing files whether the difference
is only Next's per-build values (the build id and values derived from it)."""
import hashlib, os, re, sys
a, b = sys.argv[1], sys.argv[2]
def files(r): return sorted(os.path.relpath(os.path.join(d, f), r) for d, _, fs in os.walk(r) for f in fs)
def build_id(r):
    d = os.path.join(r, '_next'); 
    ids = [x for x in os.listdir(d) if x not in ('static',)] if os.path.isdir(d) else []
    s = os.path.join(r, '_next', 'static'); ids += [x for x in os.listdir(s) if x not in ('chunks', 'css', 'media')] if os.path.isdir(s) else []
    return ids
ia, ib = build_id(a), build_id(b)
norm = lambda p, ids: re.sub('|'.join(map(re.escape, ids)) or r'$^', 'BUILDID', p)
fa = {norm(p, ia): p for p in files(a)}; fb = {norm(p, ib): p for p in files(b)}
print(f'{a}: {len(fa)} files, build id {ia}\n{b}: {len(fb)} files, build id {ib}')
only_a = sorted(set(fa) - set(fb)); only_b = sorted(set(fb) - set(fa))
same = diff_build = diff_other = 0; others = []
for k in sorted(set(fa) & set(fb)):
    da = open(os.path.join(a, fa[k]), 'rb').read(); db = open(os.path.join(b, fb[k]), 'rb').read()
    if da == db: same += 1; continue
    ta, tb = da.decode('utf-8', 'replace'), db.decode('utf-8', 'replace')
    for i in ia: ta = ta.replace(i, 'BUILDID')
    for i in ib: tb = tb.replace(i, 'BUILDID')
    # Next's per-build render key in exported HTML/RSC payloads: a short random token after "b":" or in data-dgst-like fields
    ra = re.sub(r'"b":"[A-Za-z0-9_-]{6,30}"', '"b":"KEY"', ta); rb = re.sub(r'"b":"[A-Za-z0-9_-]{6,30}"', '"b":"KEY"', tb)
    ra = re.sub(r'\\"b\\":\\"[A-Za-z0-9_-]{6,30}\\"', 'KEY', ra); rb = re.sub(r'\\"b\\":\\"[A-Za-z0-9_-]{6,30}\\"', 'KEY', rb)
    if ra == rb: diff_build += 1; print(f'  per-build values only: {k}')
    else: diff_other += 1; others.append(k); print(f'  DIFFERS: {k} ({len(da)} vs {len(db)} bytes)')
print(f'identical: {same}; differing only in per-build values: {diff_build}; differing otherwise: {diff_other}; only in first: {only_a}; only in second: {only_b}')
