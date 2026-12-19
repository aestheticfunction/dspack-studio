"""A6.3b: for each chunk that differs between main's and the head's experimental (or local-only) artifact, say whether
it is equal once every content hash (16 hex characters, as in chunk names) and the build id are replaced by a
placeholder, i.e. whether it differs only by naming other chunks whose content changed. For the rest, say whether it
carries A6.3b's or A6.2's words, and its size on each side.

    python3 -I explain.py <main-dir> <head-dir>
"""
import os, re, sys
base, head = sys.argv[1], sys.argv[2]
def files(d):
    out = {}
    for r, _, fs in os.walk(d):
        for f in fs:
            p = os.path.relpath(os.path.join(r, f), d)
            out[re.sub(r"\.[0-9a-f]{16}\.js$", ".<hash>.js", re.sub(r"webpack-[0-9a-f]{16}", "webpack.<hash>", p))] = p
    return out
def bid(d):
    s = os.listdir(os.path.join(d, "_next/static"))
    return [x for x in s if x not in ("chunks", "css", "media")][0]
B, H = files(base), files(head)
bb, hb = bid(base), bid(head)
HEX = re.compile(rb"[0-9a-f]{16}")
A63B = [b"save-copy-dialog", b"what-arrived", b"restore-rows", b"composer.experimental.restore.", b"Restored copy"]
A62 = [b"sha256:json-stringify/1", b"previousBasesIncomplete", b"composerProjectExport"]
for k in sorted(set(B) & set(H)):
    x = open(os.path.join(base, B[k]), "rb").read(); y = open(os.path.join(head, H[k]), "rb").read()
    if x == y: continue
    nx = HEX.sub(b"<h>", x.replace(bb.encode(), b"<id>")); ny = HEX.sub(b"<h>", y.replace(hb.encode(), b"<id>"))
    if nx == ny:
        print(f"{k}: equal once content hashes and the build id are placeholders")
        continue
    tag = lambda s, ms: [m.decode() for m in ms if m in s]
    print(f"{k}: differs in content; {len(x)} -> {len(y)} bytes; A6.3b words main {tag(x, A63B)} head {tag(y, A63B)}; A6.2 words main {tag(x, A62)} head {tag(y, A62)}")
for k in sorted(set(B) - set(H)):
    x = open(os.path.join(base, B[k]), "rb").read()
    print(f"only in main: {k} ({len(x)} bytes); A6.2 words {[m.decode() for m in A62 if m in x]}")
for k in sorted(set(H) - set(B)):
    y = open(os.path.join(head, H[k]), "rb").read()
    print(f"only in head: {k} ({len(y)} bytes); A6.3b words {[m.decode() for m in A63B if m in y]}; A6.2 words {[m.decode() for m in A62 if m in y]}")

# For a chunk of equal length on both sides: every run of differing bytes, with the tokens around it.
print("\nequal-length chunks that differ: the tokens that differ")
TOK = re.compile(rb"[A-Za-z0-9_$\-]+")
for k in sorted(set(B) & set(H)):
    x = open(os.path.join(base, B[k]), "rb").read(); y = open(os.path.join(head, H[k]), "rb").read()
    if x == y or len(x) != len(y): continue
    tx, ty = TOK.findall(x), TOK.findall(y)
    pairs = sorted({(a.decode(), b.decode()) for a, b in zip(tx, ty) if a != b}) if len(tx) == len(ty) else None
    print(f"{k}: tokens {len(tx)} and {len(ty)}; " + (f"pairs that differ: {pairs}" if pairs is not None else "token counts differ"))
