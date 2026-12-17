#!/usr/bin/env python3
"""A6.3a independent review: for the mutants whose failure count is close to the baseline's, the exact tests.

The campaign (mutation-campaign.py) keeps counts and a few examples. The review's own probes fail 10 tests on the
unmutated candidate (the reproductions of F-1, L-3 and L-4), so a count alone does not say which tests a mutant newly
fails or newly passes. This script applies each of three mutants again, runs both suites, and lists the tests whose
outcome differs from the unmutated candidate. Each file is restored from git and verified.
Usage: mutation-detail.py <worktree> <out.json>
"""
import hashlib, json, os, re, subprocess, sys, tempfile

WT, OUT = sys.argv[1], sys.argv[2]
APP = os.path.join(WT, "apps/composer")
W = "experimental/workspace/"
FILES = [W + "a6-3a-promotion-safety.test.ts", W + "zz-review-a-states.test.ts", W + "zz-review-b-writers.test.ts", W + "zz-review-c-enforcement.test.ts", W + "zz-review-e-sample-nostorage.test.ts"]
M = [
 ("M8", "an own project's versions can be packaged (the own-project line of originOf removed)", "runtime.ts", None, ""),
 ("M10", "promote writes this tab's copy, not the stored record", "authoring.ts",
  '  const promotions = [...(now ? now.value.promoted : (loaded.stored.promotions ?? [])).filter((p) => p.composition !== composition.id), promotion];',
  '  const promotions = [...(loaded.stored.promotions ?? []).filter((p) => p.composition !== composition.id), promotion];'),
 ("M11", "discard writes this tab's copy, not the stored record", "authoring.ts",
  '      const recorded = now ? now.value.promoted : (promotions ?? []);',
  '      const recorded = promotions ?? [];'),
]

def sh(cmd, cwd):
    return subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, timeout=900)

def sha(p):
    return hashlib.sha256(open(p, "rb").read()).hexdigest()

def run():
    out = tempfile.mktemp(suffix=".json")
    sh(["npx", "vitest", "run", *FILES, "--reporter=json", "--outputFile", out], APP)
    d = json.load(open(out))
    got = {}
    for f in d["testResults"]:
        suite = "implementer" if "a6-3a-promotion-safety" in f["name"] else "review"
        for t in f["assertionResults"]:
            first = (t["failureMessages"][0] if t["failureMessages"] else "").split("\n")[0]
            got[suite + " | " + t["fullName"]] = (t["status"], first[:240])
    return got

base = run()
res = [{"id": "baseline", "tests": len(base), "failing": sorted(k for k, v in base.items() if v[0] == "failed")}]
for mid, what, name, old, new in M:
    path = os.path.join(APP, W, name)
    src = open(path).read()
    if mid == "M8":
        m = re.search(r'export function originOf\([^\n]*\n(\s+if \(ownProject\(loaded\)\) return "device";\n)', src)
        old = m.group(1) if m else None
    assert old and src.count(old) == 1, mid
    before = sha(path)
    open(path, "w").write(src.replace(old, new))
    try:
        got = run()
    finally:
        sh(["git", "checkout", "--", os.path.relpath(path, WT)], WT)
    restored = sha(path) == before and sh(["git", "diff", "--quiet"], WT).returncode == 0
    newly_failing = [{"test": k, "first": got[k][1], "assertion": got[k][1].startswith("AssertionError")} for k in sorted(got) if got[k][0] == "failed" and base.get(k, ("",))[0] != "failed"]
    newly_passing = sorted(k for k in got if got[k][0] == "passed" and base.get(k, ("",))[0] == "failed")
    res.append({"id": mid, "what": what, "file": name, "restoredByteForByte": restored, "newlyFailing": newly_failing, "newlyPassing": newly_passing})
    print(mid, "restored", restored, "newly failing", len(newly_failing), "newly passing", len(newly_passing), flush=True)
    json.dump(res, open(OUT, "w"), indent=1, ensure_ascii=False)
json.dump(res, open(OUT, "w"), indent=1, ensure_ascii=False)
