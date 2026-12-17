#!/usr/bin/env python3
"""A6.3a independent review: a bounded mutation campaign.

Each mutant is one textual change to the candidate's source in the review's own scratch worktree (never the branch).
For each: apply (the old text must occur exactly once), run the implementer's focused unit suite and the review's own
unit probes, record which tests fail and whether each failure is an assertion (the detector's intended failure) or a
compile/harness error, then restore the file from git and verify the worktree's tracked files are unchanged.
Usage: mutation-campaign.py <worktree> <out.json>
"""
import hashlib, json, os, subprocess, sys, tempfile

WT, OUT = sys.argv[1], sys.argv[2]
APP = os.path.join(WT, "apps/composer")
W = "experimental/workspace/"
SUITES = {
    "implementer": [W + "a6-3a-promotion-safety.test.ts"],
    "review": [W + "zz-review-a-states.test.ts", W + "zz-review-b-writers.test.ts", W + "zz-review-c-enforcement.test.ts", W + "zz-review-e-sample-nostorage.test.ts"],
}
M = [
 ("M1", "fail-open unknown state", "runtime.ts",
  'if (!state.known) return originOf(loaded, versionKey(definition.id, definition.version)) === "packaged" ? [] : [unreadablePromotions(loaded)];',
  'if (!state.known) return [];'),
 ("M2", "stale loaded promotion information (the gate never re-reads the record)", "runtime.ts",
  '  if (store === null) return { known: true, promotions: held };\n  let now',
  '  if (store === null || store !== null) return (loaded.stored.status.promotions ?? "ok") === "ok" || loaded.stored.status.promotions === "missing" ? { known: true, promotions: held } : { known: false, status: loaded.stored.status.promotions as "malformed" };\n  let now'),
 ("M3", "missing late approval check", "authoring.ts",
  '  const late = await promotionBlockers(loaded, draft, store);',
  '  const late: string[] = [];'),
 ("M4", "unsafe promotion write (an unreadable record is replaced)", "authoring.ts",
  '  if (now && now.status !== "ok" && now.status !== "missing") return { ok: false, reason: `${unreadablePromotions(loaded).replace(/^./, (c) => c.toLowerCase()).replace(/\\.$/, "")}, so nothing was made` };',
  ''),
 ("M5", "a draft is made although its provenance could not be saved", "authoring.ts",
  '  if (!recorded.ok && store) return { ok: false, reason: "its block information could not be saved on this device, so nothing was made" };',
  ''),
 ("M6", "unsafe discard sequencing (provenance removed although the draft could not be removed)", "authoring.ts",
  '  if (gone && written.ok) {\n    const now = store ? readRecord("promotions", store) : null;',
  '  if (gone) {\n    const now = store ? readRecord("promotions", store) : null;'),
 ("M7", "discard replaces a record it could not read", "authoring.ts",
  '    if (now && now.status !== "ok" && now.status !== "missing") provenance = `${unreadablePromotions(loaded)} It was left as it is.`;\n    else {',
  '    {'),
 ("M8", "incorrect packaged-origin exemption (an own project's versions can be packaged)", "runtime.ts",
  None, None),  # filled below from the source
 ("M9", "the packaged Sample is blocked too (exemption removed)", "runtime.ts",
  'if (!state.known) return originOf(loaded, versionKey(definition.id, definition.version)) === "packaged" ? [] : [unreadablePromotions(loaded)];',
  'if (!state.known) return [unreadablePromotions(loaded)];'),
 ("M10", "loss of provenance: promote writes this tab's copy, not the stored record", "authoring.ts",
  '  const promotions = [...(now ? now.value.promoted : (loaded.stored.promotions ?? [])).filter((p) => p.composition !== composition.id), promotion];',
  '  const promotions = [...(loaded.stored.promotions ?? []).filter((p) => p.composition !== composition.id), promotion];'),
 ("M11", "loss of provenance: discard writes this tab's copy, not the stored record", "authoring.ts",
  '      const recorded = now ? now.value.promoted : (promotions ?? []);',
  '      const recorded = promotions ?? [];'),
 ("M12", "entries the record gained since load are not counted by the gate", "runtime.ts",
  '  return { known: true, promotions: [...held, ...stored.filter((p) => !mine.has(p.composition))] };',
  '  return { known: true, promotions: [...held] };'),
 ("M13", "storage that refuses the read is treated as never promoted", "runtime.ts",
  '  if (now !== "ok" && now !== "missing") return { known: false, status: now };',
  '  if (now !== "ok" && now !== "missing" && now !== "unavailable") return { known: false, status: now };'),
 ("M14", "the first approval gate reads this tab's copy only (no store)", "authoring.ts",
  '  const unresolved = await promotionBlockers(loaded, draft, store);',
  '  const unresolved = await promotionBlockers({ ...loaded, source: undefined }, draft, undefined);'),
 ("M15", "discovery does not consult the promotion gate", "discovery.ts",
  'promotionBlockers: await promotionBlockers(ctx.loaded, c), origin',
  'promotionBlockers: [], origin'),
 ("M16", "the loaded library does not remember its store (no re-read by default)", "runtime.ts",
  None, None),
]

