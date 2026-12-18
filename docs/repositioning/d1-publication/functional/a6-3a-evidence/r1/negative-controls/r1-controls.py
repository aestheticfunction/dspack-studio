#!/usr/bin/env python3
"""A6.3a supplemental (R-1): negative controls (unit level), repeated on the corrected head with R-1's own.

The corrections' controls (NC1-NC12, C1-C20, M8) are read, unchanged, from corrections-controls.py beside this script
(its definitions only; its own runner is not executed), with their combined control NC11+C8. R1, R2, R3, R4a, R4b and
R5 remove or misplace the R-1 check. Each control replaces exact passages (each asserted to occur exactly once), runs the A6.3a unit suites
with the R-1 suite and both affected writers' existing suites, records which tests fail and with what first error line,
and restores the file byte for byte (SHA-256 checked), whatever happens.

Usage: r1-controls.py <corrections-controls.py> <out-dir> [ids...]
"""
import hashlib, json, pathlib, subprocess, sys

ROOT = pathlib.Path("/home/user/dspack-studio/apps/composer")
W = ROOT / "experimental/workspace"
BASE = pathlib.Path(sys.argv[1])
OUT = pathlib.Path(sys.argv[2])
ONLY = set(sys.argv[3:])
OUT.mkdir(parents=True, exist_ok=True)
SUITES = [
    "experimental/workspace/a6-3a-promotion-safety.test.ts", "experimental/workspace/a6-3a-corrections.test.ts",
    "experimental/workspace/a6-3a-r1.test.ts", "experimental/workspace/a6-3a-r1-await.test.ts", "experimental/workspace/promotion.test.ts",
    "experimental/workspace/project-agents.test.ts", "experimental/workspace/new-composition.test.ts",
    "experimental/workspace/conversion.test.ts", "experimental/workspace/conversion-corrections.test.ts",
]

# The corrections' control definitions, exactly as committed: from UNKNOWN_LINE to the start of its runner.
base = BASE.read_text()
defs = base[base.index("UNKNOWN_LINE = "):base.index("summary = []")]
ns: dict = {"re": __import__("re")}
exec(defs, ns)
CONTROLS = [(cid, group, what, fname, [(old, new)] if old is not None else None) for cid, group, what, fname, old, new in ns["CONTROLS"]]
fill = ns["fill"]

NC_CHECK = "  const stale = staleDrafts(loaded, draftsToStore(loaded, drafts), store);\n  if (stale) return { ok: false, reason: `${stale}. No composition was made` };\n"
CV_CHECK = "  const stale = staleDrafts(loaded, draftsToStore(loaded, drafts), store);\n  if (stale) return { ok: false, reason: `the draft was not made: ${stale}` };\n"
RECORDED = "  if (!recorded.ok) return { ok: false, reason: `the draft was not made: ${recorded.reason}` };\n"
NC_AWAIT = "  const v = await validated(definition, loaded.binding);\n  if (!v.ok) return { ok: false, reason: v.issues[0]! };\n"
NC_EARLY = "  const stale = staleDrafts(loaded, draftsToStore(loaded, [...loaded.stored.drafts, definition]), store);\n  if (stale) return { ok: false, reason: `${stale}. No composition was made` };\n"
CV_AWAIT = "  const v = await validated(definition, loaded.binding);\n  if (!v.ok) return { ok: false, reason: v.issues[0] ?? \"the loader refused it\" };\n"
CV_EARLY = "  const stale = staleDrafts(loaded, draftsToStore(loaded, [...loaded.stored.drafts, definition]), store);\n  if (stale) return { ok: false, reason: `the draft was not made: ${stale}` };\n"
DRAFTS = "  const drafts = [...loaded.stored.drafts.filter((d) => versionKey(d.id, d.version) !== versionKey(composition.id, composition.version)), composition];\n"

