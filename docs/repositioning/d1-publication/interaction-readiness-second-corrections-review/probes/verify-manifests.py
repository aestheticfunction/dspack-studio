#!/usr/bin/env python3
"""Interaction-readiness second corrections review (the L-2 review's script, unchanged but for this line): verify every SHA256SUMS manifest of a tree. Usage: verify-manifests.py <extracted tree>
Each manifest's paths are tried relative to its own directory and, where none resolves there, to its parent
(earlier reviews keep their manifest in evidence/ with paths relative to the review directory)."""
import hashlib, pathlib, sys
root = pathlib.Path(sys.argv[1])
full = total = 0
for m in sorted(root.rglob("SHA256SUMS")):
    entries = [(l.split(None, 1)[0], l.split(None, 1)[1].lstrip("*").strip()) for l in m.read_text().splitlines() if l.strip()]
    best = None
    for base in (m.parent, m.parent.parent):
        ok, bad = 0, []
        for h, p in entries:
            f = base / p
            if not f.is_file(): bad.append(f"{p}: absent")
            elif hashlib.sha256(f.read_bytes()).hexdigest() != h: bad.append(f"{p}: DIFFERENT")
            else: ok += 1
        if best is None or ok > best[0]: best = (ok, bad, base)
    ok, bad, base = best
    total += 1; full += not bad
    rel = "its own directory" if base == m.parent else "its parent directory"
    print(f"{m.parent.relative_to(root)}: {ok} of {len(entries)} {'OK' if not bad else 'NOT ALL OK'} (paths relative to {rel})")
    for b in bad: print(f"      {b}")
print(f"\nmanifests: {total}; verifying in full: {full}")
