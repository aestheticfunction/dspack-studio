"""Verify every SHA256SUMS manifest under a clean extract. Paths are resolved against the manifest's own directory,
or (older reviews, whose manifest sits in evidence/ and lists paths from the review root) its parent: whichever base
holds more of the listed files. Nothing is fabricated; missing files are reported as missing."""
import sys, os, hashlib, re
root = sys.argv[1]
out = []
for dp, dn, fn in sorted(os.walk(root)):
    for f in sorted(fn):
        if not f.startswith("SHA256SUMS"): continue
        mpath = os.path.join(dp, f)
        entries = []
        for l in open(mpath, encoding="utf8", errors="replace"):
            mm = re.match(r'^([0-9a-f]{64}) [ *](.+)$', l.rstrip("\n"))
            if mm: entries.append((mm.group(1), mm.group(2)))
        best = None
        for base in (dp, os.path.dirname(dp)):
            ok = miss = bad = 0; problems = []
            for h, p in entries:
                fp = os.path.join(base, p)
                if not os.path.isfile(fp): miss += 1; problems.append("MISSING " + p); continue
                if hashlib.sha256(open(fp, 'rb').read()).hexdigest() == h: ok += 1
                else: bad += 1; problems.append("MISMATCH " + p)
            cand = (ok, miss, bad, problems, os.path.relpath(base, root))
            if best is None or cand[0] > best[0]: best = cand
        out.append((os.path.relpath(mpath, root), len(entries)) + best)
full = sum(1 for r in out if r[1] == r[2])
print(f"manifests={len(out)} verified-in-full={full} entries={sum(r[1] for r in out)} ok={sum(r[2] for r in out)} missing={sum(r[3] for r in out)} mismatch={sum(r[4] for r in out)}")
for r in out:
    print(f"{'OK  ' if r[1]==r[2] else 'DIFF'} {r[2]}/{r[1]} missing={r[3]} mismatch={r[4]} base={r[6]} {r[0]}" + ("".join("\n       " + p for p in r[5])))
