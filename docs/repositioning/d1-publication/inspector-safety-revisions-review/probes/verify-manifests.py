#!/usr/bin/env python3
"""Inspector Safety acceptance review: every SHA256SUMS in a clean extract of a commit, verified line by line.
Usage: verify-manifests.py <repository> <commit> <scratch dir>   (git archive | tar; nothing from the working tree)"""
import hashlib, os, subprocess, sys
repo, commit, scratch = sys.argv[1:4]
out = os.path.join(scratch, "extract-" + commit[:7])
subprocess.run(["rm", "-rf", out]); os.makedirs(out)
p = subprocess.Popen(["git", "-C", repo, "archive", commit], stdout=subprocess.PIPE)
subprocess.run(["tar", "-x", "-C", out], stdin=p.stdout, check=True); p.wait()
manifests = sorted(os.path.join(d, f) for d, _, fs in os.walk(out) for f in fs if f == "SHA256SUMS")
full = 0
print(f"commit {subprocess.check_output(['git','-C',repo,'rev-parse',commit],text=True).strip()}: {len(manifests)} manifests")
for m in manifests:
    lines = [l.rstrip("\n") for l in open(m, encoding="utf-8") if l.strip()]
    # Some older manifests name their files from the directory above (the review's own, beside REVIEW.md).
    bases = [os.path.dirname(m), os.path.dirname(os.path.dirname(m))]
    base = max(bases, key=lambda b: sum(os.path.isfile(os.path.join(b, l[64:].lstrip(" *"))) for l in lines))
    ok = bad = missing = 0; notes = []
    for line in lines:
        want, name = line[:64], line[64:].lstrip(" *")
        path = os.path.join(base, name)
        if not os.path.isfile(path): missing += 1; notes.append(f"missing {name}"); continue
        got = hashlib.sha256(open(path, "rb").read()).hexdigest()
        if got == want: ok += 1
        else: bad += 1; notes.append(f"differs {name}")
    listed = ok + bad + missing
    # files beside the manifest that it does not list
    unlisted = sum(len(fs) for _, _, fs in os.walk(os.path.dirname(m))) - 1 - listed if base == os.path.dirname(m) else 0
    if bad == 0 and missing == 0: full += 1
    print(f"{'OK  ' if bad == 0 and missing == 0 else 'FAIL'} {os.path.relpath(os.path.dirname(m), out)}{'' if base == os.path.dirname(m) else ' (paths from the directory above)'}: {ok} of {listed}" + (f"; unlisted files beneath: {unlisted}" if unlisted > 0 else "") + ("; " + "; ".join(notes[:4]) if notes else ""))
print(f"{full} of {len(manifests)} verify in full")