CONTROLS += [
    ("NC11+C8", "original+F-1", "discard: provenance removed although the draft's removal was not stored, and although a definition is stored", "authoring.ts",
     [("  if (gone && written.ok) {", "  if (gone) {"),
      ("    else if (known.promotions.some((p) => p.composition === id) && !storedDefinitionOf(id, store)) {", "    else if (known.promotions.some((p) => p.composition === id)) {")]),
    ("R1", "R-1", "New composition: the check removed (createComposition stores every held draft unchecked)", "new-composition.ts", [(NC_CHECK, "")]),
    ("R2", "R-1", "Convert a screen: the check removed (storeConversion stores every held draft unchecked)", "conversion.ts", [(CV_CHECK, "")]),
    ("R3", "R-1", "Convert a screen: the check moved after the conversion record is written (a refusal leaves a record behind)", "conversion.ts",
     [(CV_CHECK, ""), (RECORDED, RECORDED + CV_CHECK)]),
    ("R4a", "R-1", "New composition: the check moved before the writer's own await (validated)", "new-composition.ts",
     [(NC_CHECK, ""), (NC_AWAIT, NC_EARLY + NC_AWAIT)]),
    ("R4b", "R-1", "Convert a screen: the check moved before the writer's own await (validated)", "conversion.ts",
     [(DRAFTS + CV_CHECK, DRAFTS), (CV_AWAIT, CV_EARLY + CV_AWAIT)]),
    ("R5", "R-1", "the shared check disabled (staleDrafts never refuses, in every writer that uses it)", "authoring.ts",
     [("    if (!theirs || !samePromotion(mine, theirs)) return outOfDate(loaded);", "    void theirs;")]),
]

summary = []
for cid, group, what, fname, edits in CONTROLS:
    if ONLY and cid not in ONLY:
        continue
    path = W / fname
    original = path.read_bytes()
    digest = hashlib.sha256(original).hexdigest()
    text = original.decode()
    if edits is None:
        old, new = fill(cid, text)
        edits = [(old, new)] if old is not None else [("\0missing\0", "")]
    counts = [text.count(o) for o, _ in edits]
    if any(c != 1 for c in counts):
        summary.append({"id": cid, "group": group, "what": what, "error": f"passage counts {counts}"})
        print(cid, "ERROR passage counts", counts, flush=True)
        continue
    mutated = text
    for o, n in edits:
        mutated = mutated.replace(o, n)
    report = OUT / f"{cid}.json"
    try:
        path.write_text(mutated)
        proc = subprocess.run(["npx", "vitest", "run", *SUITES, "--reporter=json", f"--outputFile={report}"], cwd=ROOT, capture_output=True, text=True, timeout=1500)
    finally:
        path.write_bytes(original)
        assert hashlib.sha256(path.read_bytes()).hexdigest() == digest, f"{fname} not restored"
    d = json.loads(report.read_text())
    failed, harness = [], []
    for f in d["testResults"]:
        if f.get("status") == "failed" and not f["assertionResults"]:
            harness.append(f["name"].split("/apps/composer/")[-1] + ": " + (f.get("message") or "")[:200])
        for t in f["assertionResults"]:
            if t["status"] not in ("passed", "skipped", "pending"):
                msg = next((l.strip() for m in t["failureMessages"] for l in m.split("\n") if "Error" in l), "")[:220]
                failed.append({"file": f["name"].split("/")[-1], "test": " > ".join(t["ancestorTitles"] + [t["title"]]), "first": msg})
    kinds = sorted({(f["first"].split(":")[0] if f["first"] else "?") for f in failed})
    summary.append({"id": cid, "group": group, "what": what, "file": fname, "exit": proc.returncode, "tests": d["numTotalTests"], "failed": d["numFailedTests"], "error_kinds": kinds, "harness_errors": harness, "caught_by": failed})
    print(cid, what, "->", d["numFailedTests"], "of", d["numTotalTests"], "fail", kinds, flush=True)

(OUT / "summary.json").write_text(json.dumps(summary, indent=2) + "\n")
lines = []
for e in summary:
    lines.append(f"{e['id']}  [{e['group']}]  {e['what']}")
    if "error" in e:
        lines.append(f"     ERROR: {e['error']}")
        continue
    lines.append(f"     source: experimental/workspace/{e['file']}; {e['failed']} of {e['tests']} tests fail (exit {e['exit']}); error kinds {e['error_kinds']}{'' if e['failed'] else '  <-- NOT CAUGHT'}")
    for h in e["harness_errors"]:
        lines.append(f"     HARNESS: {h}")
    for f in e["caught_by"][:6]:
        lines.append(f"       - {f['file']}: {f['test'][:160]}")
        lines.append(f"           {f['first'][:170]}")
    if len(e["caught_by"]) > 6:
        lines.append(f"       … and {len(e['caught_by']) - 6} more")
(OUT / "summary.txt").write_text("\n".join(lines) + "\n")
print("restored; summary written", flush=True)
