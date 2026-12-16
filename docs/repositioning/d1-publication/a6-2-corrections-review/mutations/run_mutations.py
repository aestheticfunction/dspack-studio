#!/usr/bin/env python3
"""
A6.2 corrections review: bounded scratch mutations of the SF-1 comparison in validate.ts.
The three the candidate's record reports (M1 to M3) and two of the reviewer's (M4, M5). Each is one textual
replacement applied to a SCRATCH worktree of the revised candidate, run against the candidate's eight test files and
the reviewer's probe q1 (as the revised candidate), then reverted with `git checkout`.
Usage: run_mutations.py <scratch worktree> <probe source dir> <run-probes script> <output file>
"""
import re, subprocess, sys
WT, SRC, RUN, OUT = sys.argv[1:5]
F = f"{WT}/apps/composer/experimental/portability/validate.ts"
LINE = "  return representable(reading) && serialize(reading) === serialize(definition) ? parsed : null;"
M = [
 ("M1", "the comparison removed: whatever the parser accepts is planned (the previously reviewed behavior)", LINE, "  return parsed;"),
 ("M2", "status retained in the comparison: the parsed definition WITH status against the file's", LINE, "  return representable(parsed) && serialize(parsed) === serialize(definition) ? parsed : null;"),
 ("M3", "the parser's reading compared with itself", LINE, "  return representable(reading) && serialize(reading) === serialize(reading) ? parsed : null;"),
 ("M4", "(reviewer's) finalized versions exempt from the comparison", LINE, '  return status === "approved" || (representable(reading) && serialize(reading) === serialize(definition)) ? parsed : null;'),
 ("M5", "(reviewer's) only the serialized LENGTHS compared (member reordering slips through)", LINE, "  return representable(reading) && serialize(reading).length === serialize(definition).length ? parsed : null;"),
]
ansi = re.compile(r"\x1b\[[0-9;]*m")
def sh(cmd, **kw): return subprocess.run(cmd, shell=True, capture_output=True, text=True, **kw)
def tests():
    r = sh("npx vitest run experimental/portability --reporter=verbose", cwd=f"{WT}/apps/composer")
    o = ansi.sub("", r.stdout + r.stderr)
    return r.returncode, re.findall(r"^\s+Tests\s+(.*)$", o, re.M), sorted(set(re.findall(r"^ FAIL  (.+)$", o, re.M))), ("error TS" in o or "Transform failed" in o)
def probes():
    r = sh(f"REVIEW_CANDIDATE=new {RUN} {WT} {SRC} {WT}/../q-mut-out")
    o = ansi.sub("", r.stdout + r.stderr)
    return r.returncode, sorted(set(re.findall(r"^ FAIL  (.+)$", o, re.M)))
out = []
src = open(F).read()
assert src.count(LINE) == 1
c, totals, fails, _ = tests(); pc, pf = probes()
out.append(f"# scratch mutations of the SF-1 comparison, against the revised candidate ({sh('git rev-parse HEAD', cwd=WT).stdout.strip()})")
out.append(f"baseline, unmutated: candidate's eight files exit {c} ({totals}); reviewer's probe q1 exit {pc}\n")
for mid, what, a, b in M:
    open(F, "w").write(src.replace(a, b))
    c, totals, fails, broke = tests(); pc, pf = probes()
    sh("git checkout -- apps/composer/experimental/portability/validate.ts", cwd=WT)
    out.append(f"{mid}: {what}\n    {b.strip()}")
    out.append(f"  candidate's tests: {'KILLED' if c else 'SURVIVED'} ({totals}){' [did not compile]' if broke else ''}")
    for f in fails[:6]: out.append(f"    x {f[:210]}")
    if len(fails) > 6: out.append(f"    … and {len(fails) - 6} more")
    out.append(f"  reviewer's probe q1: {'KILLED' if pc else 'SURVIVED'}")
    for f in pf: out.append(f"    x {f[:210]}")
    out.append("")
st = sh("git status --short", cwd=WT).stdout.strip()
c, totals, _, _ = tests()
out.append(f"scratch worktree after every mutation was reverted: {'clean' if not st else st}")
out.append(f"candidate's eight files, unmutated, after the run: exit {c} ({totals})")
open(OUT, "w").write("\n".join(out) + "\n"); print("\n".join(out))
