#!/usr/bin/env python3
"""A6a, S1 targeted review. Every file of the default artifact that differs between 3195e62's build and 88f686e's, other
than the one application chunk (414.*), compared token by token, so that what differs is shown and not assumed.

Usage: small-files.py <3195e62 out> <88f686e out>

Files are paired by exact name first; the rest by name with the build id and 16-hex content hash masked.
A token is a run of letters, digits, '_' and '-', or one other character. Each differing stretch is classified:
  build id        the two artifacts' build ids (the directory names under _next/static)
  content hash    both end in 16 hexadecimal characters (a chunk's content hash, with or without its name)
  per-build id    both are 21 characters of letters, digits, '_' and '-' (ids the framework generates for each build)
  module id       both are whole numbers (the bundler's numeric module ids)
  minified name   both are a single letter (a variable the minifier named differently)
  other           anything else: printed
"""
import os, re, sys, difflib
a_root, b_root = sys.argv[1], sys.argv[2]
def build_id(root):
    return [n for n in os.listdir(os.path.join(root, "_next/static")) if n not in ("chunks", "css", "media")][0]
ida, idb = build_id(a_root), build_id(b_root)
print(f"build ids: 3195e62's {ida}, 88f686e's {idb}")
def listing(root):
    return {os.path.relpath(os.path.join(d, n), root) for d, _, names in os.walk(root) for n in names}
la, lb = listing(a_root), listing(b_root)
pairs = [(n, n) for n in sorted(la & lb)]
mask = lambda rel, bid: re.sub(r"[0-9a-f]{16}", "HASH", rel.replace(bid, "BUILD"))
ra = {mask(n, ida): n for n in la - lb}; rb = {mask(n, idb): n for n in lb - la}
pairs += [(ra[k], rb[k]) for k in sorted(set(ra) & set(rb))]
print(f"files: {len(la)} and {len(lb)}; same exact name: {len(la & lb)}; paired by masked name: {len(set(ra) & set(rb))}; left unpaired: {sorted(set(ra) ^ set(rb))}")
HASH = re.compile(r"^(?:[A-Za-z0-9_-]+-)?[0-9a-f]{16}$"); PER = re.compile(r"^[A-Za-z0-9_-]{21}$")
tok = lambda s: re.findall(r"[A-Za-z0-9_-]+|[^A-Za-z0-9_-]", s)
same = 0
for na, nb in pairs:
    x, y = open(os.path.join(a_root, na), "rb").read(), open(os.path.join(b_root, nb), "rb").read()
    if x == y: same += 1; continue
    if "/414." in na:
        print(f"{mask(na, ida)}: the application chunk, {len(x)} -> {len(y)} bytes (compared in sections 1 and 3 above, not here)"); continue
    ta, tb = tok(x.decode("utf8", "replace")), tok(y.decode("utf8", "replace"))
    kinds = dict.fromkeys(["build id", "content hash", "per-build id", "module id", "minified name", "other"], 0); others = []
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, ta, tb, autojunk=False).get_opcodes():
        if tag == "equal": continue
        p, q = "".join(ta[i1:i2]), "".join(tb[j1:j2])
        if p == ida and q == idb: kinds["build id"] += 1
        elif HASH.match(p) and HASH.match(q): kinds["content hash"] += 1
        elif PER.match(p) and PER.match(q): kinds["per-build id"] += 1
        elif p.isdigit() and q.isdigit(): kinds["module id"] += 1
        elif len(p) == 1 and len(q) == 1 and p.isalpha() and q.isalpha(): kinds["minified name"] += 1
        else: kinds["other"] += 1; others.append((p, q))
    print(f"{mask(na, ida)}: {len(x)} -> {len(y)} bytes; differing stretches: " + ", ".join(f"{k} {v}" for k, v in kinds.items() if v))
    for p, q in others: print(f"    other: {p[:200]!r} -> {q[:200]!r}")
print(f"byte-identical pairs: {same} of {len(pairs)}")
