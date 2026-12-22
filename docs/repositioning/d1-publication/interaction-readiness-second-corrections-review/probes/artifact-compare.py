#!/usr/bin/env python3
"""Interaction-readiness second corrections review (the original review's script, unchanged but for this line; here "base" is whichever build is given as base-*: a520dda's, or main's): two builds' artifacts compared (default, experimental, local-only),
independently of the candidate's scripts. Usage: artifact-compare.py <artifact dir holding base-* and head-*>

For each kind: the file lists with Next's build id written the same; which files are byte-identical; which are equal
once per-build values are written the same (the build id, chunk content hashes, Next's render key and generatedAt).
A chunk whose number changed between the builds is paired with the one file left over on the other side, and the
changed chunk number and module number are then written the same everywhere (they are named in the output).

For every file that still differs, the comparison does not depend on the order of the modules inside a chunk: each
side is cut into tokens (words, numbers and single characters; quoted text is cut the same way, not kept whole,
because a quote inside a regular expression would otherwise swallow what follows it; every identifier of one to three characters written the same, since a minifier renames those
between builds, and an inserted declaration shifts the names of all that follow it in a large chunk), and every run of the head's tokens whose 8-token windows do not occur anywhere in the base's file is printed
("only at the head"), and the same for the base ("only at the base"). A module that merely moved inside its chunk
gives no run beyond its edges. Then where the correction's sentence, its marker and its style property are found."""
import hashlib, pathlib, re, sys
A = pathlib.Path(sys.argv[1])
PHRASES = ["check for unfinished restores", "What is shown below may be out of date", "Reload the page to check again", "scrollPaddingBottom", "aria-describedby", "Finish restoring", "Restore a copy", "cl-bar"]
W = 8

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
    return {m.group(3) for m in (HASHED.match(r) for r in fs) if m}
def normal(data, bid, hashes, numbers):
    t = data.decode("utf-8", "replace").replace(bid, "BUILDID")
    for h in sorted(hashes, key=len, reverse=True): t = t.replace(h, "HASH")
    t = re.sub(r'"generatedAt":"[^"]*"', '"generatedAt":"T"', t)
    t = re.sub(r'\\"generatedAt\\":\\"[^"\\]*\\"', '\\"generatedAt\\":\\"T\\"', t)
    t = re.sub(r'(\\?"\$\\?",\\?"\$1\\?",\\?")[0-9A-Za-z_-]{21}(\\?")', r"\1KEY\2", t)
    for n, name in numbers.items(): t = re.sub(rf"(?<![\w.]){n}(?![\w])", name, t)
    return t
TOKEN = re.compile(r'[A-Za-z_$][\w$]*|\d+(?:\.\d+)?|\s+|.', re.S)
def tokens(t):
    return [("§" if re.fullmatch(r"[A-Za-z_$][\w$]{0,2}", x) else x) for x in TOKEN.findall(t)]
def runs_only_in(ta, tb):
    """Runs of ta's tokens covered by a W-token window that occurs nowhere in tb."""
    seen = {hash(tuple(tb[i:i + W])) for i in range(max(0, len(tb) - W + 1))}
    mark = bytearray(len(ta))
    for i in range(max(0, len(ta) - W + 1)):
        if hash(tuple(ta[i:i + W])) not in seen:
            for k in range(i, i + W): mark[k] = 1
    out, i = [], 0
    while i < len(ta):
        if mark[i]:
            j = i
            while j < len(ta) and mark[j]: j += 1
            out.append("".join(ta[i:j])); i = j
        else: i += 1
    return out

for kind in ("default", "experimental", "local"):
    base, head = A / f"base-{kind}", A / f"head-{kind}"
    bb, hb = build_id(base), build_id(head)
    fb, fh = files(base), files(head)
    sb = {stem(r, bb): p for r, p in fb.items()}; sh = {stem(r, hb): p for r, p in fh.items()}
    hs = hashes_of(fb) | hashes_of(fh)
    print(f"== {kind}: base {len(fb)} files, {sum(p.stat().st_size for p in fb.values())} bytes; head {len(fh)} files, {sum(p.stat().st_size for p in fh.values())} bytes")
    only_b, only_h = sorted(set(sb) - set(sh)), sorted(set(sh) - set(sb))
    print(f"   paths only at base: {only_b}; only at head: {only_h}")
    numbers = {}
    if len(only_b) == 1 and len(only_h) == 1:
        nb, nh = re.search(r"/(\d+)\.HASH\.js$", only_b[0]), re.search(r"/(\d+)\.HASH\.js$", only_h[0])
        if nb and nh:
            numbers[nb.group(1)] = "CHUNKNO"; numbers[nh.group(1)] = "CHUNKNO"
            # the module that carries the chunk's number in its last digits, as webpack numbers modules by their chunk
            mb = sorted(set(re.findall(rf"(?<![\w.])(\d{{2}}{nb.group(1)})(?=:)", sb[only_b[0]].read_text("utf-8", "replace"))))
            mh = sorted(set(re.findall(rf"(?<![\w.])(\d{{2}}{nh.group(1)})(?=:)", sh[only_h[0]].read_text("utf-8", "replace"))))
            if len(mb) == 1 and len(mh) == 1: numbers[mb[0]] = "MODULENO"; numbers[mh[0]] = "MODULENO"
            print(f"   one chunk renumbered: {only_b[0]} -> {only_h[0]}; written the same: {numbers}")
            sh[only_b[0]] = sh.pop(only_h[0])
    same = [s for s in sb if s in sh and sb[s].read_bytes() == sh[s].read_bytes()]
    per_build, differ = [], []
    for s in sorted(set(sb) & set(sh)):
        if s in same: continue
        (per_build if normal(sb[s].read_bytes(), bb, hs, numbers) == normal(sh[s].read_bytes(), hb, hs, numbers) else differ).append(s)
    print(f"   byte-identical: {len(same)}; equal once per-build values (and a renumbered chunk's numbers) are written the same: {len(per_build)} {per_build}")
    print(f"   differing beyond that: {len(differ)} {differ}")
    for s in differ:
        a, b = normal(sb[s].read_bytes(), bb, hs, numbers), normal(sh[s].read_bytes(), hb, hs, numbers)
        ta, tb = tokens(a), tokens(b)
        rh, rb = runs_only_in(tb, ta), runs_only_in(ta, tb)
        print(f"   -- {s} ({sb[s].name} -> {sh[s].name}; {len(a)} -> {len(b)} characters; {len(ta)} -> {len(tb)} tokens): {len(rh)} runs only at the head ({sum(map(len, rh))} characters), {len(rb)} only at the base ({sum(map(len, rb))} characters)" + ("" if rh or rb else ": the same tokens, in another order or under a renaming of short identifiers"))
        for x in rh: print(f"      head: [{x[:900]}{'…' if len(x) > 900 else ''}]")
        for x in rb: print(f"      base: [{x[:300]}{'…' if len(x) > 300 else ''}]")
    print("   phrases (files carrying each, base / head):")
    for ph in PHRASES:
        nb = [r for r, p in fb.items() if ph.encode() in p.read_bytes()]; nh = [r for r, p in fh.items() if ph.encode() in p.read_bytes()]
        print(f"      {ph!r}: {len(nb)} / {len(nh)} {sorted({stem(r, hb) for r in nh})[:4]}")
    print()
