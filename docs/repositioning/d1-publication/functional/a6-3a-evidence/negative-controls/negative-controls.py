#!/usr/bin/env python3
"""A6.3a negative controls: revert one protection at a time, run the A6.3a unit suite, record what catches it.

Each control replaces one exact passage of the corrected source (asserted to occur exactly once), runs
experimental/workspace/a6-3a-promotion-safety.test.ts, and restores the file byte for byte, whatever happens.
"""
import json, subprocess, sys, pathlib, hashlib, re

ROOT = pathlib.Path("/home/user/dspack-studio/apps/composer")
W = ROOT / "experimental/workspace"
OUT = pathlib.Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)

CONTROLS = [
    ("NC1", "gate: an unreadable record blocks nothing (the unknown state is dropped)", "runtime.ts",
     """  if (!state.known) return originOf(loaded, versionKey(definition.id, definition.version)) === "packaged" ? [] : [unreadablePromotions(loaded)];""",
     """  if (!state.known) return [];"""),
    ("NC2", "gate: an unreadable record blocks only what this tab held as promoted (not every composition of the device)", "runtime.ts",
     """  if (!state.known) return originOf(loaded, versionKey(definition.id, definition.version)) === "packaged" ? [] : [unreadablePromotions(loaded)];""",
     """  if (!state.known && (loaded.stored.promotions ?? []).some((p) => p.composition === definition.id)) return [unreadablePromotions(loaded)];
  if (!state.known) return [];"""),
    ("NC3", "freshness: the gate keeps what the library loaded and never reads the record again", "runtime.ts",
     """  if (store !== undefined) {
    const read = readRecord("promotions", store);""",
     """  if (store !== undefined && false) {
    const read = readRecord("promotions", store!);"""),
    ("NC4", "freshness: the record as stored replaces what this tab holds (another tab's discard makes it forget)", "runtime.ts",
     """  return { known: true, promotions: [...held, ...stored.filter((p) => !mine.has(p.composition))] };""",
     """  return { known: true, promotions: store === undefined ? held : stored };"""),
    ("NC5", "approval: the late re-check before the versions write is removed", "authoring.ts",
     """  const late = await promotionBlockers(loaded, draft, store);
  if (late.length > 0)""",
     """  const late: string[] = [];
  if (late.length > 0)"""),
    ("NC6", "promote: a record that cannot be read is replaced (the writer guard is removed)", "authoring.ts",
     """  if (now && now.status !== "ok" && now.status !== "missing") return { ok: false, reason: `${unreadablePromotions(loaded)""",
     """  if (false) return { ok: false, reason: `${unreadablePromotions(loaded)"""),
    ("NC7", "promote: writes this tab's loaded list, not the record as stored now", "authoring.ts",
     """  const promotions = [...(now ? now.value.promoted : (loaded.stored.promotions ?? [])).filter((p) => p.composition !== composition.id), promotion];""",
     """  const promotions = [...(loaded.stored.promotions ?? []).filter((p) => p.composition !== composition.id), promotion];"""),
    ("NC8", "promote: a failed provenance write still makes the draft (kept for this session)", "authoring.ts",
     """  if (!recorded.ok && store) return { ok: false, reason: "its block information could not be saved on this device, so nothing was made" };""",
     """  if (false) return { ok: false, reason: "its block information could not be saved on this device, so nothing was made" };"""),
    ("NC9", "discard: a record that cannot be read is replaced (the writer guard is removed)", "authoring.ts",
     """    if (now && now.status !== "ok" && now.status !== "missing") provenance = `${unreadablePromotions(loaded)} It was left as it is.`;
    else {
      const recorded = now ? now.value.promoted : (promotions ?? []);""",
     """    {
      const recorded = promotions ?? [];"""),
    ("NC10", "discard: writes this tab's loaded list, not the record as stored now", "authoring.ts",
     """      const recorded = now ? now.value.promoted : (promotions ?? []);""",
     """      const recorded = promotions ?? [];"""),
    ("NC11", "discard: provenance is removed even when the draft's removal could not be stored", "authoring.ts",
     """  if (gone && written.ok) {
    const now = store ? readRecord("promotions", store) : null;""",
     """  if (gone) {
    const now = store ? readRecord("promotions", store) : null;"""),
    ("NC12", "discard: a failed promotions write is not reported", "authoring.ts",
     """        if (!w.ok && store) provenance = "Its block information could not be updated on this device, so it still names this composition.";""",
     """        void w;"""),
]

summary = []
for cid, what, fname, old, new in CONTROLS:
    path = W / fname
    original = path.read_bytes()
    digest = hashlib.sha256(original).hexdigest()
    text = original.decode()
    count = text.count(old)
    if count != 1:
        summary.append({"id": cid, "what": what, "error": f"passage occurs {count} times"})
        print(cid, "ERROR passage count", count, flush=True)
        continue
    report = OUT / f"{cid}.json"
    try:
        path.write_text(text.replace(old, new))
        proc = subprocess.run(["npx", "vitest", "run", "experimental/workspace/a6-3a-promotion-safety.test.ts", "--reporter=json", f"--outputFile={report}"], cwd=ROOT, capture_output=True, text=True, timeout=900)
    finally:
        path.write_bytes(original)
        assert hashlib.sha256(path.read_bytes()).hexdigest() == digest, f"{fname} not restored"
    d = json.loads(report.read_text())
    failed = []
    for f in d["testResults"]:
        for t in f["assertionResults"]:
            if t["status"] != "passed":
                msg = next((l.strip() for m in t["failureMessages"] for l in m.split("\n") if "Error" in l), "")[:220]
                failed.append({"test": " > ".join(t["ancestorTitles"] + [t["title"]]), "first": msg})
    entry = {"id": cid, "what": what, "file": fname, "exit": proc.returncode, "tests": d["numTotalTests"], "failed": d["numFailedTests"], "caught_by": failed}
    summary.append(entry)
    print(cid, what, "->", d["numFailedTests"], "of", d["numTotalTests"], "fail", flush=True)

(OUT / "summary.json").write_text(json.dumps(summary, indent=2) + "\n")
lines = []
for e in summary:
    lines.append(f"{e['id']}  {e['what']}")
    if "error" in e:
        lines.append(f"     ERROR: {e['error']}")
        continue
    lines.append(f"     source: experimental/workspace/{e['file']}; {e['failed']} of {e['tests']} tests fail (exit {e['exit']}){'' if e['failed'] else '  <-- NOT CAUGHT'}")
    for f in e["caught_by"][:6]:
        lines.append(f"       - {f['test'][:170]}")
        lines.append(f"           {f['first'][:170]}")
    if len(e["caught_by"]) > 6:
        lines.append(f"       … and {len(e['caught_by']) - 6} more")
(OUT / "summary.txt").write_text("\n".join(lines) + "\n")
print("restored; summary written", flush=True)
