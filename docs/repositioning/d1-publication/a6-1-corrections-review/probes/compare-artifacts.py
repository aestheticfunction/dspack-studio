#!/usr/bin/env python3
"""A6.1 review: compare two default (deploy) artifacts file by file. Usage: compare-artifacts.py <main out> <candidate out>"""
import hashlib, os, re, sys
a, b = sys.argv[1], sys.argv[2]
def files(root):
    out = {}
    for d, _, fs in os.walk(root):
        for f in fs:
            p = os.path.join(d, f); out[os.path.relpath(p, root)] = open(p, 'rb').read()
    return out
def build_id(fs):
    ids = {p.split('/')[2] for p in fs if p.startswith('_next/static/') and p.endswith('_buildManifest.js')}
    assert len(ids) == 1, ids; return ids.pop()
A, B = files(a), files(b)
ia, ib = build_id(A), build_id(B)
norm = lambda p, i: p.replace(i, '<BUILD_ID>')
NA = {norm(p, ia): v for p, v in A.items()}; NB = {norm(p, ib): v for p, v in B.items()}
print(f'main: {len(A)} files, build id {ia}'); print(f'candidate: {len(B)} files, build id {ib}')
print('same paths after normalising the build id directory:', sorted(NA) == sorted(NB))
same = [p for p in NA if p in NB and NA[p] == NB[p]]; diff = [p for p in NA if p in NB and NA[p] != NB[p]]
print(f'byte-identical: {len(same)}; differing: {len(diff)}')
for p in sorted(diff):
    x = NA[p].decode().replace(ia, '<BUILD_ID>'); y = NB[p].decode().replace(ib, '<BUILD_ID>')
    print(f'  {p}: equal after normalising the build id: {x == y}')
    if x != y:
        # what else differs: show each differing token run
        import difflib
        ta = re.split(r'(["\\,:{}\[\]<> ])', x); tb = re.split(r'(["\\,:{}\[\]<> ])', y)
        sm = difflib.SequenceMatcher(None, ta, tb, autojunk=False)
        seen = set()
        for op, i1, i2, j1, j2 in sm.get_opcodes():
            if op != 'equal':
                k = (''.join(ta[i1:i2])[:80], ''.join(tb[j1:j2])[:80])
                if k not in seen: seen.add(k); print(f'      main {k[0]!r}  ->  candidate {k[1]!r}')
print('webpack runtime (main):', [p for p in A if re.search(r'chunks/webpack-', p)])
print('webpack runtime (candidate):', [p for p in B if re.search(r'chunks/webpack-', p)])
for needle in ['addProjectEntry', 'did not read back as written', 'can’t be told', 'Finalized · not approved', 'kept as stored', 'finalOnly', 'approvalsUnread', 'not approved on this device', 'composer.experimental.workspace', 'Save project', 'Restore project', 'restore-journal', 'project-registry']:
    n = sum(1 for v in B.values() if needle.encode() in v)
    m = sum(1 for v in A.values() if needle.encode() in v)
    print(f"files containing {needle!r}: candidate {n}, main {m}")
h = hashlib.sha256()
for p in sorted(same): h.update(p.encode()); h.update(NA[p])
print('digest of the byte-identical set:', h.hexdigest()[:16])
