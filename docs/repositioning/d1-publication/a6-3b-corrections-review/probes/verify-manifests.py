#!/usr/bin/env python3
"""Verify every SHA256SUMS manifest under a tree (a clean extract). Usage: verify-manifests.py <root>

Paths in a manifest are resolved against the manifest's own directory; nine older review manifests
(in an `evidence/` folder) list paths relative to the review's directory, one level up, so a manifest
none of whose paths resolve against its own directory is resolved against its parent, and marked so."""
import hashlib, os, sys
root = sys.argv[1]
total = full = 0
for d, _, files in sorted(os.walk(root)):
    if "SHA256SUMS" not in files: continue
    total += 1
    lines = [l.rstrip("\n").split(None, 1) for l in open(os.path.join(d, "SHA256SUMS"), encoding="utf-8") if l.strip()]
    base = d
    if not any(os.path.isfile(os.path.join(d, n.lstrip("*").strip())) for _, n in lines): base = os.path.dirname(d)
    ok = bad = missing = 0
    problems = []
    if True:
        for digest, name in lines:
            name = name.lstrip("*").strip()
            p = os.path.join(base, name)
            if not os.path.isfile(p):
                missing += 1; problems.append(f"MISSING {name}"); continue
            h = hashlib.sha256(open(p, "rb").read()).hexdigest()
            if h == digest: ok += 1
            else: bad += 1; problems.append(f"MISMATCH {name}")
    n = ok + bad + missing
    if bad == 0 and missing == 0: full += 1
    print(f"{ok}/{n} {'OK ' if ok == n else 'NOT'} {os.path.relpath(d, root)}{' (paths relative to its parent)' if base != d else ''}")
    for p in problems: print(f"    {p}")
print(f"manifests: {total}; verifying in full: {full}")
