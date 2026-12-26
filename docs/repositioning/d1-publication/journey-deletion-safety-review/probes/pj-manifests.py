#!/usr/bin/env python3
"""Review: every SHA256SUMS in a clean extract, verified. A manifest's paths are taken from its own directory, or from the
directory above it where that is how it was written (some older reviews list ./REVIEW.md beside ./evidence/...).
Usage: pj-manifests.py <extract root>"""
import hashlib, os, sys
root = sys.argv[1]
def sha(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""): h.update(b)
    return h.hexdigest()
found = full = 0
for d, _, files in sorted(os.walk(root)):
    if "SHA256SUMS" not in files: continue
    lines = [l.rstrip("\n") for l in open(os.path.join(d, "SHA256SUMS")) if l.strip()]
    entries = [(l.split(None, 1)[0], l.split(None, 1)[1].lstrip("*")) for l in lines]
    best = None
    for base in (d, os.path.dirname(d)):
        ok = sum(1 for want, rel in entries if os.path.isfile(os.path.join(base, rel)) and sha(os.path.join(base, rel)) == want)
        if best is None or ok > best[0]: best = (ok, base)
    found += 1; full += best[0] == len(entries)
    print(f"{best[0]}/{len(entries)}{'' if best[0] == len(entries) else '  NOT IN FULL'}  {os.path.relpath(d, root)}/SHA256SUMS{'' if best[1] == d else '  (paths from the directory above)'}")
print(f"manifests {found}, verified in full {full}")
