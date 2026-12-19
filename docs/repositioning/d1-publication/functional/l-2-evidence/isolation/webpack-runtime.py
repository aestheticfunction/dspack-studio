"""L-2: whether the base's and the head's webpack runtimes are the same program: equal once every content hash (16 hex
characters) is a placeholder and two one-letter local names, f and l, are swapped in the base's (the minifier names
locals by character frequency, which the new hashes change). Prints what it finds; exits 1 if they are not equal.

    python3 -I webpack-runtime.py <base-dir> <head-dir>
"""
import os, re, sys
def runtime(d):
    c = os.path.join(d, "_next/static/chunks")
    [f] = [x for x in os.listdir(c) if re.fullmatch(r"webpack-[0-9a-f]{16}\.js", x)]
    return f, open(os.path.join(c, f)).read()
(bn, b), (hn, h) = runtime(sys.argv[1]), runtime(sys.argv[2])
hx = lambda s: re.sub(r"[0-9a-f]{16}", "<h>", s)
swap = lambda s: re.sub(r"(?<![\w$.])([fl])(?![\w$])", lambda m: {"f": "l", "l": "f"}[m.group(1)], s)
print(f"base {bn} ({len(b)} bytes); head {hn} ({len(h)} bytes)")
print(f"equal as served: {b == h}")
print(f"equal once content hashes are placeholders: {hx(b) == hx(h)}")
same = swap(hx(b)) == hx(h)
print(f"equal once content hashes are placeholders and f and l are swapped in the base: {same}")
sys.exit(0 if same else 1)
