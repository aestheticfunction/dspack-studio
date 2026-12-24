#!/usr/bin/env python3
"""Review: every SHA256SUMS manifest in a clean extract of a commit, each verified in full. Usage: verify-manifests.py <extract dir>"""
import hashlib, os, sys
root = sys.argv[1]
full = part = files = 0
for d, _, names in sorted(os.walk(root)):
    if 'SHA256SUMS' not in names: continue
    ok = bad = missing = 0
    # Paths are by the manifest's own directory, or, in some earlier reviews, by its parent or the repository's root.
    lines = [l.rstrip('\n').split(None, 1) for l in open(os.path.join(d, 'SHA256SUMS'), encoding='utf-8') if l.strip()]
    base = max([d, os.path.dirname(d), root], key=lambda b: sum(os.path.isfile(os.path.join(b, n.lstrip('*'))) for _, n in lines))
    for line in open(os.path.join(d, 'SHA256SUMS'), encoding='utf-8'):
        line = line.rstrip('\n')
        if not line.strip(): continue
        want, name = line.split(None, 1); name = name.lstrip('*')
        p = os.path.join(base, name)
        if not os.path.isfile(p): missing += 1; continue
        if hashlib.sha256(open(p, 'rb').read()).hexdigest() == want: ok += 1
        else: bad += 1
    n = ok + bad + missing; files += ok
    if bad or missing: part += 1
    else: full += 1
    print(f"{'FULL' if not (bad or missing) else 'PART'} {ok:4d} of {n:4d}  {os.path.relpath(d, root)}" + ('' if base == d else f'   [paths by {os.path.relpath(base, root)}]') + (f"   (differ {bad}, absent {missing})" if bad or missing else ''))
print(f"manifests: {full + part}; verifying in full: {full}; not in full: {part}; files verified: {files}")
