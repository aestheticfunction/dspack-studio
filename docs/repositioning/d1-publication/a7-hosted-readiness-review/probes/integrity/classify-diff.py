"""Every path changed between two commits, classified. Usage: python3 -I classify-diff.py <repo> <base> <head>"""
import subprocess, sys, collections
repo, base, head = sys.argv[1:4]
ns = subprocess.run(["git","-C",repo,"diff","--name-status","--no-renames",base,head],capture_output=True,text=True).stdout.splitlines()
num = {l.split("\t")[2]:(l.split("\t")[0],l.split("\t")[1]) for l in subprocess.run(["git","-C",repo,"diff","--numstat","--no-renames",base,head],capture_output=True,text=True).stdout.splitlines()}
def kind(p):
    if p.startswith("docs/"): return "documentation and evidence"
    if p.startswith(".github/workflows/"): return "workflow"
    if p.startswith("e2e/") or "/test/" in p or p.endswith((".test.ts",".test.mjs",".test.tsx",".spec.ts")): return "test"
    if p in ("wrangler.jsonc","wrangler.composer-pilot.jsonc","pnpm-lock.yaml") or p.endswith("package.json") or p.startswith("playwright.") : return "configuration"
    if p.endswith("README.md"): return "documentation (beside source)"
    return "source"
groups = collections.defaultdict(list)
for l in ns:
    st, p = l.split("\t"); groups[kind(p)].append((st, p))
print(f"# git diff --name-status --no-renames {base} {head}: {len(ns)} paths")
for k in ("source","test","workflow","configuration","documentation (beside source)","documentation and evidence"):
    v = groups.get(k, []); a = sum(int(num[p][0]) for _, p in v if num[p][0] != "-"); d = sum(int(num[p][1]) for _, p in v if num[p][1] != "-")
    print(f"\n## {k}: {len(v)} paths (+{a} -{d}); added {sum(s=='A' for s,_ in v)}, modified {sum(s=='M' for s,_ in v)}, deleted {sum(s=='D' for s,_ in v)}")
    if k != "documentation and evidence":
        for st, p in v: print(f"  {st} +{num[p][0]:>5} -{num[p][1]:>4}  {p}")
    else:
        tops = collections.Counter()
        for st, p in v:
            parts = p.split("/"); tops[(st, "/".join(parts[:5]) if len(parts) > 5 else p)] += 1
        for (st, t), c in sorted(tops.items(), key=lambda x: x[0][1]): print(f"  {st} {c:>4}  {t}")
