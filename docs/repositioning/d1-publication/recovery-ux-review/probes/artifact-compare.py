#!/usr/bin/env python3
"""Recovery UX review: the base's and the head's artifacts compared (default, experimental, local-only), independently
of the candidate's scripts. Usage: artifact-compare.py <artifact dir holding base-* and head-*>

For each kind: the file lists with Next's build id written the same; which files are byte-identical; which are equal
once per-build values are written the same (the build id, chunk content hashes, Next's render key and generatedAt);
and, for every file that still differs, the regions that differ once every one- and two-letter identifier is written
the same (a minifier renames those between builds), with the head's text of each region. Then where the correction's
sentences and the script's markers are found."""
import difflib, hashlib, pathlib, re, sys
A = pathlib.Path(sys.argv[1])
PHRASES = ["use Finish restoring again", "use Remove what was copied again", "stopped because of a problem Composer didn", "Nothing that was copied was removed", "Finishing the restore of", "Removing what was copied from", "Removing what this restore copied", "The restore stopped because of a problem Composer didn", "Finish restoring", "Restore a copy"]

def build_id(d):
    ids = [p.name for p in (d / "_next" / "static").iterdir() if p.is_dir() and p.name not in ("chunks", "css", "media")]
    assert len(ids) == 1, ids
    return ids[0]
def files(d):
    return {str(p.relative_to(d)): p for p in sorted(d.rglob("*")) if p.is_file()}
HASHED = re.compile(r"^(.*?)([-.])([0-9a-f]{16,20})(\.(?:js|css))$")
def stem(rel, bid):
    rel = rel.replace(bid, "BUILDID")
    m = HASHED.match(rel)
    return (m.group(1) + m.group(2) + "HASH" + m.group(4)) if m else rel
def hashes_of(fs):
    out = set()
    for rel in fs:
        m = HASHED.match(rel)
        if m: out.add(m.group(3))
    return out
def normal(data, bid, hashes):
    t = data.decode("utf-8", "replace").replace(bid, "BUILDID")
    for h in sorted(hashes, key=len, reverse=True): t = t.replace(h, "HASH")
    t = re.sub(r'"generatedAt":"[^"]*"', '"generatedAt":"T"', t)
    t = re.sub(r'\\"generatedAt\\":\\"[^"\\]*\\"', '\\"generatedAt\\":\\"T\\"', t)
    # Next's render key, in the flight data and beside it: ["$","$1","<21 characters>",
    t = re.sub(r'(\\?"\$\\?",\\?"\$1\\?",\\?")[0-9A-Za-z_-]{21}(\\?")', r"\1KEY\2", t)
    return t
TOKEN = re.compile(r'"(?:[^"\\]|\\.)*"|\'(?:[^\'\\]|\\.)*\'|`(?:[^`\\]|\\.)*`|[A-Za-z_$][\w$]*|\d+(?:\.\d+)?|\s+|.', re.S)
def tokens(t):
    return [("§" if re.fullmatch(r"[A-Za-z_$][\w$]?", x) else x) for x in TOKEN.findall(t)]
def regions(a, b):
    ta, tb = tokens(a), tokens(b)
    i = 0
    while i < min(len(ta), len(tb)) and ta[i] == tb[i]: i += 1
    j = 0
    while j < min(len(ta), len(tb)) - i and ta[-1 - j] == tb[-1 - j]: j += 1
    ma, mb = ta[i:len(ta) - j], tb[i:len(tb) - j]
    if not ma and not mb: return []
    sm = difflib.SequenceMatcher(None, ma, mb, autojunk=False)
    return [(tag, "".join(ma[i1:i2]), "".join(mb[j1:j2])) for tag, i1, i2, j1, j2 in sm.get_opcodes() if tag != "equal"]

for kind in ("default", "experimental", "local"):
    base, head = A / f"base-{kind}", A / f"head-{kind}"
    bb, hb = build_id(base), build_id(head)
    fb, fh = files(base), files(head)
    sb = {stem(r, bb): p for r, p in fb.items()}; sh = {stem(r, hb): p for r, p in fh.items()}
    hs = hashes_of(fb) | hashes_of(fh)
    print(f"== {kind}: base {len(fb)} files, {sum(p.stat().st_size for p in fb.values())} bytes; head {len(fh)} files, {sum(p.stat().st_size for p in fh.values())} bytes")
    print(f"   paths only at base: {sorted(set(sb) - set(sh))}; only at head: {sorted(set(sh) - set(sb))}")
    same = [s for s in sb if s in sh and sb[s].read_bytes() == sh[s].read_bytes()]
    renamed = [s for s in same if sb[s].name != sh[s].name]
    per_build, differ = [], []
    for s in sorted(set(sb) & set(sh)):
        if s in same: continue
        (per_build if normal(sb[s].read_bytes(), bb, hs) == normal(sh[s].read_bytes(), hb, hs) else differ).append(s)
    print(f"   byte-identical: {len(same)} (of which under a different file name: {len(renamed)}); equal once per-build values are written the same: {len(per_build)} {per_build}")
    print(f"   differing beyond per-build values: {len(differ)} {differ}")
    for s in differ:
        a, b = normal(sb[s].read_bytes(), bb, hs), normal(sh[s].read_bytes(), hb, hs)
        rs = regions(a, b)
        print(f"   -- {s} ({sb[s].name} -> {sh[s].name}; {len(a)} -> {len(b)} characters): {len(rs)} regions differ once short identifiers are written the same" + ("" if rs else ": the same program under a renaming of one- and two-letter identifiers"))
        for tag, x, y in rs:
            print(f"      {tag}: base [{x[:160]}{'…' if len(x) > 160 else ''}] head [{y[:700]}{'…' if len(y) > 700 else ''}]")
    print("   phrases (files carrying each, base / head):")
    for ph in PHRASES:
        nb = [r for r, p in fb.items() if ph.encode() in p.read_bytes()]; nh = [r for r, p in fh.items() if ph.encode() in p.read_bytes()]
        print(f"      {ph!r}: {len(nb)} / {len(nh)} {sorted({stem(r, hb) for r in nh})[:4]}")
    print()
