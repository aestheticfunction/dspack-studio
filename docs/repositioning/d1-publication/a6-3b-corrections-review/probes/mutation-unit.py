#!/usr/bin/env python3
"""REVIEW-ONLY (second round). Single-change mutants of the lines corrections F-1 and F-3 touched at 14d14c3 and of the
function F-1 relies on, plus the first review's S04 and S05. Each is applied in a scratch worktree, run against (a) the
round's own unit tests (a6-3b-corrections.test.ts) and (b) A6.3b's earlier unit tests, and restored. A build that requires
generated contracts must have been made in the worktree first (pnpm build:contracts).
Usage: mutation-unit.py <scratch-worktree> <out-dir>"""
import json, subprocess, sys, pathlib, re
W = pathlib.Path(sys.argv[1]); O = pathlib.Path(sys.argv[2]); O.mkdir(parents=True, exist_ok=True)
C = W / "apps/composer"; E = "experimental/"
NEW = [E + "portability/a6-3b-corrections.test.ts"]
OLD = [E + "portability/a6-3b-restore.test.ts", E + "portability/a6-3b-save.test.ts", E + "portability/a6-3b-words.test.ts", E + "workspace/a6-3b-context.test.ts", E + "workspace/a6-3b-rd5.test.ts"]
S, RT, WD = E + "portability/save-copy.ts", E + "workspace/runtime.ts", E + "portability/words.ts"
M = [
 ("K1", S, "F-1 removed: Save a copy never asks whether the record is expected (the candidate's NC-F1)",
  'const expectedMissing = promotionsRead(store).status === "expected-missing";', 'const expectedMissing = false as boolean;'),
 ("K2", S, "F-1: the status is computed, but the saver is still handed the plain read (an empty record)",
  'promotions: expectedMissing ? EXPECTED_MISSING : readRecord("promotions", store),', 'promotions: readRecord("promotions", store),'),
 ("K3", S, "F-1: the record handed to the saver for an expected-missing record reads as genuinely missing",
  'const EXPECTED_MISSING: ReadResult<StoredPromotions> = { status: "unavailable", value: { promoted: [] } };', 'const EXPECTED_MISSING = { status: "missing", value: { promoted: [] } } as unknown as ReadResult<StoredPromotions>;'),
 ("K4", S, "F-1: the stop does not carry the status expected-missing (details would say unavailable)",
  'const stops: CopyStop[] = result.stops.map((s) => (expectedMissing && s.code === "promotions-unreadable" ? { code: "promotions-unreadable", status: "expected-missing" } : s));', 'const stops: CopyStop[] = result.stops;'),
 ("K5", S, "F-1 widened: every missing promotions record stops the save, made here or restored (the candidate's NC-F1b)",
  'const expectedMissing = promotionsRead(store).status === "expected-missing";', 'const expectedMissing = ["expected-missing", "missing"].includes(promotionsRead(store).status);'),
 ("K6", S, "F-1: the fallback file is named as a full copy",
  'fallback: { text: plainText, filename: fallbackName(project.name), bytes: bytesOf(plainText) }', 'fallback: { text: plainText, filename: exportFilename(project.name), bytes: bytesOf(plainText) }'),
 ("K7", S, "F-1: the blocked state carries no stop",
  'return { kind: "blocked", name: project.name, stops, names,', 'return { kind: "blocked", name: project.name, stops: [], names,'),
 ("K8", S, "F-1 widened to an optional record: a restored project's missing conversions record also stops the save",
  'conversions: readRecord("conversions", store) };', 'conversions: readRecord("restore", store).status !== "missing" && readRecord("conversions", store).status === "missing" ? (EXPECTED_MISSING as never) : readRecord("conversions", store) };'),
 ("K9", RT, "RD-5 removed at its source: a restored project's missing promotions record reads as genuinely missing",
  'return readRecord("restore", store).status === "missing" ? { status: "missing", promoted: [] } : { status: "expected-missing" };', 'return { status: "missing", promoted: [] };'),
 ("K10", RT, "RD-5 only for a readable restore record: an unreadable restore record makes the missing record genuine",
  'return readRecord("restore", store).status === "missing" ? { status: "missing", promoted: [] } : { status: "expected-missing" };', 'return readRecord("restore", store).status !== "ok" ? { status: "missing", promoted: [] } : { status: "expected-missing" };'),
 ("S04", S, "first review's S04: qualifications dropped from the prepared copy",
  '    qualifications: result.qualifications,\n    notes: result.notes,', '    qualifications: [],\n    notes: result.notes,'),
 ("S05", S, "first review's S05: notes dropped from the prepared copy (survived every test at 6c9f2fe)",
  '    qualifications: result.qualifications,\n    notes: result.notes,', '    qualifications: result.qualifications,\n    notes: [],'),
 ("W1", WD, "F-3: the unexpected-failure sentence no longer says the chosen file is not affected",
  'unexpected: { text: "The restore stopped because of a problem Composer didn’t expect. The file you chose is not affected.",', 'unexpected: { text: "The restore stopped because of a problem Composer didn’t expect.",'),
]
def run(tests):
    p = subprocess.run(["npx", "vitest", "run", *tests], cwd=C, capture_output=True, text=True)
    out = re.sub(r"\x1b\[[0-9;]*m", "", p.stdout + p.stderr)
    failed = re.search(r"Tests\s+(\d+) failed", out); passed = re.search(r"Tests\s+.*?(\d+) passed", out)
    names = sorted(set(m.split(" > ")[1][:60] for m in re.findall(r"FAIL\s+\S+\.test\.ts > ([^\n]+)", out) if " > " in ("x > " + m)))
    names = sorted(set(re.sub(r"\s+", " ", m)[:70] for m in re.findall(r"FAIL\s+\S+\.test\.ts > ([^\n>]+)", out)))
    return p.returncode, int(failed.group(1)) if failed else 0, int(passed.group(1)) if passed else 0, names, out
