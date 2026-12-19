# Each negative control removes one protection, runs the test file that guards it, records the result, and restores
# the file from git. Run from apps/composer.
import subprocess, sys, pathlib, hashlib
OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 and sys.argv[1].startswith("/") else "/tmp/claude-0/s/011906504873/scratchpad/nc")
OUT.mkdir(parents=True, exist_ok=True)
sha = lambda p: hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
summary_lines = []
NCS = [
  ("nc-1-rd1-second-add", "experimental/portability/restore.ts",
   '''    // RD-1: the add answered ok or could not confirm, and the id is absent: preserved; no second add.
    return { kind: "did-not-finish" };''',
   '''    // NEGATIVE CONTROL: a second add.
    { const again = deps.add(entry); if (again.ok) return { kind: "restored" }; }
    return { kind: "did-not-finish" };''',
   "experimental/portability/a6-3b-restore.test.ts"),
  ("nc-2-sweep-without-lock", "experimental/portability/restore.ts",
   '''      const held = await locks.ifAvailable(restoreLock(id), look);
      if (held.granted && held.value) rows.push(held.value);''',
   '''      const row = await look(); // NEGATIVE CONTROL: the restore's lock is not taken.
      if (row) rows.push(row);''',
   "experimental/portability/a6-3b-restore.test.ts"),
  ("nc-3-writekind-no-scratch-comparison", "experimental/portability/restore.ts",
   '''  if (text === null || text !== scratch.get(KEYS[kind])) return { reason: "write" };
  const back = readRecord(kind, store);
  return back.status === "ok" && intended.status === "ok" && JSON.stringify(back.value) === JSON.stringify(intended.value) ? null : { reason: "write" };''',
   '''  if (text === null) return { reason: "write" }; // NEGATIVE CONTROL: no comparison with what the writer meant.
  void intended;
  return null;''',
   "experimental/portability/a6-3b-restore.test.ts"),
  ("nc-4-rd5-no-restore-record-check", "experimental/workspace/runtime.ts",
   '''  return readRecord("restore", store).status === "missing" ? { status: "missing", promoted: [] } : { status: "expected-missing" };''',
   '''  return { status: "missing", promoted: [] }; // NEGATIVE CONTROL: a restored project's missing record reads as absent.''',
   "experimental/workspace/a6-3b-rd5.test.ts"),
  ("nc-5-no-restored-binding", "experimental/workspace/context.ts",
   '''project.source.kind === "imported" ? restoredReference(project.source.compositions) : undefined;''',
   '''project.source.kind === "imported" ? (void restoredReference, undefined) : undefined; // NEGATIVE CONTROL''',
   "experimental/workspace/a6-3b-context.test.ts"),
  ("nc-6-a-qualification-without-a-sentence", "experimental/portability/words.ts",
   '''  "history-incomplete": () => "The list of earlier design-system releases this project has passed through is incomplete in this copy.",''',
   '''  "history-incomplete": () => "", // NEGATIVE CONTROL''',
   "experimental/portability/a6-3b-words.test.ts"),
  ("nc-7-r13-missing-block-not-held", "experimental/workspace/runtime.ts",
   "  if (!block) return [`The block it was promoted from (${p.block} v${p.version}) is not available, so its actions cannot be checked.`];",
   "  if (!block) return []; // NEGATIVE CONTROL: a promoted draft whose block is missing is not held.",
   "experimental/workspace/a6-3b-rd5.test.ts"),
]
only = [a for a in sys.argv[1:] if not a.startswith('/')] or None
for name, path, old, new, test in NCS:
  if only and name not in only: continue
  p = pathlib.Path(path); text = p.read_text(); before = sha(path)
  assert text.count(old) == 1, (name, "anchor not found once")
  p.write_text(text.replace(old, new))
  try:
    r = subprocess.run(["pnpm", "-s", "exec", "vitest", "run", test, "--reporter=verbose"], capture_output=True, text=True)
    out = (r.stdout + r.stderr)
    (OUT / f"{name}.txt").write_text(f"# {name}\n# file: {path}\n# removed:\n{old}\n# replaced with:\n{new}\n# test: {test}\n# exit: {r.returncode}\n\n{out}")
    summary = [l for l in out.splitlines() if l.strip().startswith("Tests ")]
    line = f"{name}: exit {r.returncode}; {summary[-1].strip() if summary else '?'}"
  finally:
    subprocess.run(["git", "checkout", "--", path], check=True)
  after = sha(path)
  line += f"; {path} restored, SHA-256 {'equal' if after == before else 'DIFFERENT'} ({after[:16]}…)"
  print(line); summary_lines.append(line)
print(subprocess.run(["git", "status", "--short", "experimental/portability/restore.ts", "experimental/workspace/runtime.ts", "experimental/workspace/context.ts", "experimental/portability/words.ts"], capture_output=True, text=True).stdout or "restored: clean")

(OUT / "summary.txt").write_text("\n".join(summary_lines) + "\n")
