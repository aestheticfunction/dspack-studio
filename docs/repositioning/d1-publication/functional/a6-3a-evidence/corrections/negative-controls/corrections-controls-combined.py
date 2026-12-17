#!/usr/bin/env python3
"""A6.3a corrections: negative controls (unit level).

Each control replaces one exact passage of the corrected source (asserted to occur exactly once), runs the A6.3a unit
suites (the original promotion-safety suite, the corrections suite, promotion.test.ts and project-agents.test.ts),
records which tests fail and with what first error line, and restores the file byte for byte (checked by SHA-256),
whatever happens. NC1-NC12 restate the original twelve controls against the corrected source (the passages they
reverted were rewritten by the corrections); C1-C19 remove a protection added by the corrections; M8 is the review's
defence-in-depth mutant.
"""
import json, subprocess, sys, pathlib, hashlib, re

ROOT = pathlib.Path("/home/user/dspack-studio/apps/composer")
W = ROOT / "experimental/workspace"
OUT = pathlib.Path(sys.argv[1])
ONLY = set(sys.argv[2:])
OUT.mkdir(parents=True, exist_ok=True)
SUITES = ["experimental/workspace/a6-3a-promotion-safety.test.ts", "experimental/workspace/a6-3a-corrections.test.ts",
          "experimental/workspace/promotion.test.ts", "experimental/workspace/project-agents.test.ts"]

UNKNOWN_LINE = """  if (!state.known) return originOf(loaded, versionKey(definition.id, definition.version)) === "packaged" ? [] : [unreadablePromotions(loaded)];"""
PROMOTE_KNOWN = """  const known = provenanceNow(loaded, store);
  if (!known.ok) return { ok: false, reason: known.kind === "unknown\""""
DISCARD_KNOWN = """  const known = provenanceNow(loaded, store);
  if (!known.ok && known.kind === "stale")"""

