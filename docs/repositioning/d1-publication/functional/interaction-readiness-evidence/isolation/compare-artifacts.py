"""Copied unchanged in substance from a6-3b-evidence/isolation (A6.2's tool): compare a build output of main with the same output of the candidate head.

Both were built in the same repository directory (main checked out, built and the
output copied aside; the candidate checked out and built), so file paths inside
the bundles agree. Usage, from anywhere:

    python3 -I compare-artifacts.py <label> <main-output-dir> <candidate-output-dir>

Three per-build values are normalised, each reported separately so that nothing
else can hide behind them:

1. the build id (a directory under _next/static and text in the pages);
2. Next's per-build render key, a 21-character id in each prerendered page's
   flight payload (["$","$1","<key>", plain in index.txt, escaped in the HTML);
3. only where a chunk's name differs: the "generatedAt" timestamp that
   scripts/demo-assets.mjs writes into the generated catalog reports at build
   time, and the content-hash names of chunks that carry it (and the webpack
   runtime that maps chunk ids to those hashes). The experimental and local
   builds bundle those reports; the default build does not.

A chunk is paired with its counterpart by its name before the hash (373.<h>.js,
webpack-<h>.js). The script exits 1 if any difference remains unexplained.
"""
import os
import re
import sys

label, base, cand = sys.argv[1], sys.argv[2], sys.argv[3]


def files(root):
    out = []
    for d, _, names in os.walk(root):
        for n in names:
            out.append(os.path.relpath(os.path.join(d, n), root))
    return sorted(out)


def build_id(root):
    static = os.path.join(root, "_next", "static")
    ids = [d for d in os.listdir(static) if os.path.isfile(os.path.join(static, d, "_buildManifest.js"))]
    assert len(ids) == 1, ids
    return ids[0]


def read(root, path):
    with open(os.path.join(root, path), "rb") as f:
        return f.read()


HASHED = re.compile(r"^(_next/static/chunks/(?:.*/)?(?:[0-9]+|webpack))[.-]([0-9a-f]{16})\.js$")
RENDER_KEY = re.compile(rb'(\[\\?"\$\\?",\\?"\$1\\?",\\?")[A-Za-z0-9_-]{21}(\\?")')
GENERATED_AT = re.compile(rb'"generatedAt":"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z"')


def stem(path, bid):
    p = path.replace(bid, "BUILDID")
    m = HASHED.match(p)
    return (m.group(1) + ".<hash>.js", m.group(2)) if m else (p, None)


bf, cf = files(base), files(cand)
bid, cid = build_id(base), build_id(cand)
bmap = {stem(p, bid)[0]: (p, stem(p, bid)[1]) for p in bf}
cmap = {stem(p, cid)[0]: (p, stem(p, cid)[1]) for p in cf}
print(f"[{label}]")
print(f"main: {len(bf)} files, build id {bid}")
print(f"candidate: {len(cf)} files, build id {cid}")
same_exact = sorted(p.replace(bid, "BUILDID") for p in bf) == sorted(p.replace(cid, "BUILDID") for p in cf)
same_stems = sorted(bmap) == sorted(cmap)
print(f"same paths after normalising the build id directory: {same_exact}")
renamed = sorted(s for s in bmap if s in cmap and bmap[s][1] and bmap[s][1] != cmap[s][1])
if not same_exact:
    print(f"same paths once content-hashed chunk names are paired by stem: {same_stems}")
    for s in renamed:
        print(f"  renamed: {bmap[s][0]} -> {cmap[s][0]}")
    if not same_stems:
        print("  only in main:", sorted(set(bmap) - set(cmap)))
        print("  only in candidate:", sorted(set(cmap) - set(bmap)))
hash_pairs = [(bmap[s][1].encode(), cmap[s][1].encode()) for s in renamed]
identical, differing, unexplained = 0, [], 0
for s in sorted(cmap):
    if s not in bmap:
        continue
    a, b = read(base, bmap[s][0]), read(cand, cmap[s][0])
    if a == b:
        identical += 1
        continue
    a1, b1 = a.replace(bid.encode(), b"BUILDID"), b.replace(cid.encode(), b"BUILDID")
    a2, b2 = RENDER_KEY.sub(rb"\1KEY\2", a1), RENDER_KEY.sub(rb"\1KEY\2", b1)
    a3, b3 = GENERATED_AT.sub(b'"generatedAt":"T"', a2), GENERATED_AT.sub(b'"generatedAt":"T"', b2)
    for x, y in hash_pairs:
        a3, b3 = a3.replace(x, b"CHUNKHASH"), b3.replace(y, b"CHUNKHASH")
    steps = [a1 == b1, a2 == b2, a3 == b3]
    differing.append((s, steps))
    unexplained += not steps[-1]
print(f"byte-identical: {identical}; differing: {len(differing)}")
for s, (by_id, by_key, by_gen) in differing:
    print(f"  {s}: equal after normalising the build id: {by_id}; and the render key: {by_key}; and generatedAt with chunk hashes: {by_gen}")
runtime = lambda fl: sorted(p for p in fl if re.search(r"_next/static/chunks/webpack-[0-9a-f]+\.js$", p))
print(f"webpack runtime: main {runtime(bf)}; candidate {runtime(cf)}")
print(f"differences not explained by these per-build values: {unexplained}")
sys.exit(1 if (not same_stems or unexplained) else 0)
