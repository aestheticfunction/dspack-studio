#!/usr/bin/env python3
"""A6.3a supplemental (R-1): negative controls in the page. Each control replaces one exact passage of one writer
(asserted to occur once), rebuilds the experimental artifact, runs the R-1 spec (composer-a6-3a-r1.spec.ts) against it,
and restores the file byte for byte (SHA-256 checked) whatever happens. The artifact is rebuilt from the restored
source afterwards, separately. Adapted from the corrections' browser-controls.py (its runner, unchanged in substance)."""
import json, subprocess, sys, pathlib, hashlib, time

REPO = pathlib.Path("/home/user/dspack-studio")
W = REPO / "apps/composer/experimental/workspace"
PW = pathlib.Path("/tmp/claude-0/s/168696164418/scratchpad/pw")
OUT = pathlib.Path(sys.argv[1])
ONLY = set(sys.argv[2:])
OUT.mkdir(parents=True, exist_ok=True)

NC_CHECK = "  const stale = staleDrafts(loaded, draftsToStore(loaded, drafts), store);\n  if (stale) return { ok: false, reason: `${stale}. No composition was made` };\n"
CV_CHECK = "  const stale = staleDrafts(loaded, draftsToStore(loaded, drafts), store);\n  if (stale) return { ok: false, reason: `the draft was not made: ${stale}` };\n"
GALLERY_NOTICE = """            <div className="cg-empty" data-testid="project-empty">
              {/* A6.3a corrections (F-4): what a discard that left no composition at all had to say is said here. */}
              {notice && (
                <p className={`cl-notice cl-notice--${notice.tone}`} role={notice.tone === "bad" ? "alert" : "status"} data-testid="authoring-notice">
                  {notice.text}
                </p>
              )}
"""
CONTROLS = [
    ("BR1", "R-1", "New composition: the check removed", "new-composition.ts", [(NC_CHECK, "")]),
    ("BR2", "R-1", "Convert a screen: the check removed", "conversion.ts", [(CV_CHECK, "")]),
    ("BR3", "F-4", "the empty project's outcome notice removed (the gallery's empty state; as the corrections' B6)", "library.tsx",
     [(GALLERY_NOTICE, """            <div className="cg-empty" data-testid="project-empty">\n""")]),
]
CONFIG, SPEC, BUILD = "wrap-composer-experimental.config.ts", "composer-a6-3a-r1.spec.ts", "build:experimental"

summary = []
for cid, group, what, fname, edits in CONTROLS:
    LIB = W / fname
    artifact = "experimental"
    if ONLY and cid not in ONLY:
        continue
    original = LIB.read_bytes()
    digest = hashlib.sha256(original).hexdigest()
    text = original.decode()
    bad = [o[:60] for o, _ in edits if text.count(o) != 1]
    if bad:
        summary.append({"id": cid, "error": f"passage count != 1: {bad}"}); print(cid, "ERROR", bad, flush=True); continue
    mutated = text
    for o, n in edits:
        mutated = mutated.replace(o, n)
    config, spec, build = CONFIG, SPEC, BUILD
    t0 = time.time()
    try:
        LIB.write_text(mutated)
        b = subprocess.run(["pnpm", "--filter", "composer", build], cwd=REPO, capture_output=True, text=True, timeout=1800)
    finally:
        LIB.write_bytes(original)
        assert hashlib.sha256(LIB.read_bytes()).hexdigest() == digest, f"{fname} not restored"
    (OUT / f"{cid}-build.txt").write_text(b.stdout[-4000:] + b.stderr[-4000:])
    if b.returncode != 0:
        summary.append({"id": cid, "error": f"build exit {b.returncode}"}); print(cid, "BUILD FAILED", flush=True); continue
    report = OUT / f"{cid}.json"
    args = ["npx", "playwright", "test", "-c", str(PW / config), spec, "--trace", "off", "--reporter=json"]
    args.append("--workers=2")
    env = dict(**__import__("os").environ, PLAYWRIGHT_JSON_OUTPUT_NAME=str(report))
    r = subprocess.run(args, cwd=REPO, capture_output=True, text=True, timeout=2400, env=env)
    d = json.loads(report.read_text())
    failed, passed = [], 0
    def walk(s, path):
        global passed
        for sp in s.get("specs", []):
            for t in sp["tests"]:
                res = t["results"][-1] if t["results"] else {}
                st = res.get("status")
                if st == "passed":
                    passed += 1
                else:
                    msg = (res.get("error") or {}).get("message", "") or ""
                    first = next((l.strip() for l in msg.split("\n") if l.strip()), "")
                    import re as _re
                    first = _re.sub(r"\x1b\[[0-9;]*m", "", first)
                    failed.append({"test": " > ".join(path + [sp["title"]]) + f" [{t.get('projectName','')}]", "status": st, "first": first[:220]})
        for c in s.get("suites", []):
            walk(c, path + [c["title"]])
    for s in d["suites"]:
        walk(s, [])
    entry = {"id": cid, "group": group, "what": what, "artifact": artifact, "spec": spec, "exit": r.returncode, "passed": passed, "failed": len(failed), "caught_by": failed, "minutes": round((time.time() - t0) / 60, 1)}
    summary.append(entry)
    print(cid, what, "->", len(failed), "fail,", passed, "pass", flush=True)

(OUT / "summary.json").write_text(json.dumps(summary, indent=2) + "\n")
lines = []
for e in summary:
    if "error" in e:
        lines.append(f"{e['id']}  ERROR: {e['error']}"); continue
    lines.append(f"{e['id']}  [{e['group']}]  {e['what']}")
    lines.append(f"     {e['artifact']} artifact, {e['spec']}: {e['failed']} fail, {e['passed']} pass (exit {e['exit']}){'' if e['failed'] else '  <-- NOT CAUGHT'}")
    for f in e["caught_by"]:
        lines.append(f"       - {f['test'][:170]}")
        lines.append(f"           {f['first'][:170]}")
(OUT / "summary.txt").write_text("\n".join(lines) + "\n")
print("restored; summary written", flush=True)
