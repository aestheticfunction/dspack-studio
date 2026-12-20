"""L-2: the same two N1 controls as run-lifecycle-nc.sh, against the lifecycle's unit tests (simulation-lifecycle.test.ts,
whose "A5 N1" cases hold fake operations with answers they choose). Each control removes one `this.evaluations++` from
show(), runs the file, lists what fails, and restores the file, checked by SHA-256.
Usage (repository root): python3 run-lifecycle-nc-unit.py <scratch dir>"""
import hashlib, json, pathlib, subprocess, sys
ROOT = pathlib.Path.cwd()
F = ROOT / "apps/composer/experimental/workspace/simulation-lifecycle.ts"
OUT = pathlib.Path(sys.argv[1])
orig = F.read_bytes()
digest = hashlib.sha256(orig).hexdigest()
text = orig.decode("utf-8")
CONTROLS = [
    ("NC-N1a a showing's failure no longer sets a pending evaluation aside",
     "sets pending showings aside; a fresh one still decides.\n      this.evaluations++;\n", "sets pending showings aside; a fresh one still decides.\n"),
    ("NC-N1b a showing's refusal no longer sets a pending evaluation aside",
     "its older answer cannot make it usable again.\n      this.evaluations++;\n", "its older answer cannot make it usable again.\n"),
]
try:
    for name, old, new in CONTROLS:
        assert text.count(old) == 1, name
        F.write_text(text.replace(old, new), encoding="utf-8")
        report = OUT / f"lifecycle-nc-{name.split()[0]}.json"
        subprocess.run(["npx", "vitest", "run", "experimental/workspace/simulation-lifecycle.test.ts", "--reporter=json", f"--outputFile={report}"], cwd=ROOT / "apps/composer", capture_output=True, timeout=900)
        d = json.loads(report.read_text())
        rows = [(a["status"], a["fullName"]) for f in d["testResults"] for a in f["assertionResults"]]
        failed = [n for s, n in rows if s != "passed"]
        print(f"{name}: {len(failed)} of {len(rows)} fail")
        for n in failed:
            print(f"    {n}")
finally:
    F.write_bytes(orig)
assert hashlib.sha256(F.read_bytes()).hexdigest() == digest
print(f"restored: {digest}")
