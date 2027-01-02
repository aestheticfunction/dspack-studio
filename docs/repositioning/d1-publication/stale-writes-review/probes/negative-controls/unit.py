#!/usr/bin/env python3
"""Independent acceptance review of SW-1 (PR #211): the reviewer's own negative controls at the modules' level.

Each protection is taken out of a scratch checkout of the candidate (dd6ce2c6), one at a time, and the candidate's unit
tests for it are run. A protection counts as guarded only if a test fails without it. The file is put back each time
(`git checkout`), and the tests are run once more at the end to show they pass on the candidate as it is.

The mutations were chosen and written by the reviewer from the candidate's source; the candidate's own
negative-controls scripts were not used.

usage: unit.py <checkout of the candidate>
"""
import re, subprocess, sys

ROOT = sys.argv[1]
APP = ROOT + "/apps/composer"
TESTS = ["experimental/workspace/stale-writes.test.ts", "experimental/portability/a6-3b-save.test.ts"]

M = [
    ("compositions: the comparison of what was read with what is stored (changedSince)", "experimental/workspace/authoring.ts",
     "return records.some((kind) => storedText(kind, store) !== read[kind]) ? changedElsewhere(`${whose(loaded)} compositions`) : null;", "return null;"),
    ("compositions: the approved versions are compared too, not the drafts alone", "experimental/workspace/authoring.ts",
     'records: readonly Authored[] = ["drafts", "versions"]): string | null {', 'records: readonly Authored[] = ["drafts"]): string | null {'),
    ("approval: the versions are looked at once more just before the write", "experimental/workspace/authoring.ts",
     "if (store && storedText(\"versions\", store) !== versionsText) return { ok: false, reason: changedElsewhere(`${whose(loaded)} compositions`) };", ""),
    ("compositions: a project no longer listed is refused (removedSince)", "experimental/workspace/authoring.ts",
     'return typeof listed === "function" && listed() === false ? REMOVED_ELSEWHERE.replace(/^T/, "t") : null;', "return null;"),
    ("compositions: after its own write the page holds what it wrote (wroteRecord)", "experimental/workspace/authoring.ts",
     "return written.ok && store && read ? { ...loaded, stored: { ...loaded.stored, read: { ...read, [kind]: storedText(kind, store) } } } : loaded;", "return loaded;"),
    ("journeys and screens: the comparison (refusal)", "app/page-writes.ts",
     "if (now === undefined || !held.has(key) || now === held.get(key)) return null;", "if (now !== undefined) return null;"),
    ("journeys and screens: a project no longer listed is refused", "app/page-writes.ts",
     "if (isListed(project) === false) return `${REMOVED_ELSEWHERE}. This change was not saved.`;", ""),
    ("journeys and screens: after its own write the page holds what it wrote (wrote)", "app/page-writes.ts",
     "  held.set(key, textOf(key));\n  stillKept(", "  stillKept("),
    ("the same moment: a write that was replaced is said (look)", "app/page-writes.ts",
     "for (const told of [...listeners].reverse()) if (told({ where: l.where, text: l.text })) break;", ""),
    ("the same moment: the page looks again at the end, in case the browser said nothing", "app/page-writes.ts",
     "    look();\n    if (looks.size === 0)", "    if (looks.size === 0)"),
    ("Save a copy: when a project was last opened is not compared (the third correction)", "experimental/portability/save-copy.ts",
     "JSON.stringify(entry && { ...entry, lastOpenedAt: undefined })", "JSON.stringify(entry)"),
    ("the list: a project just made is not written again when it opens (the first correction)", "app/project-list.ts",
     "if (id === justMade) return void (justMade = null);", ""),
    ("the list: a rename compares names", "app/project-list.ts",
     "(entry) => (entry.name !== shown && entry.name !== name ? null : { ...entry, name: name || entry.name, updatedAt: Date.now() })", "(entry) => ({ ...entry, name: name || entry.name, updatedAt: Date.now() })"),
    ("the list: changes take the list's lock (inTurn)", "app/project-list.ts",
     "  const locks = browserLocks();\n  let ran: { value: T } | null = null;", "  const locks = null as ReturnType<typeof browserLocks>;\n  let ran: { value: T } | null = null;"),
    ("the list: a lock not given in time changes nothing", "app/project-list.ts",
     'if ((e as { name?: unknown } | null)?.name === "TimeoutError") return null;', ""),
    ("the list: an entry this build does not recognize is written back", "app/project-registry.ts",
     "const list = next === \"remove\" ? [...all.slice(0, at), ...all.slice(at + 1)] : [...all.slice(0, at), next, ...all.slice(at + 1)];",
     "const known = all.filter((e) => holdable(e)); const list = next === \"remove\" ? known.filter((e) => (e as StoredProject).id !== id) : known.map((e) => ((e as StoredProject).id === id ? next : e));"),
    ("the list's lock is kept a little after the write (SETTLE_MS)", "app/web-locks.ts",
     "if (lock !== null) await settle();", ""),
    ("the public build: the new modules are reached only behind the literal flag", "app/state.tsx",
     'const pageWrites = () => (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" ? (require("./page-writes")', 'const pageWrites = () => (true ? (require("./page-writes")'),
]

def run():
    p = subprocess.run(["pnpm", "exec", "vitest", "run", *TESTS, "--reporter=verbose"], cwd=APP, capture_output=True, text=True)
    out = re.sub(r"\x1b\[[0-9;]*m", "", p.stdout + p.stderr)
    # The first run of this script misread vitest's output (it took the "Failed Tests N" heading for the tally and matched no
    # test name), and so printed NOT CAUGHT for every one although each had failures. Kept: unit-first-run-misread.txt.
    failed = sorted(set(m.strip() for m in re.findall(r"^\s*FAIL\s+(.*?)$", out, re.M)))
    tally = re.findall(r"^\s*Tests\s+(\d.*)$", out, re.M)
    return p.returncode, failed, (tally[-1] if tally else "no tally: " + out[-300:])

caught = 0
for n, (what, path, old, new) in enumerate(M, 1):
    f = f"{APP}/{path}"
    src = open(f, encoding="utf8").read()
    if src.count(old) != 1:
        print(f"{n:2}. {what}\n    NOT APPLIED: the text to take out occurs {src.count(old)} times in {path}\n"); continue
    open(f, "w", encoding="utf8").write(src.replace(old, new))
    try:
        code, failed, tally = run()
    finally:
        subprocess.run(["git", "checkout", "--", "apps/composer/" + path], cwd=ROOT, check=True)
    names = [x.split(" > ", 1)[1] if " > " in x else x for x in failed]
    ok = code != 0 and len(names) > 0
    caught += ok
    print(f"{n:2}. {what}  [{path}]\n    {'CAUGHT' if ok else 'NOT CAUGHT'}: {tally}")
    for x in names[:6]: print(f"      x {x[:200]}")
    if len(names) > 6: print(f"      … and {len(names) - 6} more")
    print(flush=True)
print(f"{caught} of {len(M)} caught")
code, failed, tally = run()
print(f"the candidate as it is, after the last one was put back: exit {code}; {tally}")
print(subprocess.run(["git", "status", "--short", "--", "apps"], cwd=ROOT, capture_output=True, text=True).stdout or "no file of apps/ differs from the candidate")
