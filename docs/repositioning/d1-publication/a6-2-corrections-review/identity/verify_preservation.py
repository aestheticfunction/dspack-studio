#!/usr/bin/env python3
"""
A6.2 corrections review: preservation checks at the revised candidate. Read-only (git plumbing and sha256sum -c).
Usage: verify_preservation.py <worktree checked out at the revised candidate>
"""
import subprocess, sys, os

WT = sys.argv[1]
C = "8f482f5768d280eb46682e8b16e1941ff4535650"
OLD = "22996f4ed64814e23bec20a39cab38fc99531ede"
REVIEW = "adf2b09a254c8e19c1741ccec2e6e663c2956954"
D = "docs/repositioning/d1-publication"


def git(*a):
    return subprocess.run(["git", *a], cwd=WT, capture_output=True, text=True).stdout.strip()


def rev(spec):
    r = subprocess.run(["git", "rev-parse", "-q", "--verify", spec], cwd=WT, capture_output=True, text=True)
    return r.stdout.strip() if r.returncode == 0 else "absent"


def check(base, listfile):
    r = subprocess.run(["sha256sum", "-c", listfile], cwd=os.path.join(WT, base), capture_output=True, text=True)
    lines = [l for l in r.stdout.splitlines() if l.strip()]
    return sum(l.endswith(": OK") for l in lines)


print(f"Preservation at the revised candidate {C}")
print(f"against the previously reviewed candidate {OLD}, main b0815a4 and the review commit {REVIEW}")
print(f"worktree HEAD: {git('rev-parse', 'HEAD')}; status: {git('status', '--short') or 'clean'}\n")

print("== the original independent review ==")
for name, c in [("adf2b09", REVIEW), ("1f03897", "1f03897"), ("the candidate", C)]:
    print(f"tree at {name}: {rev(f'{c}:{D}/a6-2-review')}")
files = git("ls-files", f"{D}/a6-2-review").splitlines()
n = sum(1 for l in open(os.path.join(WT, D, "a6-2-review/SHA256SUMS")) if l.strip())
print(f"tracked files: {len(files)}; checksums OK: {check(f'{D}/a6-2-review', 'SHA256SUMS')} of {n}")
outside = [f for f in git("diff-tree", "--no-commit-id", "--name-only", "-r", "1f03897").splitlines() if not f.startswith(f"{D}/a6-2-review/")]
print(f"1f03897 touches {len(outside)} files outside the review directory\n")

print("== architecture records and research evidence: at the candidate / at 22996f4 / at the checkpoint ==")
for p, cp in [("functional/A6.2-ARCHITECTURE.md", "0268b9b"), ("functional/a6-2-architecture-evidence", "0268b9b"), ("functional/A6-ARCHITECTURE.md", "2e8f105"), ("functional/a6-architecture-evidence", "2e8f105")]:
    a, b, c = rev(f"{C}:{D}/{p}"), rev(f"{OLD}:{D}/{p}"), rev(f"{cp}:{D}/{p}")
    print(f"{'same   ' if a == b == c else 'CHANGED'} {p}: {a} / {b} / {c} ({cp})")
print()

print("== every review folder present at 22996f4, tree compared with the candidate ==")
olds = [d for d in git("ls-tree", "-d", "--name-only", OLD, f"{D}/").splitlines() if d.endswith("-review")]
for d in olds:
    print(f"{'identical' if rev(f'{OLD}:{d}') == rev(f'{C}:{d}') else 'CHANGED  '} {d}")
news = [d for d in git("ls-tree", "-d", "--name-only", C, f"{D}/").splitlines() if d.endswith("-review")]
print(f"review folders: {len(olds)} at 22996f4, {len(news)} at the candidate; added: {sorted(set(news) - set(olds))}\n")

print("== every SHA256SUMS file at the candidate: entries | OK | tree against 22996f4 | path ==")
tot = full = 0
for f in [x for x in git("ls-files").splitlines() if x.endswith("SHA256SUMS")]:
    d = os.path.dirname(f)
    n = sum(1 for l in open(os.path.join(WT, f)) if l.strip())
    base, ok = d, check(d, "SHA256SUMS")
    if ok != n:
        base = os.path.dirname(d)
        ok = check(base, os.path.basename(d) + "/SHA256SUMS")
    a, b = rev(f"{OLD}:{base}"), rev(f"{C}:{base}")
    print(f"{n} | {ok} | {'identical' if a == b else 'new' if a == 'absent' else 'changed'} | {f}")
    tot += 1
    full += ok == n
print(f"checksum files: {tot}; fully OK: {full}\n")

print("== the one changed evidence folder, functional/a6-2-evidence ==")
ch = git("diff", "--name-status", OLD, C, "--", f"{D}/functional/a6-2-evidence").splitlines()
for l in ch:
    if not l.startswith("A"):
        print(l)
added = [l.split("\t")[1] for l in ch if l.startswith("A")]
print(f"added: {len(added)} files; outside corrections/: {sum('/corrections/' not in a for a in added)}\n")

print("== documentation modified (not added) 22996f4..candidate ==")
print("\n".join(l for l in git("diff", "--name-status", OLD, C, "--", "docs").splitlines() if not l.startswith("A")))
print()
print("== each commit 22996f4..candidate: files outside docs/ ==")
for c in git("rev-list", "--reverse", f"{OLD}..{C}").splitlines():
    out = [f for f in git("diff-tree", "--no-commit-id", "--name-only", "-r", c).splitlines() if not f.startswith("docs/")]
    print(f"{git('log', '-1', '--format=%H %s', c)[:120]}\n    outside docs/: {out or 'none'}")
print()
print("== 22996f4..candidate outside docs/ ==")
print(git("diff", "--stat", OLD, C, "--", ".", ":!docs"))
print(f"== d5ef1ed..candidate outside docs/: {len([f for f in git('diff', '--name-only', 'd5ef1ed', C).splitlines() if not f.startswith('docs/')])} files")
print()
print("== blobs of the modules, fixtures and helpers of the portability directory: 22996f4 against the candidate ==")
P = "apps/composer/experimental/portability"
for f in git("ls-tree", "-r", "--name-only", C, P).splitlines():
    a, b = rev(f"{OLD}:{f}"), rev(f"{C}:{f}")
    print(f"{'same   ' if a == b else 'CHANGED'} {f}")
print()
print("== protected files and trees: main b0815a4 against the candidate ==")
for p in ["pnpm-lock.yaml", "package.json", "pnpm-workspace.yaml", ".github", "packages", "e2e", "acceptance", "apps/web", "apps/agent", "apps/authority", "apps/composer-runner", "apps/composer/app", "apps/composer/scripts", "apps/composer/lib", "apps/composer/package.json", "apps/composer/next.config.mjs", "apps/composer/experimental/workspace", "apps/composer/experimental/compositions", "apps/composer/experimental/blocks", "apps/composer/experimental/design-system", "apps/composer/experimental/shell", "docs/repositioning/protocol-check", "docs/repositioning/s3"]:
    a, b = rev(f"b0815a4:{p}"), rev(f"{C}:{p}")
    print(f"{'same   ' if a == b and a != 'absent' else 'absent ' if a == b else 'CHANGED'} {a[:12]} {p}")
exp = [l for l in git("diff", "--name-status", "b0815a4", C, "--", "apps", "packages", "e2e", ".github").splitlines()]
print(f"\nmain..candidate under apps/, packages/, e2e/, .github/: {len(exp)} files, all added under {P}/: {all(l.startswith('A') and P in l for l in exp)}")
