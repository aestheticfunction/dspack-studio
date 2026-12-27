#!/usr/bin/env python3
"""CSA-3 negative controls: for each, one protection is taken out of a copy of the candidate's source, the experimental artifact is built from
it, and the tests that claim the protection are run against that artifact. The source is put back after each build. Usage: controls.py [names]"""
import os, shutil, subprocess, sys, time
ROOT = "/home/user/dspack-studio"
S = "/tmp/claude-0/s/010421114010/scratchpad"
APP = f"{ROOT}/apps/composer"
X = f"{APP}/experimental"

def swap(path, old, new):
    s = open(path).read()
    assert s.count(old) == 1, (path, old[:60], s.count(old))
    open(path, "w").write(s.replace(old, new))

CONTROLS = {
    # name: (what is taken out, [(file, old, new)], test filter, extra spec)
    "a-not-held": ("The receipt is not held where its item was pressed while the list around it changes (receipt.tsx: `kept` starts false).",
        [(f"{X}/confirm/receipt.tsx", "const [kept, setKept] = useState(() => !!pressed && !told.has(n));", "const [kept, setKept] = useState(false);")],
        "R1 an outline's step (360x640|390x844) tap"),
    "b-put-back-near": ("Put back is not kept 36 px from the control pressed (receipt-place.ts: always beside, on the side nearer that control).",
        [(f"{X}/confirm/receipt-place.ts", 'if (Math.max(left, right) >= GAP) return { form: "beside", side: left >= right ? "left" : "right",', 'if (width > 0) return { form: "beside", side: left >= right ? "right" : "left",')],
        "R1 an (example|outline's step) (1440x900|390x844) (mouse|tap)"),
    "c-nothing-said-over": ("Nothing is said over Put back's place once it is pressed (receipt.tsx: `backSaid` says nothing over it).",
        [(f"{X}/confirm/receipt.tsx", "  sayOver(mine);\n  return (next) => {", "  return (next) => {")],
        "R2 an (example|outline's step) (1440x900|390x844|320x568) (mouse|tap)"),
    "d-id-not-held": ("An id that a receipt holds does not count as taken (editors.tsx: `taken` without the receipts' ids).",
        [(f"{X}/workspace/editors.tsx", "const taken = [...definition.scenarios.map((s) => s.id), ...heldKeys(held)];", "const taken = [...definition.scenarios.map((s) => s.id)];")],
        "R4 an example .section 7: edited, added, an id a receipt holds"),
    "e-no-lapse": ("Receipts do not lapse (receipts.ts: the holder keeps them whatever is shown, and gives them to whoever asks).",
        [(f"{X}/confirm/receipts.ts", "    if (held === none) return;\n    held = none;\n    tell();\n  };", "  };"),
         (f"{X}/confirm/receipts.ts", "of: (who: string): readonly R[] => (who === owner ? held : none),", "of: (_who: string): readonly R[] => held,"),
         (f"{X}/confirm/receipts.ts", "      if (who !== owner) return;\n      const next = to(held);", "      const next = to(held);")],
        "R5 an example"),
    "f-as-main-removes": ("Remove acts as main's does: by where the example was drawn, and its row stays until the edit is applied (editors.tsx: no receipt in the step of the press; the position, not the id).",
        [(f"{X}/workspace/editors.tsx", "    exampleReceipts.change(owner, (h) => [...h, gone]);\n    const at = live.findIndex((x) => x.id === s.id);", "    const at = live.findIndex((x) => x.id === s.id);"),
         (f"{X}/workspace/editors.tsx", "      const i = d.scenarios.findIndex((x) => x.id === s.id);\n      if (i < 0 || d.scenarios.length <= 1) throw new NotDone();", "      const i = at;\n      if (i >= d.scenarios.length || d.scenarios.length <= 1) throw new NotDone();"),
         (f"{X}/workspace/editors.tsx", "    change(gone.n, (r) => ({ ...r, item: got.kept }));\n    if (next) select(next);", "    exampleReceipts.change(owner, (h) => [...h, { ...gone, item: got.kept }]);\n    if (next) select(next);")],
        "R1 an example (1440x900|390x844|320x568) (mouse|tap)"),
    "g-focus-left-to-the-browser": ("A press on the receipt is left to the browser (receipt.tsx: no `stay`): the first run's finding.",
        [(f"{X}/confirm/receipt.tsx", " onMouseDown={stay} ", " ")],
        "R1 an (example|outline's step) (1440x900|390x844) (mouse|tap)"),
    "h-focus-to-the-title": ("A step put back gives the focus to its title field (outline.tsx): the first run's finding.",
        [(f"{X}/shell/journeys/outline.tsx", 'querySelector<HTMLElement>(`[data-testid="flow-plan-step-${at}"]`)', 'querySelector<HTMLElement>(`[data-testid="flow-plan-title-${at}"]`)')],
        "R3 an outline's step"),
    "j-anchoring-left-on": ("The browser's scroll anchoring stays on for the panel that scrolls a held receipt (receipt.tsx: no `holdAnchor`): the sweep's finding.",
        [(f"{X}/confirm/receipt.tsx", "    free.current ??= holdAnchor(scroller);\n", "")],
        "R1 an outline's step 360x640 tap"),
    "i-project-not-told": ("The examples' receipts are not told that another project is opened (project-chip.tsx: no `within`).",
        [(f"{X}/shell/project-chip.tsx", "    if (projectId) exampleReceipts.within(`project:${projectId}`);", "    void exampleReceipts;")],
        "R5 an example .*another project opened"),
}
names = [a for a in sys.argv[1:] if a != "--check"] or [n for n in CONTROLS if n[0] not in "gh"]
if "--check" in sys.argv:
    for name in names:
        for f, old, new in CONTROLS[name][1]:
            n = open(f).read().count(old)
            print(name, f.split("/")[-1], "found" if n == 1 else f"FOUND {n} TIMES", flush=True)
    sys.exit(0)
