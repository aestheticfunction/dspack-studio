# A6.3b corrections, unit negative controls. Each removes one protection from the committed source, runs the test file
# that must see it, records the result, and restores the file from git, checked by SHA-256 against the committed blob.
# Run from apps/composer, with the corrections committed and the tree clean.
import subprocess, sys, pathlib, hashlib
OUT = pathlib.Path("/tmp/claude-0/s/011906504873/scratchpad/corr/nc")
sha = lambda p: hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
T = "experimental/portability/a6-3b-corrections.test.ts"
NCS = [
  ("nc-f1-readrecord-again", "experimental/portability/save-copy.ts",
   'promotions: expectedMissing ? EXPECTED_MISSING : readRecord("promotions", store),',
   'promotions: readRecord("promotions", store), /* NEGATIVE CONTROL: RD-5 not reached */',
   T, "C1 and C6 (restored, record missing) fail"),
  ("nc-f1b-every-missing-unreadable", "experimental/portability/save-copy.ts",
   'const expectedMissing = promotionsRead(store).status === "expected-missing";',
   'const expectedMissing = readRecord("promotions", store).status === "missing"; void promotionsRead; // NEGATIVE CONTROL: every missing record',
   T, "C4 and C6 (made here, record missing) fail"),
  ("nc-f2-notes-dropped-s05", "experimental/portability/save-copy.ts",
   '    notes: result.notes,\n',
   '    notes: [], // NEGATIVE CONTROL (S05): notes dropped from the prepared copy\n',
   T, "C7 (notes) fails"),
  ("nc-f2-qualifications-dropped-s04", "experimental/portability/save-copy.ts",
   '    qualifications: result.qualifications,\n',
   '    qualifications: [], // NEGATIVE CONTROL (S04): qualifications dropped from the prepared copy\n',
   T, "C7 (qualifications) fails"),
]
only = sys.argv[1:] or None
lines = []
for name, path, old, new, test, expect in NCS:
  if only and name not in only: continue
  p = pathlib.Path(path); text = p.read_text()
  committed = subprocess.run(["git", "show", f"HEAD:apps/composer/{path}"], capture_output=True).stdout
  assert hashlib.sha256(committed).hexdigest() == sha(path), (name, "working file differs from HEAD before the control")
  assert text.count(old) == 1, (name, "anchor not found once")
  p.write_text(text.replace(old, new))
  try:
    r = subprocess.run(["pnpm", "-s", "exec", "vitest", "run", test, "--reporter=verbose"], capture_output=True, text=True)
    out = r.stdout + r.stderr
    (OUT / f"{name}.txt").write_text(f"# {name}\n# file: {path}\n# removed:\n{old}\n# replaced with:\n{new}\n# test: {test}\n# expected: {expect}\n# exit: {r.returncode}\n\n{out}")
    summary = [l for l in out.splitlines() if l.strip().startswith("Tests ")]
    failed = [l.strip() for l in out.splitlines() if l.strip().startswith("×")]
    lines.append(f"{name}: exit {r.returncode}; {summary[-1].strip() if summary else '?'}; expected: {expect}")
    lines += [f"    {f[:220]}" for f in failed]
  finally:
    subprocess.run(["git", "checkout", "--", path], check=True)
    after = sha(path)
    ok = hashlib.sha256(committed).hexdigest() == after
    lines.append(f"    restored {path}: {after} {'= HEAD' if ok else 'MISMATCH'}")
    if not ok: print("\n".join(lines)); sys.exit(2)
(OUT / "unit-summary.txt").write_text("\n".join(lines) + "\n")
print("\n".join(lines))
