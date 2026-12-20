#!/usr/bin/env python3
"""L-2 targeted review: compare the artifacts this review built at the revision (d702f80) with the ones the first
review built at the reviewed head (e588bf1), same worktree, same path. Usage: artifact-compare.py <art dir>
For each of default / experimental / local: files only on one side, files of the same name with different bytes,
which files carry the L-2 refusal sentence, and whether the chunk that carries discovery is byte-identical."""
import hashlib, pathlib, re, sys
A = pathlib.Path(sys.argv[1]); SENT = b"is not authorized now"
def tree(d): return {str(p.relative_to(d)): p.read_bytes() for p in sorted(d.rglob("*")) if p.is_file()}
def bid(t): return sorted({n.split("/")[2] for n in t if n.startswith("_next/static/") and n.split("/")[2] not in ("chunks", "css", "media")})
print("Artifacts built by this review: 'head' = e588bf1 (first review, probes/build-both.sh of 04505a9), 'rev' = d702f80 (probes/build-revision.sh).")
print(f"The L-2 refusal sentence searched for: {SENT.decode()!r}\n")
for kind in ("default", "experimental", "local"):
    h, r = tree(A / f"head-{kind}"), tree(A / f"rev-{kind}")
    bh, br = bid(h), bid(r)
    norm = lambda n: n.replace(bh[0], "BUILD").replace(br[0], "BUILD")
    hn, rn = {norm(k): (k, v) for k, v in h.items()}, {norm(k): (k, v) for k, v in r.items()}
    only_h, only_r = sorted(set(hn) - set(rn)), sorted(set(rn) - set(hn))
    same = [k for k in hn if k in rn and hn[k][1] == rn[k][1]]
    diff = [k for k in hn if k in rn and hn[k][1] != rn[k][1]]
    print(f"## {kind}: head {len(h)} files, rev {len(r)} files; build ids head {bh} rev {br}")
    print(f"   byte-identical under the same name (build-id directory normalized): {len(same)}; only in head: {len(only_h)}; only in rev: {len(only_r)}; same name, different bytes: {len(diff)}")
    for k in only_h: print(f"     only head: {k} {len(hn[k][1])}")
    for k in only_r: print(f"     only rev:  {k} {len(rn[k][1])}")
    for k in diff:
        a, b = hn[k][1], rn[k][1]
        ta, tb = re.findall(rb"[A-Za-z0-9_\-]+", a), re.findall(rb"[A-Za-z0-9_\-]+", b)
        toks = sorted({(x.decode(), y.decode()) for x, y in zip(ta, tb) if x != y}) if len(ta) == len(tb) else None
        print(f"     differs: {k} {len(a)} -> {len(b)}; differing tokens: {toks if toks is not None else '(token counts differ)'}")
    ch, cr = [k for k, v in h.items() if SENT in v], [k for k, v in r.items() if SENT in v]
    print(f"   files carrying the L-2 sentence: head {ch}; rev {cr}")
    for k in cr:
        print(f"     {k}: sha256 rev {hashlib.sha256(r[k]).hexdigest()}; head {'same name, ' + ('BYTE-IDENTICAL' if h.get(k) == r[k] else 'DIFFERENT') if k in h else 'no file of that name'}")
    print(f"   sha256 of the whole rev tree listing: {hashlib.sha256(''.join(f'{hashlib.sha256(v).hexdigest()}  {k}\n' for k, v in r.items()).encode()).hexdigest()}\n")
