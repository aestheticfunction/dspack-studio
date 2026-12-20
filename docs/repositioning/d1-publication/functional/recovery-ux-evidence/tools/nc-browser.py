#!/usr/bin/env python3
"""Browser negative controls for R-1 (RECOVERY-UX.md section 12). For each control: one change to projects-home.tsx,
the experimental artifact rebuilt, composer-recovery-ux.spec.ts run at A2UI 0.9.1 (both design systems) through the
out-of-repository wrapper, then the file restored from git and its SHA-256 checked against HEAD's.
Usage: nc-browser.py <scratch> <out-dir> [control ...]"""
import hashlib, json, pathlib, subprocess, sys

ROOT = pathlib.Path("/home/user/dspack-studio")
FILE = ROOT / "apps/composer/experimental/shell/projects-home.tsx"
CONTROLS = {
    "NC-1 busy left": [("    setStatus(null);\n    setFailure(said);\n", "    setFailure(said);\n")],
    "NC-2 no alert": [("    setStatus(null);\n    setFailure(said);\n", "    setStatus(null);\n")],
    "NC-3 uncertain cleanup": [("        await unexpected(RESTORE.unexpectedFinish(a.name), `restore-finish-${a.id}`);",
                                "        await removeCopied(a.id, d).catch(() => undefined);\n        await unexpected(RESTORE.unexpectedFinish(a.name), `restore-finish-${a.id}`);")],
    "NC-4 no focus move": [("    focusLater(() => document.querySelector<HTMLElement>(`[data-testid=\"${retry}\"]`) ?? restoreRef.current, { frames: 2 });\n", "")],
    "NC-5 earlier alert kept": [("    if (!d) return;\n    setFailure(null);\n    setRestoring(true);\n    setStatus(", "    if (!d) return;\n    setRestoring(true);\n    setStatus("),
                                ("      if (!d) return;\n      setFailure(null);\n      setRestoring(true);\n", "      if (!d) return;\n      setRestoring(true);\n")],
    "NC-6 no sweep": [("    await sweep(true).catch(() => []);\n    setRestoring(false);\n", "    setRestoring(false);\n")],
}

def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()

def main():
    scratch, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    names = sys.argv[3:] or list(CONTROLS)
    head = subprocess.run(["git", "-C", str(ROOT), "show", "HEAD:apps/composer/experimental/shell/projects-home.tsx"], capture_output=True, check=True).stdout
    head_sha = hashlib.sha256(head).hexdigest()
    summary = []
    for name in names:
        src = head.decode()
        for old, new in CONTROLS[name]:
            assert src.count(old) == 1, (name, old)
            src = src.replace(old, new)
        FILE.write_text(src)
        tag = name.split()[0]
        diff = subprocess.run(["git", "-C", str(ROOT), "diff", "--", str(FILE)], capture_output=True, text=True).stdout
        build = subprocess.run("pnpm --filter composer build:experimental", shell=True, cwd=ROOT, capture_output=True, text=True)
        run = subprocess.run(f"env ONLY=composer-recovery-ux.spec.ts TAG={tag} pnpm exec playwright test --config {scratch}/pw/wrapper.config.ts --project composer-experimental",
                             shell=True, cwd=ROOT, capture_output=True, text=True)
        subprocess.run(["git", "-C", str(ROOT), "checkout", "--", str(FILE)], check=True)
        restored = sha(FILE) == head_sha
        report = json.loads((scratch / "pw" / f"playwright-composer-experimental-config-ts-{tag}.json").read_text())
        results = []
        def walk(s, title=""):
            for sp in s.get("specs", []):
                for t in sp["tests"]:
                    r = t["results"][-1]
                    err = (r.get("error") or {}).get("message", "").splitlines()
                    loc = (r.get("error") or {}).get("location") or {}
                    results.append((sp["title"].split(":")[0], r["status"], (err[0] if err else "")[:110], loc.get("line")))
            for c in s.get("suites", []): walk(c)
        for s in report["suites"]: walk(s)
        failed = [r for r in results if r[1] != "passed"]
        text = [f"# {name}", f"build exit {build.returncode}; run exit {run.returncode}; file restored to HEAD ({head_sha[:12]}): {restored}", "", "## The change", diff, "## Results (A2UI 0.9.1)"]
        text += [f"{r[1]:7} {r[0]:12} line {r[3]}  {r[2]}" for r in results]
        (out / f"{tag}.txt").write_text("\n".join(text) + "\n")
        summary.append(f"{name}: {len(failed)} of {len(results)} failed; restored {restored}; failed: {', '.join(sorted(set(f[0] for f in failed))) or 'none'}")
        print(summary[-1], flush=True)
    (out / "summary.txt").write_text("\n".join(summary) + "\n")

main()