def sh(cmd, cwd, env=None, timeout=900):
    return subprocess.run(cmd, cwd=cwd, env=env, capture_output=True, text=True, timeout=timeout)

def sha(p):
    return hashlib.sha256(open(p, "rb").read()).hexdigest()

def run(files):
    out = tempfile.mktemp(suffix=".json")
    r = sh(["npx", "vitest", "run", *files, "--reporter=json", "--outputFile", out], APP, env={**os.environ, "REVIEW_OUT": ""})
    try:
        d = json.load(open(out))
    except Exception:
        return {"error": (r.stdout + r.stderr)[-600:]}
    failed = []
    for f in d["testResults"]:
        if f.get("status") == "failed" and not f["assertionResults"]:
            failed.append({"test": os.path.basename(f["name"]) + " (file did not run)", "message": (f.get("message") or "")[:200], "kind": "compile-or-harness"})
        for t in f["assertionResults"]:
            if t["status"] == "failed":
                m = (t["failureMessages"][0] if t["failureMessages"] else "").split("\n")[0]
                failed.append({"test": t["fullName"], "message": m[:220], "kind": "assertion" if m.startswith("AssertionError") else "other"})
    return {"total": d["numTotalTests"], "failed": d["numFailedTests"], "passed": d["numPassedTests"], "failures": failed}

results = []
base = {k: run(v) for k, v in SUITES.items()}
results.append({"id": "baseline", "what": "the candidate, unmutated", "suites": {k: {x: v.get(x) for x in ("total", "failed", "passed", "error")} for k, v in base.items()}})
print(json.dumps(results[-1]), flush=True)
for mid, what, name, old, new in M:
    path = os.path.join(APP, W, name)
    src = open(path).read()
    if mid == "M8":
        import re
        m = re.search(r'export function originOf\([^\n]*\n(\s+if \(ownProject\(loaded\)\) return "device";\n)', src)
        old, new = (m.group(1), "") if m else (None, None)
    if mid == "M16":
        old = "    source: store,\n" if src.count("    source: store,\n") == 1 else None
        new = "    source: undefined,\n"
    before = sha(path)
    if old is None or src.count(old) != 1:
        results.append({"id": mid, "what": what, "file": name, "applied": False, "why": "the text to change does not occur exactly once" if old else "pattern not found"})
        print(json.dumps(results[-1]), flush=True)
        continue
    open(path, "w").write(src.replace(old, new))
    try:
        got = {k: run(v) for k, v in SUITES.items()}
    finally:
        sh(["git", "checkout", "--", os.path.relpath(path, WT)], WT)
    restored = sha(path) == before and sh(["git", "diff", "--quiet"], WT).returncode == 0
    entry = {"id": mid, "what": what, "file": name, "applied": True, "old": old, "new": new, "restoredByteForByte": restored, "suites": {}}
    for k, g in got.items():
        f = g.get("failures", [])
        entry["suites"][k] = {"total": g.get("total"), "failed": g.get("failed"), "error": g.get("error"), "kinds": {x: sum(1 for t in f if t["kind"] == x) for x in ("assertion", "other", "compile-or-harness")}, "examples": f[:4]}
    results.append(entry)
    print(json.dumps({"id": mid, "restored": restored, **{k: (v["failed"], v["kinds"]) for k, v in entry["suites"].items()}}), flush=True)
    json.dump(results, open(OUT, "w"), indent=1, ensure_ascii=False)
json.dump(results, open(OUT, "w"), indent=1, ensure_ascii=False)