SINGLE_CONTROLS = [
    # ---- the original twelve, restated against the corrected source
    ("NC1", "original", "gate: an unreadable record blocks nothing (the unknown state is dropped)", "runtime.ts",
     UNKNOWN_LINE, """  if (!state.known) return [];"""),
    ("NC2", "original", "gate: an unreadable record blocks only what this tab held as promoted", "runtime.ts",
     UNKNOWN_LINE, """  if (!state.known && (loaded.stored.promotions ?? []).some((p) => p.composition === definition.id)) return [unreadablePromotions(loaded)];
  if (!state.known) return [];"""),
    ("NC3", "original", "freshness: the gate keeps what the library loaded and never reads the record again", "runtime.ts",
     """  if (store !== undefined) {
    const read = readRecord("promotions", store);""",
     """  if (store !== undefined && false) {
    const read = readRecord("promotions", store!);"""),
    ("NC4", "original", "freshness: the record as stored replaces what this tab holds", "runtime.ts",
     """  return { known: true, ...reconcilePromotions(held, stored) };""",
     """  return { known: true, promotions: store === undefined ? held : stored, conflicts: [] };"""),
    ("NC5", "original", "approval: the late re-check before the versions write is removed", "authoring.ts",
     """  const late = await promotionBlockers(loaded, draft, store);
  if (late.length > 0)""",
     """  const late: string[] = [];
  if (late.length > 0)"""),
    ("NC6", "original", "promote: a record that cannot be read is replaced (taken as empty)", "authoring.ts",
     PROMOTE_KNOWN,
     """  const known0 = provenanceNow(loaded, store);
  const known: any = !known0.ok && known0.kind === "unknown" ? { ok: true, promotions: loaded.stored.promotions ?? [], stored: [] } : known0;
  if (!known.ok) return { ok: false, reason: known.kind === "unknown\""""),
    ("NC7", "original", "promote: writes this tab's loaded list, not the record as stored now", "authoring.ts",
     """  const promotions = [...known.promotions.filter((p) => p.composition !== composition.id), promotion];""",
     """  const promotions = [...(loaded.stored.promotions ?? []).filter((p) => p.composition !== composition.id), promotion];"""),
    ("NC8", "original", "promote: a failed provenance write still makes the draft (kept for this session)", "authoring.ts",
     """  if (!recorded.ok && (store || loaded.source)) return""",
     """  if (false) return"""),
    ("NC9", "original", "discard: a record that cannot be read is replaced (taken as empty)", "authoring.ts",
     DISCARD_KNOWN,
     """  const known0 = provenanceNow(loaded, store);
  const known: any = !known0.ok && known0.kind === "unknown" ? { ok: true, promotions: loaded.stored.promotions ?? [], stored: [] } : known0;
  if (!known.ok && known.kind === "stale")"""),
    ("NC10", "original", "discard: writes this tab's loaded list, not the record as stored now", "authoring.ts",
     """      const w = writeRecord("promotions", { promoted: known.promotions.filter((p) => p.composition !== id)""",
     """      const w = writeRecord("promotions", { promoted: (loaded.stored.promotions ?? []).filter((p) => p.composition !== id)"""),
    ("NC11", "original", "discard: provenance is removed even when the draft's removal could not be stored", "authoring.ts",
     """  if (gone && written.ok) {""",
     """  if (gone) {"""),
    ("NC12", "original", "discard: a failed promotions write is not reported", "authoring.ts",
     """      if (!w.ok && store) provenance = "Its block information could not be updated on this device, so it still names this composition.";""",
     """      void w;"""),
    # ---- the corrections' own protections
    ("C1", "F-1", "reconciliation: conflicting entries are not detected (no conflicts reported)", "runtime.ts",
     """  const conflicts = held.filter((h) => stored.some((s) => s.composition === h.composition && !samePromotion(h, s))).map((h) => h.composition);""",
     """  const conflicts: string[] = [];"""),
    ("C2", "F-1", "gate: a conflict is not a blocker (the held entry silently wins)", "runtime.ts",
     """  if (state.conflicts.includes(definition.id)) return [conflictingPromotions(loaded)];\n""", ""),
    ("C3", "F-1", "writers: the stored record replaces what this tab holds (held direction dropped)", "authoring.ts",
     """  return r.conflicts.length > 0 ? { ok: false, kind: "stale" } : { ok: true, promotions: r.promotions, stored };""",
     """  return r.conflicts.length > 0 ? { ok: false, kind: "stale" } : { ok: true, promotions: [...stored], stored };"""),
    ("C4", "F-1", "writers: what this tab holds replaces the stored record (stored direction dropped)", "authoring.ts",
     """  return r.conflicts.length > 0 ? { ok: false, kind: "stale" } : { ok: true, promotions: r.promotions, stored };""",
     """  return r.conflicts.length > 0 ? { ok: false, kind: "stale" } : { ok: true, promotions: [...held], stored };"""),
    ("C5", "F-1", "discard: the held entries are not written back before the drafts write", "authoring.ts",
     """  if (known.ok && known.stored && known.promotions.some((p) => !known.stored!.some((s) => samePromotion(p, s)))) {""",
     """  if (false) {"""),
    ("C6", "F-1", "discard: a failed write-back does not stop the discard", "authoring.ts",
     """    if (!w.ok) return { ok: false, reason: `the draft was not discarded: its block information could not be saved on this device (${w.reason})` };""",
     """    void w;"""),
    ("C7", "F-1", "discard: conflicting provenance is not refused", "authoring.ts",
     """  if (!known.ok && known.kind === "stale") return { ok: false, reason: `${outOfDate(loaded)}. Nothing was discarded` };""",
     """  if (false) return { ok: false, reason: `${outOfDate(loaded)}. Nothing was discarded` };"""),
    ("C8", "F-1", "discard: provenance removed although a definition of its composition is still stored", "authoring.ts",
     """    else if (known.promotions.some((p) => p.composition === id) && !storedDefinitionOf(id, store)) {""",
     """    else if (known.promotions.some((p) => p.composition === id)) {"""),
    ("C9", "F-1", "promote: an entry for the new id that governs a stored composition is overwritten", "authoring.ts",
     """  if (existing && !samePromotion(existing, promotion) && storedDefinitionOf(composition.id, store)) return""",
     """  if (false) return"""),
    ("C10", "F-1", "promote: conflicting provenance is not refused (stale taken as known)", "authoring.ts",
     PROMOTE_KNOWN,
     """  const known0 = provenanceNow(loaded, store);
  const known: any = !known0.ok && known0.kind === "stale" ? { ok: true, promotions: loaded.stored.promotions ?? [], stored: null } : known0;
  if (!known.ok) return { ok: false, reason: known.kind === "unknown\""""),
    ("C11", "L-4", "stale-edit guard disabled in every writer (staleDrafts never refuses)", "authoring.ts",
     """    if (!theirs || !samePromotion(mine, theirs)) return outOfDate(loaded);""",
     """    void theirs;"""),
    ("C12", "L-4", "stale-edit guard removed from editDraft only", "authoring.ts",
     """  if (stale) return { ok: false, reason: `${stale}. This change was not saved` };\n""", ""),
    ("C13", "L-4", "stale-edit guard removed from createDraft only", "authoring.ts",
     """  if (stale) return { ok: false, reason: `${stale}. No draft was made` };\n""", ""),
    ("C14", "L-4", "stale-edit guard removed from approveVersion only", "authoring.ts",
     """  if (stale) return { ok: false, reason: stale };\n""", ""),
    ("C15", "F-5", "a persistent library whose adapter is gone keeps a promotion for the session (candidate rule)", "authoring.ts",
     """  if (!recorded.ok && (store || loaded.source)) return""",
     """  if (!recorded.ok && store) return"""),
    ("C16", "F-2/L-5", "send gate: missing origin information counts as packaged", "runtime.ts",
     """  const packaged = originOf(loaded, key) === "packaged" && loaded.packaged.some((c) => versionKey(c.id, c.version) === key && JSON.stringify(c) === text);""",
     """  const packaged = originOf(loaded, key) === "packaged";"""),
    ("C17", "F-2/L-5", "send gate: a packaged id with different content counts as packaged", "runtime.ts",
     """loaded.packaged.some((c) => versionKey(c.id, c.version) === key && JSON.stringify(c) === text);""",
     """loaded.packaged.some((c) => versionKey(c.id, c.version) === key);"""),
    ("C18", "F-6", "approval refusal says 'nothing was approved' again", "authoring.ts",
     """  if (late.length > 0) return { ok: false, reason: late[0]!.replace(/\\.$/, "").replace(/^./, (c) => c.toLowerCase()) };""",
     """  if (late.length > 0) return { ok: false, reason: `nothing was approved: ${late[0]!.replace(/\\.$/, "").replace(/^./, (c) => c.toLowerCase())}` };"""),
    ("C19", "F-6", "promotion refusal over an unreadable record: the duplicated 'so' again", "authoring.ts",
     """known.kind === "unknown" ? `${whose(loaded)} block information can’t be read, so nothing was made. It was left as it is`""",
     """known.kind === "unknown" ? `${unreadablePromotions(loaded).replace(/^./, (c) => c.toLowerCase()).replace(/\\.$/, "")}, so nothing was made`"""),
    ("C20", "F-6", "Agents: the block-resolution hint follows the unknown-state reason again", "project-agents.ts",
     None, None),  # filled below
    ("M8", "review", "originOf: the own-project rule removed (an own project's versions can read as packaged)", "runtime.ts",
     None, None),  # filled below
]

