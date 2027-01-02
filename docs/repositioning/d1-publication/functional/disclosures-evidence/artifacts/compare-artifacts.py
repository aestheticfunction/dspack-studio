"""Is the default artifact of the candidate main's, but for generated ids and names?

Both were built in the same repository directory (main's source, built and copied aside; the candidate's, built and
copied aside), so file paths inside the bundles agree. From the repository's root:

    python3 -I <this file> <main-output-dir> <candidate-output-dir>

A file that differs is put through these, each reported, so that nothing else can hide behind them:
  1. the build id (a directory under _next/static, and text in the pages);
  2. Next's render key, a 21-character id in each prerendered page's flight payload;
  3. the content hashes in chunk file names (and in the pages and the webpack runtime that name them);
  4. for a script only: local variable names, compared by same-but-for-local-names.cjs beside this file.
     webpack writes a chunk's provisional hash, taken before dead code is removed, into its runtime before it is
     minified, and the minifier chooses local names by how often each character occurs in the file.
Exit 1 if any difference remains.
"""
import os
import re
import subprocess
import sys

base, cand = sys.argv[1], sys.argv[2]
LOCAL_NAMES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "same-but-for-local-names.cjs")


def files(root):
    return sorted(os.path.relpath(os.path.join(d, n), root) for d, _, names in os.walk(root) for n in names)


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


def stem(path, bid):
    p = path.replace(bid, "BUILDID")
    m = HASHED.match(p)
    return (m.group(1) + ".<hash>.js", m.group(2)) if m else (p, None)


bf, cf = files(base), files(cand)
bid, cid = build_id(base), build_id(cand)
bmap = {stem(p, bid)[0]: (p, stem(p, bid)[1]) for p in bf}
cmap = {stem(p, cid)[0]: (p, stem(p, cid)[1]) for p in cf}
print(f"main: {len(bf)} files, build id {bid}")
print(f"candidate: {len(cf)} files, build id {cid}")
same_stems = sorted(bmap) == sorted(cmap)
print(f"the same files, once the build id and chunk hashes are set aside: {same_stems}")
if not same_stems:
    print("  only in main:", sorted(set(bmap) - set(cmap)))
    print("  only in candidate:", sorted(set(cmap) - set(bmap)))
renamed = sorted(s for s in bmap if s in cmap and bmap[s][1] and bmap[s][1] != cmap[s][1])
for s in renamed:
    print(f"  renamed: {bmap[s][0]} -> {cmap[s][0]}")
identical, unexplained = 0, 0
for s in sorted(cmap):
    if s not in bmap:
        continue
    a, b = read(base, bmap[s][0]), read(cand, cmap[s][0])
    if a == b:
        identical += 1
        continue
    a, b = a.replace(bid.encode(), b"BUILDID"), b.replace(cid.encode(), b"BUILDID")
    how = "the build id" if a == b else None
    if not how:
        a, b = RENDER_KEY.sub(rb"\1KEY\2", a), RENDER_KEY.sub(rb"\1KEY\2", b)
        how = "the build id and render key" if a == b else None
    if not how:
        for name in renamed:
            a, b = a.replace(bmap[name][1].encode(), b"CHUNKHASH"), b.replace(cmap[name][1].encode(), b"CHUNKHASH")
        how = "the build id, render key and chunk hashes" if a == b else None
    if not how and s.endswith(".js"):
        run = subprocess.run(["node", LOCAL_NAMES, os.path.join(base, bmap[s][0]), os.path.join(cand, cmap[s][0])], capture_output=True, text=True)
        print("    " + run.stdout.strip().replace("\n", "\n    "))
        how = "local variable names" if run.returncode == 0 else None
    print(f"  differs: {s}: " + (f"only in {how}" if how else "IN MORE THAN GENERATED IDS AND NAMES"))
    unexplained += not how
print(f"byte-identical: {identical}")
print(f"differences not explained: {unexplained}")
sys.exit(1 if (not same_stems or unexplained) else 0)