os.makedirs(f"{S}/nc/out", exist_ok=True)
port = 3420
for name in names:
    what, edits, grep = CONTROLS[name]
    files = sorted({e[0] for e in edits})
    for f in files: shutil.copy2(f, f + ".csa3-orig")
    try:
        for f, old, new in edits: swap(f, old, new)
        diff = subprocess.run(["git", "diff", "--no-index", "--", *sum(([f + ".csa3-orig", f] for f in files), [])][:6], cwd=ROOT, capture_output=True, text=True).stdout if len(files) == 1 else "".join(subprocess.run(["git", "diff", "--no-index", "--", f + ".csa3-orig", f], cwd=ROOT, capture_output=True, text=True).stdout for f in files)
        t = time.time()
        b = subprocess.run("NEXT_PUBLIC_COMPOSER_EXPERIMENTAL=1 COMPOSER_OUT_DIR=out-experimental pnpm exec next build", shell=True, cwd=APP, capture_output=True, text=True)
        built = b.returncode
    finally:
        for f in files: shutil.move(f + ".csa3-orig", f)
    dest = f"{APP}/out-nc-{name[0]}"  # the build's output, moved aside: out-experimental is the only name the build accepts
    shutil.rmtree(dest, ignore_errors=True)
    if built == 0: shutil.copytree(f"{APP}/out-experimental", dest)
    log = [f"# Negative control {name}", f"# Taken out: {what}", f"# Built from the candidate's source with only this changed; exit {built}; {round(time.time() - t)} s", "# The change:", diff.replace(".csa3-orig", " (the candidate's)"), f"# Run: the tests named by /{grep}/, against this build"]
    if built == 0:
        port += 1
        srv = subprocess.Popen(["node", "e2e/serve-composer.mjs"], cwd=ROOT, env={**os.environ, "COMPOSER_OUT_DIR": f"out-nc-{name[0]}", "PORT": str(port)}, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        time.sleep(2)
        obs = f"{S}/nc/out/{name}.jsonl"
        if os.path.exists(obs): os.remove(obs)
        r = subprocess.run(["pnpm", "exec", "playwright", "test", "--config", "rr.config.ts", "-g", grep], cwd=ROOT, capture_output=True, text=True,
                           env={**os.environ, "TAG": f"nc-{name[0]}", "WPORT": str(port), "ONLY": "composer-receipts.spec.ts", "PROJECT": "composer-experimental", "WORKERS": "3", "CSA_OBS": obs})
        srv.terminate()
        log += [r.stdout, f"exit {r.returncode}"]
        if os.path.exists(obs): log += ["# What each case observed (JSON lines):", open(obs).read()]
    open(f"{S}/nc/out/{name}.txt", "w").write("\n".join(log) + "\n")
    print(name, "built", built, "tests exit", r.returncode if built == 0 else "-", flush=True)
