"""L-2: the regions in which the base's and the head's chunk carrying discovery.ts differ (content hashes and the build
id made placeholders), diffed by statement, so that a reader can see they are authorizeReference's
and resolve's. Also counts where L-2's sentence and resolve's existing words appear.

    python3 -I discovery-chunk.py <base-dir> <head-dir> <chunk-number>
"""
import difflib, os, re, sys
base, head, n = sys.argv[1], sys.argv[2], sys.argv[3]
def chunk(d):
    c = os.path.join(d, "_next/static/chunks")
    [f] = [x for x in os.listdir(c) if re.fullmatch(rf"{n}\.[0-9a-f]{{16}}\.js", x)]
    return f, re.sub(r"[0-9a-f]{16}", "<h>", open(os.path.join(c, f), encoding="utf-8").read())
(bn, b), (hn, h) = chunk(base), chunk(head)
print(f"base {bn} ({len(b)} chars); head {hn} ({len(h)} chars)")
# Diffed by statement (split after each ";"), not by character: the chunks are one line of half a megabyte.
bs, hs = re.split(r"(?<=;)", b), re.split(r"(?<=;)", h)
ops = [o for o in difflib.SequenceMatcher(None, bs, hs, autojunk=False).get_opcodes() if o[0] != "equal"]
print(f"statements: base {len(bs)}, head {len(hs)}; differing regions: {len(ops)}")
for op, i1, i2, j1, j2 in ops:
    print(f"- {op} base statements [{i1}:{i2}] head statements [{j1}:{j2}]")
    print(f"    base: {''.join(bs[i1:i2])!r}")
    print(f"    head: {''.join(hs[j1:j2])!r}")
# Each region is classed: "renaming" if its statements are the same token for token once identifiers are mapped one to
# one (the minifier's short names, reassigned when the chunk's character frequencies change), else "content".
TOK = re.compile(r"[A-Za-z_$][\w$]*|\d+|\S")
def renaming(x, y):
    a, c = TOK.findall(x), TOK.findall(y)
    if len(a) != len(c):
        return False
    fwd, back = {}, {}
    for s1, s2 in zip(a, c):
        if s1 == s2 and s1 not in fwd and s2 not in back:
            continue
        if not (re.fullmatch(r"[A-Za-z_$][\w$]*", s1) and re.fullmatch(r"[A-Za-z_$][\w$]*", s2)):
            return False
        if fwd.setdefault(s1, s2) != s2 or back.setdefault(s2, s1) != s1:
            return False
    return True
kinds = [("renaming" if renaming("".join(bs[i1:i2]), "".join(hs[j1:j2])) else "content", i1, i2, j1, j2) for _, i1, i2, j1, j2 in ops]
print(f"regions that are a one-to-one renaming of identifiers only: {sum(k[0] == 'renaming' for k in kinds)}")
print(f"regions that differ in content: {sum(k[0] == 'content' for k in kinds)}, at base statements {[(k[1], k[2]) for k in kinds if k[0] == 'content']}")
for w in ("changed while it was being checked", "is not eligible for agents now", "its current check could not authorize it"):
    print(f"{w!r}: base {b.count(w)}, head {h.count(w)}")
