#!/usr/bin/env python3
"""A6.3a corrections: negative controls in the page (library.tsx). Each control replaces one exact passage (asserted to
occur once), rebuilds the artifact it concerns, runs the corrections spec for it, and restores library.tsx byte for
byte (SHA-256 checked) whatever happens. The artifacts are rebuilt from the restored source afterwards, separately."""
import json, subprocess, sys, pathlib, hashlib, time

REPO = pathlib.Path("/home/user/dspack-studio")
LIB = REPO / "apps/composer/experimental/workspace/library.tsx"
PW = pathlib.Path("/tmp/claude-0/s/168696164418/scratchpad/pw")
OUT = pathlib.Path(sys.argv[1])
ONLY = set(sys.argv[2:])
OUT.mkdir(parents=True, exist_ok=True)

EARLY = """    const early = await promotionBlockersToSend(current.loaded, definition);
    if (early.length > 0) return notifyConnected({ tone: "bad", text: `Not sent: ${clause(early[0]!)}` });
"""
LATE = """    const late = await promotionBlockersToSend(state.loaded, final);
    if (late.length > 0) return notifyConnected({ tone: "bad", text: final.version !== definition.version || definition.status === "draft" ? `v${final.version} is final on this device, and was not sent: ${clause(late[0]!)}` : `Not sent: ${clause(late[0]!)}` });
"""
F3 = """    const late = await promotionBlockers(current.loaded, definition);
    if (late.length > 0) return say("bad", `Not approved for A2UI ${a2uiVersion}: ${clause(late[0]!)}`);
"""
GALLERY_NOTICE = """            <div className="cg-empty" data-testid="project-empty">
              {/* A6.3a corrections (F-4): what a discard that left no composition at all had to say is said here. */}
              {notice && (
                <p className={`cl-notice cl-notice--${notice.tone}`} role={notice.tone === "bad" ? "alert" : "status"} data-testid="authoring-notice">
                  {notice.text}
                </p>
              )}
"""
CONTROLS = [
    ("B1", "F-2", "Send: the early gate removed (the late gate stays)", "local", [(EARLY, "")]),
    ("B2", "F-2", "Send: the late gate removed (the early gate stays)", "local", [(LATE, "")]),
    ("B3", "F-2", "Send: both gates removed (the candidate's Send)", "local", [(EARLY, ""), (LATE, "")]),
    ("B4", "F-3", "A2UI-version approval: the late gate before authority.update removed", "experimental", [(F3, "")]),
    ("B5", "F-6", "A2UI-version approval: the refusal keeps the capital after its colon", "experimental",
     [(F3, F3.replace("${clause(late[0]!)}", "${late[0]!}"))]),
    ("B6", "F-4", "the empty project's outcome notice removed (gallery)", "experimental",
     [(GALLERY_NOTICE, """            <div className="cg-empty" data-testid="project-empty">\n""")]),
]
SPEC = {"local": ("wrap-composer-local.config.ts", "composer-local-a6-3a.spec.ts", "build:local"),
        "experimental": ("wrap-composer-experimental.config.ts", "composer-a6-3a-corrections.spec.ts", "build:experimental")}

summary = []
for cid, group, what, artifact, edits in CONTROLS:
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
    config, spec, build = SPEC[artifact]
    t0 = time.time()
    try:
        LIB.write_text(mutated)
        b = subprocess.run(["pnpm", "--filter", "composer", build], cwd=REPO, capture_output=True, text=True, timeout=1800)
    finally:
        LIB.write_bytes(original)
        assert hashlib.sha256(LIB.read_bytes()).hexdigest() == digest, "library.tsx not restored"
    (OUT / f"{cid}-build.txt").write_text(b.stdout[-4000:] + b.stderr[-4000:])
    if b.returncode != 0:
        summary.append({"id": cid, "error": f"build exit {b.returncode}"}); print(cid, "BUILD FAILED", flush=True); continue
    report = OUT / f"{cid}.json"
    args = ["npx", "playwright", "test", "-c", str(PW / config), spec, "--trace", "off", "--reporter=json"]
    if artifact == "experimental":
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
