#!/usr/bin/env python3
"""Recovery UX review: each mutant artifact against the head's experimental artifact.
Usage: mutant-artifacts.py <head experimental artifact> <directory of out-<name>>
A mutant whose artifact did not differ from the head's in the page's chunk would be no control at all. The mutants were
built in another worktree and at other times than the head's artifact, so per-build values differ too: the build id,
content hashes in file names, the time the demo assets were generated (generatedAt, in chunks 373 and 822), and the
numbers webpack gives a few modules in the entry chunks (layout, page, main-app, the webpack runtime). For each mutant:
the size of chunk 113 (projects-home.tsx is in it) against the head's; whether chunk 271 (the sentences) is the head's
byte for byte; which other files differ once generatedAt is written the same; and which files are byte-identical."""
import pathlib, re, sys
head, root = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
NAME = re.compile(r"^(.*?)([-.])([0-9a-f]{16,20})(\.(?:js|css))$")
def bid(d): return next(p.name for p in (d / "_next/static").iterdir() if p.is_dir() and p.name not in ("chunks", "css", "media"))
def files(d):
    b = bid(d); out = {}
    for p in sorted(d.rglob("*")):
        if not p.is_file(): continue
        rel = str(p.relative_to(d)).replace(b, "BUILDID"); m = NAME.match(rel)
        out[(m.group(1) + m.group(2) + "HASH" + m.group(4)) if m else rel] = p.read_bytes()
    return out
stamp = lambda x: re.sub(rb'"generatedAt":"[^"]*"', b'"generatedAt":"T"', x)
h = files(head)
c113 = next(k for k in h if k.endswith("chunks/113.HASH.js")); c271 = next(k for k in h if k.endswith("chunks/271.HASH.js"))
print(f"head artifact: {len(h)} files; chunk 113 is {len(h[c113])} bytes")
for m in sorted(root.glob("out-*"), key=lambda p: int(re.search(r"out-m(\d+)", p.name).group(1))):
    f = files(m)
    same = [k for k in f if k in h and f[k] == h[k]]
    stamped = [k for k in f if k in h and f[k] != h[k] and stamp(f[k]) == stamp(h[k])]
    other = [k for k in f if k in h and f[k] != h[k] and stamp(f[k]) != stamp(h[k])]
    short = lambda ks: ", ".join(sorted(k.split("/")[-1].replace(".HASH", "").replace("-HASH", "") for k in ks))
    print(f"{m.name[4:]}: files {len(f)} (same names as the head's once hashes are written the same: {set(f) == set(h)}); chunk 113 differs: {f[c113] != h[c113]} ({len(f[c113]) - len(h[c113]):+d} bytes); chunk 271 is the head's: {f[c271] == h[c271]}; "
          f"byte-identical {len(same)}; equal but for generatedAt {len(stamped)} ({short(stamped)}); other differences {len(other)} ({short(other)})")