CONTROLS = [
    ("NC11+C8", "overlap", "discard: provenance removed with the draft's removal unstored AND with a definition still stored (both guards removed)", "authoring.ts",
     [("""  if (gone && written.ok) {""", """  if (gone) {"""),
      ("""    else if (known.promotions.some((p) => p.composition === id) && !storedDefinitionOf(id, store)) {""", """    else if (known.promotions.some((p) => p.composition === id)) {"""),
      ("""  if (gone && promotions?.some((p) => p.composition === id) && !storedDefinitionOf(id, store)) promotions""", """  if (gone && promotions?.some((p) => p.composition === id)) promotions""")], None),
]

def fill(cid, src):
    if cid == "M8":
        m = re.search(r'export function originOf\([^\n]*\n(\s+if \(ownProject\(loaded\)\) return "device";\n)', src)
        return (m.group(1), "") if m else (None, None)
    if cid == "C20":
        m = re.search(r'\n(\s+if \(/block information/\.test\(reason\.text\)\) return [^\n]*\n)', src)
        return (m.group(1), "") if m else (None, None)
    return (None, None)

summary = []
for cid, group, what, fname, old, new in CONTROLS:
    if ONLY and cid not in ONLY:
        continue
    path = W / fname
    original = path.read_bytes()
    digest = hashlib.sha256(original).hexdigest()
    text = original.decode()
    pairs = old if isinstance(old, list) else [(old, new)]
    count = min(text.count(o) for o, _ in pairs)
    if any(text.count(o) != 1 for o, _ in pairs):
        summary.append({"id": cid, "group": group, "what": what, "error": f"passage occurs {count} times"})
        print(cid, "ERROR passage count", count, flush=True)
        continue
    report = OUT / f"{cid}.json"
    try:
        mutated = text
        for o, n in pairs:
            mutated = mutated.replace(o, n)
        path.write_text(mutated)
        proc = subprocess.run(["npx", "vitest", "run", *SUITES, "--reporter=json", f"--outputFile={report}"], cwd=ROOT, capture_output=True, text=True, timeout=1200)
    finally:
        path.write_bytes(original)
        assert hashlib.sha256(path.read_bytes()).hexdigest() == digest, f"{fname} not restored"
    d = json.loads(report.read_text())
    failed = []
    harness = []
    for f in d["testResults"]:
        if f.get("status") == "failed" and not f["assertionResults"]:
            harness.append(f["name"].split("/apps/composer/")[-1] + ": " + (f.get("message") or "")[:200])
        for t in f["assertionResults"]:
            if t["status"] != "passed" and t["status"] != "skipped" and t["status"] != "pending":
                msg = next((l.strip() for m in t["failureMessages"] for l in m.split("\n") if "Error" in l), "")[:220]
                failed.append({"file": f["name"].split("/")[-1], "test": " > ".join(t["ancestorTitles"] + [t["title"]]), "first": msg})
    kinds = sorted({ (f["first"].split(":")[0] if f["first"] else "?") for f in failed })
    entry = {"id": cid, "group": group, "what": what, "file": fname, "exit": proc.returncode, "tests": d["numTotalTests"], "failed": d["numFailedTests"], "error_kinds": kinds, "harness_errors": harness, "caught_by": failed}
    summary.append(entry)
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
