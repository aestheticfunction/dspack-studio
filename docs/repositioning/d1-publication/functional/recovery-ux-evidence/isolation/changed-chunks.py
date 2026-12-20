"""R-1 (in the manner of l-2-evidence/isolation/discovery-chunk.py): for a chunk that differs in content between the base's
and the head's artifact, split both into their webpack modules (by module id), report which modules differ, and for each
differing module tokenize both sides (content hashes as placeholders), trim the common ends, align the rest and print
every differing region, classed as a renaming (only identifiers of one or two characters differ, the same number of
tokens) or as content. Content regions are printed in full, so a reader can see they are the corrected code alone.

    python3 -I changed-chunks.py <base-dir> <head-dir> <chunk-stem> [...]
"""
import difflib, os, re, sys
TOK = re.compile(r"[A-Za-z_$][\w$]*|\d+|<h>|\\.|\s+|.", re.S)
MOD = re.compile(r"(?<=[{,])(\d{2,6}):(?=\(|function)")
short = re.compile(r"[A-Za-z_$][\w$]?")
def chunk(d, stem):
    c = os.path.join(d, "_next/static/chunks")
    [f] = [x for x in os.listdir(c) if re.fullmatch(rf"{stem}\.[0-9a-f]{{16}}\.js", x)]
    return f, re.sub(r"[0-9a-f]{16}", "<h>", open(os.path.join(c, f)).read())
def modules(s):
    cuts = [(m.group(1), m.start()) for m in MOD.finditer(s)]
    out = {"(head)": s[: cuts[0][1]] if cuts else s}
    for i, (mid, at) in enumerate(cuts):
        out[mid] = s[at : cuts[i + 1][1] if i + 1 < len(cuts) else len(s)]
    return out
for stem in sys.argv[3:]:
    (bn, b), (hn, h) = chunk(sys.argv[1], stem), chunk(sys.argv[2], stem)
    mb, mh = modules(b), modules(h)
    differ = [k for k in mb if k in mh and mb[k] != mh[k]]
    print(f"== chunk {stem}: base {bn} ({len(b)} chars), head {hn} ({len(h)} chars); modules base {len(mb)}, head {len(mh)}, same ids {set(mb) == set(mh)}; differing modules: {differ}")
    for k in differ:
        tb, th = TOK.findall(mb[k]), TOK.findall(mh[k])
        p = 0
        while p < min(len(tb), len(th)) and tb[p] == th[p]: p += 1
        q = 0
        while q < min(len(tb), len(th)) - p and tb[-1 - q] == th[-1 - q]: q += 1
        xb, xh = tb[p : len(tb) - q], th[p : len(th) - q]
        ops = [o for o in difflib.SequenceMatcher(None, xb, xh, autojunk=False).get_opcodes() if o[0] != "equal"]
        ren = [o for o in ops if o[0] == "replace" and o[2] - o[1] == o[4] - o[3] and all(short.fullmatch(x) and short.fullmatch(y) for x, y in zip(xb[o[1]:o[2]], xh[o[3]:o[4]]))]
        content = [o for o in ops if o not in ren]
        print(f"-- module {k}: {len(mb[k])} -> {len(mh[k])} chars; {len(ops)} differing regions: {len(ren)} renamings, {len(content)} content")
        for op, i1, i2, j1, j2 in content:
            print(f"   {op}: base {''.join(xb[i1:i2])!r}")
            print(f"        head {''.join(xh[j1:j2])!r}")
