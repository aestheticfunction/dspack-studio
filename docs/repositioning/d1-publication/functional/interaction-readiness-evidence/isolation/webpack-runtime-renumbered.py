"""Interaction readiness (beside webpack-runtime.py, copied unchanged from Recovery UX): whether the base's and the
head's webpack runtimes are the same program once a renumbered chunk is accounted for. The runtime maps each async
chunk's id to its content hash in one object literal ordered by id; when the workspace's chunk is renumbered
(<base-id>=<head-id>), its entry moves to its new place in that order. So the base's entry is renamed and the object
re-ordered by id; then every content hash becomes a placeholder and the two texts must be equal token for token except
where a one-letter local stands on each side, those pairs forming ONE consistent bijection over the whole file (the
check of webpack-runtime.py, repeated here). Exits 1 otherwise.

    python3 -I webpack-runtime-renumbered.py <base-dir> <head-dir> <base-id>=<head-id> [...]
"""
import os, re, sys


def runtime(d):
    c = os.path.join(d, "_next/static/chunks")
    [f] = [x for x in os.listdir(c) if re.fullmatch(r"webpack-[0-9a-f]{16}\.js", x)]
    return f, open(os.path.join(c, f)).read()


(bn, b), (hn, h) = runtime(sys.argv[1]), runtime(sys.argv[2])
renumbered = dict(a.split("=") for a in sys.argv[3:])
MAP = re.compile(r"\{(?:\d+:\"[0-9a-f]{16}\",?)+\}")


def reorder(m):
    entries = re.findall(r"(\d+):\"([0-9a-f]{16})\"", m.group(0))
    entries = sorted(((int(renumbered.get(k, k)), v) for k, v in entries))
    return "{" + ",".join(f'{k}:"{v}"' for k, v in entries) + "}"


maps = len(MAP.findall(b))
b2 = MAP.sub(reorder, b)
print(f"base {bn}: {maps} id-to-hash object(s) re-ordered with {renumbered}; changed: {b2 != b}")
hx = lambda s: re.sub(r"[0-9a-f]{16}", "<h>", s)
TOK = re.compile(r"[A-Za-z_$][\w$]*|\d+|<h>|\\.|\s+|.", re.S)
tb, th = TOK.findall(hx(b2)), TOK.findall(hx(h))
print(f"base {bn} ({len(b)} bytes, {len(tb)} tokens); head {hn} ({len(h)} bytes, {len(th)} tokens)")
fwd, back, ok, renamed = {}, {}, len(tb) == len(th), 0
one = re.compile(r"[A-Za-z_$]")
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
