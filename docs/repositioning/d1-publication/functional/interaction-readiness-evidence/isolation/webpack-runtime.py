"""R-1 (adapted from l-2-evidence/isolation/webpack-runtime.py): whether the base's and the head's webpack runtimes are
the same program. Every content hash (16 hex characters) becomes a placeholder; then the two texts are tokenized, and
they must be equal token for token except where a one-letter identifier (not a property: not after ".") stands on each
side, and those pairs must form ONE consistent bijection over the whole file (the minifier names locals by character
frequency, which the new hashes change). L-2's version hard-coded its swap (f, l); this one finds the mapping and
prints it. Exits 1 if no such bijection makes them equal.

    python3 -I webpack-runtime.py <base-dir> <head-dir>
"""
import os, re, sys
def runtime(d):
    c = os.path.join(d, "_next/static/chunks")
    [f] = [x for x in os.listdir(c) if re.fullmatch(r"webpack-[0-9a-f]{16}\.js", x)]
    return f, open(os.path.join(c, f)).read()
(bn, b), (hn, h) = runtime(sys.argv[1]), runtime(sys.argv[2])
hx = lambda s: re.sub(r"[0-9a-f]{16}", "<h>", s)
TOK = re.compile(r"[A-Za-z_$][\w$]*|\d+|<h>|\\.|\s+|.", re.S)
tb, th = TOK.findall(hx(b)), TOK.findall(hx(h))
print(f"base {bn} ({len(b)} bytes, {len(tb)} tokens); head {hn} ({len(h)} bytes, {len(th)} tokens)")
fwd, back, ok, renamed = {}, {}, len(tb) == len(th), 0
one = re.compile(r"[A-Za-z_$]")
# A property (after ".") or an object key ("{" or "," before, ":" after) is a name, not a local: compared literally.
named = lambda t, i: (i > 0 and t[i - 1] == ".") or (i > 0 and t[i - 1] in "{," and i + 1 < len(t) and t[i + 1] == ":")
for i, (x, y) in enumerate(zip(tb, th)) if ok else []:
    local = one.fullmatch(x) and one.fullmatch(y) and not named(tb, i) and not named(th, i)
    if local:
        if fwd.setdefault(x, y) != y or back.setdefault(y, x) != x:
            ok = False; print("inconsistent at token", i, x, "->", y, "context", repr("".join(tb[max(0, i - 8):i + 8]))); break
        renamed += x != y
        continue
    if x != y:
        ok = False; print("differs at token", i, repr("".join(tb[max(0, i - 8):i + 8])), "->", repr("".join(th[max(0, i - 8):i + 8]))); break
moved = {k: v for k, v in fwd.items() if k != v}
print(f"one consistent bijection over one-letter identifiers: {ok}; tokens renamed: {renamed}; mapping (base -> head) where it differs: {moved}")
sys.exit(0 if ok else 1)