base = {}
for label, tests in (("new", NEW), ("old", OLD)):
    rc, f, p, _, _ = run(tests); base[label] = (rc, f, p); print(f"baseline {label}: exit {rc}, {p} passed, {f} failed", flush=True); assert rc == 0
results = []
for mid, path, what, old, new in M:
    file = C / path; src = file.read_text()
    if src.count(old) != 1:
        results.append({"id": mid, "file": path, "what": what, "result": f"NOT APPLIED (pattern found {src.count(old)} times)"}); print(mid, "NOT APPLIED", src.count(old)); continue
    file.write_text(src.replace(old, new))
    try:
        res = {"id": mid, "file": path, "what": what}
        for label, tests in (("new", NEW), ("old", OLD)):
            rc, f, p, names, out = run(tests)
            res[label] = {"exit": rc, "failed": f, "passed": p, "failing": names}
            if rc != 0 and f == 0: (O / f"{mid}-{label}-output.txt").write_text(out[-4000:]); res[label]["note"] = "failed without a failed test"
        res["result"] = "CAUGHT" if (res["new"]["exit"] or res["old"]["exit"]) else "SURVIVED"
    finally:
        file.write_text(src)
    results.append(res); print(mid, res["result"], f"new {res['new']['failed']} failed, old {res['old']['failed']} failed", flush=True)
assert subprocess.run(["git", "status", "--porcelain", "--", "apps/composer"], cwd=W, capture_output=True, text=True).stdout.strip() == "", "worktree not restored"
(O / "unit-campaign.json").write_text(json.dumps(results, indent=1))
lines = [f"baseline: the round's tests {base['new'][2]} passed; A6.3b's earlier unit tests {base['old'][2]} passed", f"{len(results)} mutants: {sum(r['result']=='CAUGHT' for r in results)} caught, {sum(r['result']=='SURVIVED' for r in results)} survived, {sum(r['result'].startswith('NOT') for r in results)} not applied", ""]
for r in results:
    lines.append(f"{r['id']:4} {r['result']:9} {r['file'].split('/')[-1]}: {r['what']}")
    for label, title in (("new", "a6-3b-corrections.test.ts"), ("old", "A6.3b's earlier unit tests")):
        if label in r: lines.append(f"       {title}: {r[label]['failed']} failed, {r[label]['passed']} passed" + (f" [{'; '.join(r[label]['failing'])}]" if r[label]["failing"] else ""))
(O / "unit-campaign.txt").write_text("\n".join(lines) + "\n"); print("\n".join(lines[:2]))
