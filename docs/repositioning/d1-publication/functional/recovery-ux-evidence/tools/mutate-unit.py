#!/usr/bin/env python3
"""Unit mutants of restore.ts for recovery-ux.test.ts's D tests (RECOVERY-UX.md section 12): each makes an exception
inside Finish restoring or Remove what was copied remove copied content (the uncertain cleanup R-1's correction must
never need). restore.ts is not changed by the correction; these show the D tests see such a change. Each file restored
from git and checked against HEAD's SHA-256. Usage: mutate-unit.py <out-file>"""
import hashlib, pathlib, subprocess, sys
ROOT = pathlib.Path("/home/user/dspack-studio"); F = ROOT / "apps/composer/experimental/portability/restore.ts"
MUTANTS = {
    "MU-1 Finish restoring drops what was copied when its commit throws": (
        "    const result = await commit(deps, locks, entry, keys);\n",
        "    let result: Commit;\n    try {\n      result = await commit(deps, locks, entry, keys);\n    } catch (e) {\n      for (const k of keys) dropKey(base, k);\n      throw e;\n    }\n"),
    "MU-2 Remove what was copied removes before it asks for its lock": (
        "  const held = await locks.ifAvailable(restoreLock(id), async (): Promise<RemoveOutcome> => {\n    const registry = readRegistry(base);\n    if (!registry.readable) return { kind: \"refused\", id, why: \"registry-unreadable\" };\n    if (entryOf(registry, id)) return { kind: \"refused\", id, why: \"listed\" };\n    const journal",
        "  for (const k of restoreKeys(id).plain) dropKey(base, k);\n  const held = await locks.ifAvailable(restoreLock(id), async (): Promise<RemoveOutcome> => {\n    const registry = readRegistry(base);\n    if (!registry.readable) return { kind: \"refused\", id, why: \"registry-unreadable\" };\n    if (entryOf(registry, id)) return { kind: \"refused\", id, why: \"listed\" };\n    const journal"),
}
head = subprocess.run(["git", "-C", str(ROOT), "show", "HEAD:apps/composer/experimental/portability/restore.ts"], capture_output=True, check=True).stdout
out = []
for name, (old, new) in MUTANTS.items():
    src = head.decode(); assert src.count(old) == 1, name
    F.write_text(src.replace(old, new))
    r = subprocess.run("npx vitest run experimental/portability/recovery-ux.test.ts", shell=True, cwd=ROOT / "apps/composer", capture_output=True, text=True)
    subprocess.run(["git", "-C", str(ROOT), "checkout", "--", str(F)], check=True)
    ok = hashlib.sha256(F.read_bytes()).hexdigest() == hashlib.sha256(head).hexdigest()
    import re
    txt = re.sub(r"\x1b\[[0-9;]*m", "", r.stdout + r.stderr)
    failed = [l.strip() for l in txt.splitlines() if l.strip().startswith("×")]
    total = [l for l in txt.splitlines() if "Tests " in l]
    out.append(f"# {name}\nrestored to HEAD: {ok}\n{total[-1].strip() if total else '(no total)'}\n" + "\n".join(f[:170] for f in failed) + "\n")
pathlib.Path(sys.argv[1]).write_text("\n".join(out))
print("\n".join(out))
