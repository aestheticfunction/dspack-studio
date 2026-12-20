#!/usr/bin/env python3
"""L-2 targeted review: spot checks of the revision's own evidence (l-2-evidence/revision/ at d702f80) against the
files themselves and against this review's runs. Usage: revision-evidence-spot-checks.py <dir of extracted evidence> <this review's mutation output>
The evidence files are read as data only."""
import collections, gzip, hashlib, json, re, sys
D, MINE = sys.argv[1], sys.argv[2]

print("## 1. revision/inspector: the second complete run's report against the table extracted from it")
r = json.load(gzip.open(f"{D}/second.json.gz")); rows = []
def walk(s):
    for sp in s.get("specs", []):
        for t in sp["tests"]:
            for x in t["results"]: rows.append((t["projectName"], sp["file"].split("/")[-1], sp["line"], x["status"], x["workerIndex"], x.get("startTime")))
    for c in s.get("suites", []): walk(c)
for s in r["suites"]: walk(s)
print(f"report stats: {r['stats']}")
print(f"results in the report: {len(rows)}; by status {dict(collections.Counter(x[3] for x in rows))}")
bad = [x for x in rows if x[3] not in ("passed", "skipped")]
print(f"results not passed or skipped: {bad}")
tsv = [l.rstrip("\n").split("\t") for l in open(f"{D}/workers.tsv") if not l.startswith("#")]
print(f"rows in second-run-workers.tsv: {len(tsv)} (with its header row if it has one); rows naming a failure: {[l for l in tsv if 'failed' in l or 'timedOut' in l]}")
w5 = [x for x in rows if x[4] == bad[0][4] and x[5] < bad[0][5]]
print(f"results of the same worker (index {bad[0][4]}) that started before the failing one: {len(w5)}, of which passed {sum(x[3] == 'passed' for x in w5)}, skipped {sum(x[3] == 'skipped' for x in w5)}\n")

print("## 2. revision/regression: the complete run at the revision, from its report")
r = json.load(gzip.open(f"{D}/full.json.gz")); rows = []
for s in r["suites"]: walk(s)
print(f"report stats: {r['stats']}")
print(f"results not passed or skipped: {[x[:4] for x in rows if x[3] not in ('passed', 'skipped')]}")
for name, line in (("composer-authority.spec.ts", 131), ("composer-v6d.spec.ts", 102)):
    print(f"   {name}:{line}: {[(x[0], x[3]) for x in rows if x[1] == name and x[2] == line]}")
print(f"   L13 and L14: {[(x[0], x[2], x[3]) for x in rows if x[1] == 'composer-a5-lifecycle.spec.ts' and x[2] in (407, 449)]}\n")

print("## 3. revision/attribution: the candidate's kept stacks of one revision, labelled by the spec's own rule")
st = json.load(open(f"{D}/stacks.json"))
kind = lambda s: "authorization" if re.search(r"authorizeReference", s) else "discovery" if re.search(r"\.evaluate \(", s) else "other"
c = collections.Counter((s.split("\n")[0], kind(s)) for s in st)
print(f"{len(st)} events: {dict(sorted(c.items()))}\n")

print("## 4. revision/mutations: the candidate's run of this review's 29 mutants against the revised file, beside this review's own run")
theirs = re.findall(r"^(R-M\d+|V-\d+)[^\n]*\n\s+caught: (yes|NO) \((\d+) of 84 fail\) (\{[^\n]*\})", open(f"{D}/mut.txt").read(), re.M)
mine = dict((m[0], (m[1], m[2])) for m in re.findall(r"^(R-M\d+|V-\d+)[^\n]*\n\s+candidate's 84: (?:caught|NOT CAUGHT) \((\d+) fail\) (\{[^\n]*\})", open(MINE).read(), re.M))
same = [m for m, y, n, sets in theirs if mine.get(m) == (n, sets)]
print(f"mutants in the candidate's output: {len(theirs)}; with the same number of failing tests and the same failing cases in this review's run: {len(same)}")
print(f"differing: {[(m, n, sets, mine.get(m)) for m, y, n, sets in theirs if mine.get(m) != (n, sets)] or 'none'}")
print(f"not caught, the candidate's run: {[m for m, y, n, s in theirs if y == 'NO']}\n")

print("## 5. revision/unit: the revised file at 59ccf00's discovery.ts")
print([l.strip() for l in open(f"{D}/base.txt") if l.startswith("totals")])
