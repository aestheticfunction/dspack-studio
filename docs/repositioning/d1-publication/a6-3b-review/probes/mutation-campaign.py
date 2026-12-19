#!/usr/bin/env python3
"""REVIEW-ONLY. Single-change mutants of A6.3b's product code at 6c9f2fe, each applied in a scratch worktree, run
against A6.3b's own unit tests (and, with --wide, A6.2's and A6.3a's portability and workspace tests), and restored.
Nothing here touches PR #196 or any tracked branch.  Usage: mutation-campaign.py <scratch-worktree> <out-dir>"""
import json, subprocess, sys, pathlib, re
W = pathlib.Path(sys.argv[1]); O = pathlib.Path(sys.argv[2]); O.mkdir(parents=True, exist_ok=True)
C = W / "apps/composer"; E = "experimental/"
TESTS = [E + "portability/a6-3b-restore.test.ts", E + "portability/a6-3b-save.test.ts", E + "portability/a6-3b-words.test.ts", E + "workspace/a6-3b-context.test.ts", E + "workspace/a6-3b-rd5.test.ts"]
R, S, RT, CX, LK, ST, AU = (E + "portability/restore.ts", E + "portability/save-copy.ts", E + "workspace/runtime.ts", E + "workspace/context.ts", E + "portability/locks.ts", E + "workspace/storage.ts", E + "workspace/authoring.ts")
M = [
 ("R01", R, "commit: a duplicate answer treated as a definite refusal (content would be rolled back)",
  'if (!add.ok && add.code === "duplicate") return { kind: "unconfirmed" };', 'if (!add.ok && add.code === "duplicate") return { kind: "definite", failure: { reason: "write" } };'),
 ("R02", R, "commit: an absent id after an unconfirmed add treated as a definite refusal",
  '    return { kind: "did-not-finish" };\n  }\n  if (!sameEntry(found, entry))', '    return { kind: "definite", failure: { reason: "write" } };\n  }\n  if (!sameEntry(found, entry))'),
 ("R03", R, "commit: an unreadable registry after the add treated as a definite refusal",
  '  const first = readRegistry(deps.base);\n  if (!first.readable) return { kind: "unconfirmed" };', '  const first = readRegistry(deps.base);\n  if (!first.readable) return { kind: "definite", failure: { reason: "write" } };'),
 ("R04", R, "commit: a foreign entry under the id accepted as the restore's own",
  '  if (!sameEntry(found, entry)) return { kind: "unconfirmed" };\n  await deps.wait', '  await deps.wait'),
 ("R05", R, "commit: no settled second read (an entry that vanishes is reported restored)",
  '  if (!settled) return { kind: "did-not-finish" };', '  if (!settled) return { kind: "restored" };'),
 ("R06", R, "commit: content not checked after the entry is settled",
  'if (keys.some((k) => deps.base.getItem(k) === null)) return { kind: "content-missing" };', 'if (false as boolean) return { kind: "content-missing" };'),
 ("R07", R, "commit: a second add when the first could not be confirmed",
  '    // RD-1: the add answered ok or could not confirm, and the id is absent: preserved; no second add.\n    return { kind: "did-not-finish" };', '    deps.add(entry);\n    return { kind: "did-not-finish" };'),
 ("R08", R, "restore: proceeds without Web Locks",
  '  if (!locks) return no("no-locks");', '  if (!locks) return no("storage");'),
 ("R09", R, "restore: an unreadable project list does not stop it",
  '  if (!registry.readable) return no("registry-unreadable");\n  let id = "";', '  let id = "";'),
 ("R10", R, "restore: an id already listed or holding keys is reused",
  'if (PROJECT_ID.test(candidate) && !entryOf(registry, candidate) && !anyKeyOf(deps.base, candidate)) id = candidate;', 'if (PROJECT_ID.test(candidate)) id = candidate;'),
 ("R11", R, "staged: the verify step skipped (keys changed while staging are committed)",
  'if (written.some((x) => base.getItem(x.key) !== x.text)) return rollback({ reason: "changed" });', 'if (false as boolean) return rollback({ reason: "changed" });'),
 ("R12", R, "staged: an unconfirmed commit rolls the content back",
  '    case "unconfirmed":\n      setJournal(base, { ...marked, stage: "unconfirmed" });\n      return { kind: "unconfirmed", id, name };', '    case "unconfirmed":\n      return rollback({ reason: "write" });'),
 ("R13", R, "staged: did-not-finish rolls the content back",
  '    case "did-not-finish":\n      return { kind: "did-not-finish", id, name };\n    case "content-missing":\n      return { kind: "content-missing", id, name };\n    case "restored": {', '    case "did-not-finish":\n      return rollback({ reason: "write" });\n    case "content-missing":\n      return { kind: "content-missing", id, name };\n    case "restored": {'),
 ("R14", R, "staged: the journal is left behind after a confirmed restore",
  '    case "restored": {\n      dropKey(base, journalKey(id));', '    case "restored": {'),
 ("R15", R, "staged: the journal records no digests",
  'const keys = await Promise.all(written.map(async (w) => ({ key: w.key, sha256: await deps.digest(w.text) })));', 'const keys = await Promise.all(written.map(async (w) => ({ key: w.key, sha256: await deps.digest("") })));'),
 ("R16", R, "staged: conversions keep the saving project's id",
  'plan.records.conversions.map((c) => ({ ...c, project: id }))', 'plan.records.conversions.map((c) => ({ ...c }))'),
 ("R17", R, "staged: the promotions record is not written when there are none",
  '    () => writeKind(base, id, "promotions", { promoted: plan.records.promotions.map((p) => ({ ...p })) }, written),', '    () => (plan.records.promotions.length ? writeKind(base, id, "promotions", { promoted: plan.records.promotions.map((p) => ({ ...p })) }, written) : null),'),
 ("R18", R, "rollback: the journal is not marked before removal",
  '    setJournal(base, { ...journal, stage: "rollback-incomplete", keys: [] });\n    const left = [...new Set(written.map((w) => w.key))]', '    const left = [...new Set(written.map((w) => w.key))]'),
 ("R19", R, "sweep: staged content is removed",
  'if (j.stage === "staging" || j.stage === "rollback-incomplete") {\n        if (!locks) return null;', 'if (j.stage === "staging" || j.stage === "staged" || j.stage === "rollback-incomplete") {\n        if (!locks) return null;'),
 ("R20", R, "sweep: unconfirmed content is removed",
  'if (j.stage === "staging" || j.stage === "rollback-incomplete") {\n        if (!locks) return null;', 'if (j.stage === "staging" || j.stage === "unconfirmed" || j.stage === "rollback-incomplete") {\n        if (!locks) return null;'),
 ("R21", R, "sweep: removes without Web Locks",
  '        if (!locks) return null;\n        const left = ownKeys(id)', '        const left = ownKeys(id)'),
 ("R22", R, "sweep: looks without taking the restore's lock",
  '    if (locks) {\n      const held = await locks.ifAvailable(restoreLock(id), look);\n      if (held.granted && held.value) rows.push(held.value);\n    } else {', '    if (false as boolean) {\n      const held = await locks!.ifAvailable(restoreLock(id), look);\n      if (held.granted && held.value) rows.push(held.value);\n    } else {'),
 ("R23", R, "sweep: cleans although the project list cannot be read",
  '      if (!registry.readable) {\n        registryUnreadable = true;\n        return null;\n      }', ''),
 ("R24", R, "sweep: a listed project's staging journal has its content removed",
  '      if (entryOf(registry, id)) {\n        if (locks) dropKey(base, journalKey(id));\n        return null;\n      }', ''),
 ("R25", R, "sweep: an unreadable journal is treated as removable when listed",
  'removable: !!locks && registry.readable && !entryOf(registry, id) };', 'removable: !!locks };'),
 ("R26", R, "sweep: orphans offered without a vocabulary",
  '    if (vocab === null) continue;\n    rows.push({ kind: "orphan"', '    rows.push({ kind: "orphan"'),
 ("R27", R, "sweep: content-missing said for unbound imported projects too",
  "if (typeof p.id !== \"string\" || p.source?.kind !== \"imported\" || !p.source.compositions) continue;", "if (typeof p.id !== \"string\" || p.source?.kind !== \"imported\") continue;"),
 ("R28", R, "finish: digests not compared",
  'if (text === null || (await deps.digest(text)) !== k.sha256) return { kind: "refused", id, why: "content-changed" };', 'if (text === null) return { kind: "refused", id, why: "content-changed" };'),
 ("R29", R, "finish: a listed id is not refused",
  '    if (entryOf(registry, id)) return { kind: "refused", id, why: "listed" };\n    const record = readRecord("restore", store);', '    const record = readRecord("restore", store);'),
 ("R30", R, "finish: an unreadable journal is ignored",
  '    if (journal.status !== "missing" && (journal.status !== "ok" || journal.value.id !== id)) return { kind: "refused", id, why: "journal-unreadable" };', ''),
 ("R31", R, "finish: the four records are not required to read",
  '    for (const kind of ["promotions", "versions", "drafts", "conversions"] as const) if (readRecord(kind, store).status !== "ok") return { kind: "refused", id, why: "content-unreadable" };', ''),
 ("R32", R, "finish: binding not taken from the restore record",
  'source: sourceOf(r.reference), createdAt: now', 'source: sourceOf(null), createdAt: now'),
 ("R33", R, "remove: a listed id is not refused",
  '    if (entryOf(registry, id)) return { kind: "refused", id, why: "listed" };\n    const journal = journalKey(id);', '    const journal = journalKey(id);'),
 ("R34", R, "remove: an unreadable project list is not refused",
  '    if (!registry.readable) return { kind: "refused", id, why: "registry-unreadable" };\n    if (entryOf(registry, id)) return { kind: "refused", id, why: "listed" };\n    const journal = journalKey(id);', '    if (entryOf(registry, id)) return { kind: "refused", id, why: "listed" };\n    const journal = journalKey(id);'),
 ("R35", R, "remove: the journal goes first",
  '    const left = [...restoreKeys(id).plain, ...workspace].filter((k) => !dropKey(base, k));', '    dropKey(base, journal);\n    const left = [...restoreKeys(id).plain, ...workspace].filter((k) => !dropKey(base, k));'),
 ("R36", R, "restore record: binding written when the plan has none",
  'reference: plan.binding?.reference ?? null,', 'reference: plan.binding?.reference ?? "astryx",'),
 ("R37", R, "source: every restored project bound",
  '(reference ? { kind: "imported", compositions: { reference } } : { kind: "imported" })', '({ kind: "imported", compositions: { reference: reference ?? "astryx" } })'),
 ("S01", S, "save: the drafts record is not an input of the D8 comparison",
  '...["versions", "drafts", "promotions", "conversions", "restore"].map((k) => read(base, `${NAMESPACE}project.${id}.${k}`)),', '...["versions", "promotions", "conversions", "restore"].map((k) => read(base, `${NAMESPACE}project.${id}.${k}`)),'),
 ("S02", S, "save: the registry entry is not an input of the D8 comparison",
  '    entry === "unreadable" ? "<unreadable>" : JSON.stringify(entry),\n', ''),
 ("S03", S, "save: inputs that moved during preparation are accepted",
  '    if (before === after) return { ...prepared, inputs: after };', '    return { ...prepared, inputs: after };'),
 ("S04", S, "save: qualifications dropped from the prepared copy",
  '    qualifications: result.qualifications,\n    notes: result.notes,', '    qualifications: [],\n    notes: result.notes,'),
 ("S05", S, "save: notes dropped from the prepared copy",
  '    qualifications: result.qualifications,\n    notes: result.notes,', '    qualifications: result.qualifications,\n    notes: [],'),
 ("S06", S, "save: an agent project is saved",
  '  if (project.source.kind === "agent") return { kind: "unavailable", why: "agent" };\n', ''),
 ("S07", S, "save: a restored project's binding is not read (compositions left out silently)",
  'const ref = source.kind === "reference" ? source.referenceId : source.kind === "imported" ? source.compositions?.reference : undefined;', 'const ref = source.kind === "reference" ? source.referenceId : undefined;'),
 ("S08", S, "save: the restore record's history is not carried",
  '  const history = historyForSave(packaged.baseSha256, restored);', '  const history = historyForSave(packaged.baseSha256, null);'),
 ("S09", S, "save: a blocked save carries the full text as its fallback",
  'fallback: { text: plainText, filename: fallbackName(project.name), bytes: bytesOf(plainText) }', 'fallback: { text: plainText + " ", filename: exportFilename(project.name), bytes: bytesOf(plainText) }'),
 ("P01", RT, "RD-5: a restored project's missing promotions record reads as never promoted",
  'return readRecord("restore", store).status === "missing" ? { status: "missing", promoted: [] } : { status: "expected-missing" };', 'return { status: "missing", promoted: [] };'),
 ("P02", RT, "RD-5: every missing promotions record reads as expected-missing (existing projects held)",
  'return readRecord("restore", store).status === "missing" ? { status: "missing", promoted: [] } : { status: "expected-missing" };', 'return { status: "expected-missing" };'),
 ("P03", AU, "RD-5: the protected writers read the record plainly",
  '  const now = promotionsRead(store);', '  const now = ((r) => (r.status === "ok" ? { status: "ok" as const, promoted: r.value.promoted } : r.status === "missing" ? { status: "missing" as const, promoted: [] as [] } : { status: r.status }))(readRecord("promotions", store)) as ReturnType<typeof promotionsRead>;'),
 ("C01", CX, "context: an inherited (not own) reference binds",
  '!Object.prototype.hasOwnProperty.call(member, "reference")', '!("reference" in (member as object))'),
 ("C02", CX, "context: an array member binds",
  '|| Array.isArray(member) ||', '||'),
 ("C03", CX, "context: imported projects never bound",
  'project.source.kind === "imported" ? restoredReference(project.source.compositions) : undefined', 'undefined'),
 ("L01", LK, "locks: ifAvailable runs the work when the lock is not granted",
  '        if (lock === null) return;\n        ran = true;', '        ran = true;'),
 ("L02", LK, "locks: exclusive does not wait (asks ifAvailable)",
  'await manager.request(name, { mode: "exclusive" }, async () => {', 'await manager.request(name, { mode: "exclusive", ifAvailable: true }, async () => {'),
 ("T01", ST, "storage: the journal validator accepts any stage",
  'if (!(["staging", "staged", "unconfirmed", "rollback-incomplete"] as const).includes(data.stage as never)) return no("an unknown stage");', ''),
 ("T02", ST, "storage: restoreKeys omits the block provenance key",
  'plain: ["vocab", "examples", "flows", "blocks"].map', 'plain: ["vocab", "examples", "flows"].map'),
 ("T03", ST, "storage: restoreKeys omits the restore record",
  'records: ["promotions", "versions", "drafts", "conversions", "restore"].map', 'records: ["promotions", "versions", "drafts", "conversions"].map'),
]
wide = "--wide" in sys.argv
results = []
def run(tests):
    p = subprocess.run(["npx", "vitest", "run", *tests], cwd=C, capture_output=True, text=True)
    out = p.stdout + p.stderr
    out = re.sub(r"\x1b\[[0-9;]*m", "", out)
    failed = re.search(r"Tests\s+(\d+) failed", out); passed = re.search(r"Tests\s+.*?(\d+) passed", out)
    files = sorted(set(re.findall(r"FAIL\s+(\S+\.test\.ts)", out)))
    return p.returncode, int(failed.group(1)) if failed else 0, int(passed.group(1)) if passed else 0, files, out
