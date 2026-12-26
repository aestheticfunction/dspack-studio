#!/usr/bin/env python3
"""Review: two built artifacts compared file by file. Usage: pj-artifacts.py <dir A> <dir B> <label>"""
import hashlib, os, re, sys
a, b, label = sys.argv[1:4]
def files(d):
    out = {}
    for r, _, fs in os.walk(d):
        for f in fs:
            p = os.path.join(r, f); out[os.path.relpath(p, d)] = hashlib.sha256(open(p, "rb").read()).hexdigest()
    return out
A, B = files(a), files(b)
same = sorted(k for k in A if B.get(k) == A[k])
onlyA, onlyB = sorted(set(A) - set(B)), sorted(set(B) - set(A))
diff = sorted(k for k in A if k in B and B[k] != A[k])
print(f"{label}: files {len(A)} and {len(B)}; byte-identical under the same name {len(same)}; same name, different content {len(diff)}; only in the first {len(onlyA)}; only in the second {len(onlyB)}")
for k in diff: print(f"  differs: {k} ({os.path.getsize(os.path.join(a,k))} and {os.path.getsize(os.path.join(b,k))} bytes)")
for k in onlyA: print(f"  only in the first:  {k} ({os.path.getsize(os.path.join(a,k))} bytes)")
for k in onlyB: print(f"  only in the second: {k} ({os.path.getsize(os.path.join(b,k))} bytes)")
# Which files hold the journey delete and the question's markers
for name, d, F in (("first", a, A), ("second", b, B)):
    for marker in ("flow-delete-confirm-", "flow-keep-", "flow-delete-"):
        holders = [k for k in F if k.endswith(".js") and marker.encode() in open(os.path.join(d, k), "rb").read()]
        print(f"  {name}: '{marker}' in {len(holders)} file(s): {', '.join(holders)}")
