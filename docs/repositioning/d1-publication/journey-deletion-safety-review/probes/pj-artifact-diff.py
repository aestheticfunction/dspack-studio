#!/usr/bin/env python3
"""Review: for two artifacts, pair every file that is not byte-identical by its name with the hash taken out, and show
what differs between each pair: the differing stretches, with the hashes and build identifiers of either build replaced by
placeholders first, so that what is left is what is not a per-build value. Usage: pj-artifact-diff.py <dir A> <dir B>"""
import difflib, hashlib, os, re, sys
a, b = sys.argv[1:3]
def files(d):
    return {os.path.relpath(os.path.join(r, f), d): open(os.path.join(r, f), "rb").read() for r, _, fs in os.walk(d) for f in fs}
A, B = files(a), files(b)
stem = lambda k: re.sub(r"[.-][0-9a-f]{16}(?=\.js)", "", re.sub(r"static/[A-Za-z0-9_-]{21}/", "static/<build>/", k))
ids = lambda F: {m for k in F for m in re.findall(r"[0-9a-f]{16}(?=\.js)", k)} | {m for k in F for m in re.findall(r"static/([A-Za-z0-9_-]{21})/", k)}
def norm(data, own):
    s = data.decode("utf-8", "replace")
    for i in sorted(own, key=len, reverse=True): s = s.replace(i, "<ID>")
    return s
ia, ib = ids(A), ids(B)
SA, SB = {stem(k): k for k in A}, {stem(k): k for k in B}
ident = named = 0
for s in sorted(SA):
    if s not in SB: print(f"UNPAIRED {SA[s]}"); continue
    if A[SA[s]] == B[SB[s]]: ident += 1; continue
    na, nb = norm(A[SA[s]], ia), norm(B[SB[s]], ib)
    if na == nb: named += 1; print(f"per-build names only: {s}"); continue
    sm = difflib.SequenceMatcher(None, na, nb, autojunk=False) if len(na) < 20000 else None
    if sm:
        ops = [o for o in sm.get_opcodes() if o[0] != "equal"]
        print(f"DIFFERS beyond names: {s}: {len(ops)} stretch(es)")
        for tag, i1, i2, j1, j2 in ops[:6]: print(f"    {tag}: {na[max(0,i1-30):i2+30]!r} -> {nb[max(0,j1-30):j2+30]!r}")
    else:
        # large chunk: compare by webpack module
        split = lambda t: re.split(r"(?<=[,{])(\d{3,6}):(?=\(|function)", t)
        pa, pb = split(na), split(nb)
        ma, mb = dict(zip(pa[1::2], pa[2::2])), dict(zip(pb[1::2], pb[2::2]))
        changed = [m for m in ma if m in mb and ma[m] != mb[m]]
        print(f"DIFFERS beyond names: {s}: {len(na)} and {len(nb)} chars; modules {len(ma)} and {len(mb)}; modules whose text differs: {len(changed)} ({', '.join(changed)}); modules only in one: {sorted(set(ma) ^ set(mb))}")
        for m in changed: print(f"    module {m}: {len(ma[m])} -> {len(mb[m])} chars; holds 'preview-flows': {'preview-flows' in mb[m]}")
print(f"paired by name: byte-identical {ident}; identical once per-build names are replaced {named}")