rc, f, p, _, _ = run(TESTS)
print(f"baseline: exit {rc}, {p} passed, {f} failed"); assert rc == 0
for mid, path, what, old, new in M:
    file = C / path; src = file.read_text()
    if src.count(old) != 1:
        results.append({"id": mid, "file": path, "what": what, "result": f"NOT APPLIED (pattern found {src.count(old)} times)"}); print(mid, "NOT APPLIED", src.count(old)); continue
    file.write_text(src.replace(old, new))
    try:
        rc, f, p, files, out = run(TESTS)
        res = {"id": mid, "file": path, "what": what, "a6_3b_tests": {"exit": rc, "failed": f, "passed": p, "failing_files": files}}
        if rc == 0 and wide:
            rc2, f2, p2, files2, out2 = run([E + "portability", E + "workspace", E + "shell"])
            res["wider_tests"] = {"exit": rc2, "failed": f2, "passed": p2, "failing_files": files2}
            rc = rc2
        compile_error = rc != 0 and f == 0 and not res.get("wider_tests", {}).get("failed")
        res["result"] = "CAUGHT" if rc != 0 else "SURVIVED"
        if compile_error: res["note"] = "the run failed without a failed test (a file did not load)"; (O / f"{mid}-output.txt").write_text(out[-4000:])
    finally:
        file.write_text(src)
    results.append(res); print(mid, res["result"], f"({f} failed)", what, flush=True)
assert subprocess.run(["git", "status", "--porcelain", "--", "apps/composer/experimental"], cwd=W, capture_output=True, text=True).stdout.strip() == "", "worktree not restored"
(O / "campaign.json").write_text(json.dumps(results, indent=1))
caught = [r for r in results if r["result"] == "CAUGHT"]; survived = [r for r in results if r["result"] == "SURVIVED"]; na = [r for r in results if r["result"].startswith("NOT")]
lines = [f"{len(results)} mutants: {len(caught)} caught, {len(survived)} survived, {len(na)} not applied", ""]
for r in results:
    t = r.get("a6_3b_tests", {}); wd = r.get("wider_tests")
    lines.append(f'{r["id"]:4} {r["result"]:9} {r["file"].split("/")[-1]:14} {r["what"]}' + (f'  [A6.3b units: {t.get("failed")} failed]' if t else "") + (f'  [wider: {wd["failed"]} failed]' if wd else ""))
(O / "summary.txt").write_text("\n".join(lines) + "\n"); print("\n".join(lines[:1]))
