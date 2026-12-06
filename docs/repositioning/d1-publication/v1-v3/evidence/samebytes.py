# Usage, from the repository root, with two default builds exported (e.g. main's and this commit's apps/composer/out):
#   python3 docs/repositioning/d1-publication/v1-v3/evidence/samebytes.py <out-a> <out-b>
# Compare two Next static exports byte for byte, with each one's random build id replaced by a placeholder.
import os, sys
def load(root):
    static = os.path.join(root, "_next", "static")
    bid = [d for d in os.listdir(static) if d not in ("chunks", "css", "media")]
    assert len(bid) == 1, bid
    bid = bid[0]
    out = {}
    for dp, _, fs in os.walk(root):
        for f in fs:
            p = os.path.join(dp, f)
            rel = os.path.relpath(p, root).replace(bid, "BUILDID")
            out[rel] = open(p, "rb").read().replace(bid.encode(), b"BUILDID")
    return bid, out
ba, a = load(sys.argv[1]); bb, b = load(sys.argv[2])
only = sorted(set(a) ^ set(b)); diff = sorted(k for k in set(a) & set(b) if a[k] != b[k])
print(f"build ids {ba} / {bb}; files {len(a)} / {len(b)}; only in one: {only}; differing: {diff}")
sys.exit(1 if only or diff else 0)
