"""
Focused controls for the S3 readiness remediation (docs/repositioning/s3/remediation/README.md).

Each control removes one protection the remediation added or relies on, runs the named test files, and restores the
source. A control is KILLED when at least one test fails, SURVIVED otherwise. Run from anywhere:

    python3 docs/repositioning/s3/remediation/mutations.py [R1 ...]

The original source is restored after each control, also on error; never commit while a control is running, and do
not run other suites at the same time. The full S3 catalogue (M1 to M13) is ../mutations.py.
"""
import subprocess, sys, shutil, os
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", ".."))
A = "apps/authority/src/agent/discovery.ts"
E = "apps/authority/src/execution.ts"
TESTS = ["test/s3-core.test.ts", "test/s3-mcp.test.ts", "test/s3-discovery.test.ts"]
MUTATIONS = [
  ("R1 transition check removed (executable during a pending transition)", A,
   ': missing.length > 0 ? "forbidden" : standing.transition ? "authority-unavailable" : null;',
   ': missing.length > 0 ? "forbidden" : null;', TESTS),
  ("R2 scope check removed (discover alone implies execution)", A,
   ': missing.length > 0 ? "forbidden" : standing.transition ?',
   ': standing.transition ?', TESTS),
  ("R3 act scope not required (session alone implies consequential execution)", E,
   'if (Object.values(task.contract.steps).some((s) => s.actions.length > 0)) needs.push("act");',
   '', TESTS),
  ("R4 session offered whenever ready", A,
   'session: executable ? { protocolVersion: protocol',
   'session: ready ? { protocolVersion: protocol', TESTS),
  ("R5 publication standing replaced by a row-existence check", A,
   'return pubs.some((pub) => this.core.publicationState(tx, pub, p.pins) === "live");',
   'return pubs.length > 0;', ["test/s3-core.test.ts"]),
]
only = sys.argv[1:]
results = []
for name, f, old, new, tests in MUTATIONS:
  if only and name.split()[0] not in only: continue
  path = os.path.join(ROOT, f)
  src = open(path).read()
  if src.count(old) != 1:
    results.append((name, "NOT APPLIED (pattern count %d)" % src.count(old), "")); continue
  shutil.copy(path, path + ".bak")
  open(path, "w").write(src.replace(old, new))
  try:
    r = subprocess.run(["npx", "vitest", "run", *tests], cwd=os.path.join(ROOT, "apps/authority"), capture_output=True, text=True, timeout=900)
    out = r.stdout + r.stderr
    failed = sorted(set(l.strip() for l in out.splitlines() if l.strip().startswith("×")))
    summary = [l.strip() for l in out.splitlines() if l.strip().startswith("Tests ")]
    results.append((name, "KILLED" if r.returncode != 0 else "SURVIVED", (summary[-1] if summary else "") + "\n      " + "\n      ".join(failed)))
  finally:
    shutil.move(path + ".bak", path)
for n, s, d in results: print(f"{s:9} {n}\n      {d}")
