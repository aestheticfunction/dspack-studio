"""L-2 (adapted from a6-3b-evidence/isolation/explain-chunks.py): for each chunk that differs between the base's and the
head's artifact, say whether it is equal once every content hash (16 hex characters, as in chunk names) and the build id
are replaced by a placeholder, i.e. whether it differs only by naming other chunks whose content changed. For the rest,
say whether it carries L-2's sentence, and its size on each side. Then count L-2's sentence in every file of each side.

    python3 -I explain-chunks.py <base-dir> <head-dir>
"""
import os, re, sys
base, head = sys.argv[1], sys.argv[2]
MARK = b"or block information changed while it was being checked"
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
read = lambda d, p: open(os.path.join(d, p), "rb").read()
for k in sorted(set(B) & set(H)):
    x, y = read(base, B[k]), read(head, H[k])
    if x == y: continue
    nx = HEX.sub(b"<h>", x.replace(bb.encode(), b"<id>")); ny = HEX.sub(b"<h>", y.replace(hb.encode(), b"<id>"))
    if nx == ny:
        print(f"{k}: equal once content hashes and the build id are placeholders")
        continue
    print(f"{k}: differs in content; {len(x)} -> {len(y)} bytes; L-2 sentence base {x.count(MARK)} head {y.count(MARK)}")
for k in sorted(set(B) - set(H)):
    print(f"only in base: {k} ({len(read(base, B[k]))} bytes); L-2 sentence {read(base, B[k]).count(MARK)}")
for k in sorted(set(H) - set(B)):
    print(f"only in head: {k} ({len(read(head, H[k]))} bytes); L-2 sentence {read(head, H[k]).count(MARK)}")
for label, d, m in (("base", base, B), ("head", head, H)):
    hits = {p: read(d, p).count(MARK) for p in m.values() if read(d, p).count(MARK)}
    print(f"{label}: {len(m)} files; files carrying L-2's sentence: {len(hits)} {hits}")
