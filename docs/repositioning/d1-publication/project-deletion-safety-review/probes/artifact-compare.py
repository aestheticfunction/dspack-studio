#!/usr/bin/env python3
"""Review: two builds of one artifact compared file by file. Usage: artifact-compare.py <dir at main> <dir at head>
Files are paired by path, and where a path carries a content hash or a build id, by the path with that taken out.
For each pair that differs: how many bytes differ once the build's own values (the build id, hashed file names) are
made the same, and for a script, the differing stretches."""
import hashlib, os, re, sys, difflib
a, b = sys.argv[1], sys.argv[2]
def files(root):
    out = {}
    for d, _, names in os.walk(root):
        for n in names:
            p = os.path.join(d, n); out[os.path.relpath(p, root)] = open(p, 'rb').read()
    return out
A, B = files(a), files(b)
def build_id(fs):
    for p in fs:
        m = re.match(r'_next/static/([^/]+)/_buildManifest\.js$', p)
        if m: return m.group(1)
ida, idb = build_id(A), build_id(B)
key = lambda p, i: re.sub(r'([-.])[0-9a-f]{16}(\.(?:js|css))$', r'\1HASH\2', p.replace(i, 'BUILDID') if i else p)
KA, KB = {key(p, ida): p for p in A}, {key(p, idb): p for p in B}
print(f"files: {len(A)} and {len(B)}; build ids {ida} and {idb}")
only_a, only_b = sorted(set(KA) - set(KB)), sorted(set(KB) - set(KA))
print(f"paths only at main: {only_a or 'none'}\npaths only at the head: {only_b or 'none'}")
# Every hashed name and build id of either build, made one, so that a file that only names another does not count as changed.
names = {}
for k in set(KA) & set(KB):
    na, nb = os.path.basename(KA[k]), os.path.basename(KB[k])
    if na != nb: names[na], names[nb] = os.path.basename(k), os.path.basename(k)
def norm(data, i):
    t = data.decode('utf-8', 'replace')
    if i: t = t.replace(i, 'BUILDID')
    for n, to in names.items():
        t = t.replace(n, to); t = t.replace(n.rsplit('.', 1)[0].split('-', 1)[-1] if '-' in n else n, 'HASH') if False else t
    # bare hashes, as the runtime's chunk table holds them
    for n in names:
        m = re.search(r'[0-9a-f]{16}', n)
        if m: t = t.replace(m.group(0), 'HASH')
    t = re.sub(r'"generatedAt":"\d{4}-\d\d-\d\dT[\d:.]+Z"', '"generatedAt":"TIME"', t)  # demo-assets stamps each build
    return t
KEYWORDS = set("if in do for let var new try NaN".split())  # reserved words of three letters or fewer; "of", "as", "get" and "set" can be local names
def shape(tokens):
    """The token sequence with the minifier's own names (one to three characters, not a property after a dot, not a keyword) made one."""
    out = []
    for i, t in enumerate(tokens):
        if re.fullmatch(r'[A-Za-z_$][\w$]{0,2}', t) and t not in KEYWORDS and (i == 0 or tokens[i - 1] != '.'): out.append('\u03b9')
        else: out.append(t)
    return out
def chars(x, y):
    """The stretches of two strings that differ, shortly."""
    sm = difflib.SequenceMatcher(None, x, y, autojunk=False)
    return '; '.join(f"-{x[i1:i2][:40]!r} +{y[j1:j2][:40]!r}" for tag, i1, i2, j1, j2 in sm.get_opcodes() if tag != 'equal')[:400]
same = named = differ = 0
report = []
for k in sorted(set(KA) & set(KB)):
    da, db = A[KA[k]], B[KB[k]]
    if da == db and KA[k] == KB[k]: same += 1; continue
    ta, tb = norm(da, ida), norm(db, idb)
    if ta == tb: named += 1; report.append(f"  per-build values only: {KA[k]}" + ('' if KA[k] == KB[k] else f" -> {KB[k]}") + f" ({len(da)} and {len(db)} bytes)"); continue
    differ += 1
    report.append(f"  DIFFERS: {KA[k]} -> {KB[k]} ({len(da)} and {len(db)} bytes)")
    if k.endswith('.js') or k.endswith('.html') or k.endswith('.txt') or k.endswith('.css'):
        tok = lambda t: re.findall(r'[A-Za-z_$][\w$]*|\d+(?:\.\d+)?|"(?:[^"\\]|\\.)*"|\.\.\.|\S', t)
        xa, xb = tok(ta), tok(tb)
        if len(xa) == len(xb) and all(x == y or (len(x) > 40 and len(y) > 40) or re.fullmatch(r'[A-Za-z_$][\w$]{0,2}', x) for x, y in zip(xa, xb)):
            # Same length token for token: say what kind each differing token is.
            ids = sum(1 for x, y in zip(xa, xb) if x != y and len(x) <= 3)
            longs = [(x, y) for x, y in zip(xa, xb) if x != y and len(x) > 40]
            report.append(f"     the same {len(xa)} tokens in the same order; {ids} differ as a short local name only (the minifier's letters given out differently); {len(longs)} long strings differ:")
            for x, y in longs: report.append(f"       in a string of {len(x)} and {len(y)} characters: {chars(x, y)}")
            if shape(xa) == shape(xb): report.append("     with the short local names made one, the two are the same program")
            continue
        sa, sb = shape(xa), shape(xb)
        sm = difflib.SequenceMatcher(None, sa, sb, autojunk=False)
        ops = [o for o in sm.get_opcodes() if o[0] != 'equal']
        out = sum(o[2] - o[1] for o in ops); inn = sum(o[4] - o[3] for o in ops)
        report.append(f"     tokens: {len(xa)} and {len(xb)}. With the minifier's short local names made one: {len(ops)} differing stretches, {out} tokens out and {inn} in, between tokens {ops[0][1]} and {ops[-1][2]} of main's {len(xa)}")
        for tag, i1, i2, j1, j2 in ops:
            report.append(f"     @{i1} after …{''.join(xa[max(0, i1 - 14):i1])[-90:]!r}")
            report.append(f"         out: {' '.join(xa[i1:i2])[:700]!r}")
            report.append(f"         in:  {' '.join(xb[j1:j2])[:2400]!r}")
        # Where the differing stretches lie: the nearest test ids before the first and after the last.
        near = lambda toks, i, step: next((t for t in (toks[i::step] if step > 0 else toks[i::-1]) if t.startswith('"') and ('project' in t or 'data-testid' in t or '-' in t and len(t) > 12)), None)
        report.append(f"     nearest marking strings before the first stretch: {[t for t in xa[max(0, ops[0][1] - 1200):ops[0][1]] if t.startswith(chr(34)) and len(t) > 14][-6:]}")
        report.append(f"     nearest marking strings after the last stretch: {[t for t in xa[ops[-1][2]:ops[-1][2] + 1200] if t.startswith(chr(34)) and len(t) > 14][:6]}")
print(f"identical byte for byte, same path: {same}; differing in per-build values only: {named}; differing otherwise: {differ}")
print('\n'.join(report))
