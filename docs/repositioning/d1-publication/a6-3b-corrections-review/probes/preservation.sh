#!/usr/bin/env bash
# Targeted review of A6.3b corrections: what changed between the first reviewed head and the corrected head,
# and what did not. Read-only git queries. Usage: preservation.sh <repo>
set -u
cd "$1"
B=6c9f2fe7a9ef3bcce8a268b22b5740a54fda3852   # first reviewed head
H=14d14c3293a0840213657921256ab9eaf4e8df95   # corrected head, reviewed here
M=e2ecfde444dac1baed658836c1b78b8d59c0d600   # main
R=756311c0bd20b5d152843671688c9416de5ba794   # first independent review
F=docs/repositioning/d1-publication/functional
echo "== identities"
echo "head      $(git rev-parse $H)"
echo "baseline  $(git rev-parse $B)"
echo "main      $(git rev-parse $M)"
echo "merge-base(main, head) $(git merge-base $M $H)"
echo "baseline is ancestor of head: $(git merge-base --is-ancestor $B $H && echo yes || echo no)"
echo "== commits baseline..head"
git log --reverse --format='%h %s' $B..$H
echo "== per-commit files outside docs/"
for c in $(git rev-list --reverse $B..$H); do echo "-- $(git log -1 --format='%h %s' $c)"; git diff --name-status $c^ $c -- . ':!docs' | sed 's/^/   /'; done
echo "== baseline..head outside docs/ (numstat)"
git diff --numstat $B $H -- . ':!docs'
echo "== baseline..head under docs/: status counts"
git diff --name-status $B $H -- docs | cut -c1 | sort | uniq -c
echo "== baseline..head under docs/: modified or deleted files"
git diff --name-status $B $H -- docs | grep -v '^A'
echo "== added docs by directory"
git diff --name-status $B $H -- docs | grep '^A' | awk '{print $2}' | sed -E 's#/[^/]+$##' | sort | uniq -c
echo "== the preserved review equals the review commit's directory"
echo "tree at head   $(git rev-parse $H:docs/repositioning/d1-publication/a6-3b-review)"
echo "tree at review $(git rev-parse $R:docs/repositioning/d1-publication/a6-3b-review)"
echo "files          $(git ls-tree -r --name-only $H docs/repositioning/d1-publication/a6-3b-review | wc -l)"
echo "== A6.3b.md: sections 1 to 21 unchanged"
n=$(git show $B:$F/A6.3b.md | wc -l)
echo "baseline lines $n; head lines $(git show $H:$F/A6.3b.md | wc -l)"
echo "first $n lines identical: $(cmp -s <(git show $B:$F/A6.3b.md) <(git show $H:$F/A6.3b.md | head -n $n) && echo yes || echo no)"
echo "numstat: $(git diff --numstat $B $H -- $F/A6.3b.md)"
echo "== A6-DECISIONS.md: sections 1 to 15 unchanged"
n=$(git show $B:$F/A6-DECISIONS.md | wc -l)
echo "first $n lines identical: $(cmp -s <(git show $B:$F/A6-DECISIONS.md) <(git show $H:$F/A6-DECISIONS.md | head -n $n) && echo yes || echo no)"
echo "numstat: $(git diff --numstat $B $H -- $F/A6-DECISIONS.md)"
echo "== ROADMAP.md diff"
git diff $B $H -- $F/ROADMAP.md | cut -c1-400
echo "== other modified docs"
for f in $(git diff --name-status $B $H -- docs | grep '^M' | awk '{print $2}' | grep -v -e A6.3b.md -e A6-DECISIONS.md -e ROADMAP.md); do echo "-- $f"; git diff --numstat $B $H -- $f; git diff $B $H -- $f | grep '^[-+]' | cut -c1-300; done
echo "== unchanged since the baseline (empty diff expected)"
for p in apps/composer/app packages apps/authority .github pnpm-lock.yaml package.json apps/composer/package.json apps/composer/wrangler.jsonc apps/composer/wrangler.toml apps/composer/worker apps/composer/next.config.mjs \
  apps/composer/experimental/portability/save.ts apps/composer/experimental/portability/contract.ts apps/composer/experimental/portability/plan.ts apps/composer/experimental/portability/validate.ts apps/composer/experimental/portability/hash.ts apps/composer/experimental/portability/history.ts apps/composer/experimental/portability/env.ts \
  apps/composer/experimental/portability/restore.ts apps/composer/experimental/portability/locks.ts apps/composer/experimental/workspace apps/composer/experimental/shell/save-copy-dialog.tsx apps/composer/experimental/shell/restore-rows.tsx apps/composer/experimental/shell/what-arrived.tsx \
  e2e/composer-v5-drawing.spec.ts e2e/composer-a6-3b-recovery.spec.ts e2e/a6-3b.ts playwright.config.ts scripts/check-experimental-deploy.mjs; do
  if git cat-file -e $H:$p 2>/dev/null; then echo "$(git diff --quiet $B $H -- $p && echo unchanged || echo CHANGED)  $p"; else echo "absent     $p"; fi
done
echo "== every e2e file other than the new spec, and every experimental source other than the three corrected"
git diff --name-status $B $H -- e2e apps/composer/experimental scripts playwright.composer-experimental.config.ts
echo "== the playwright configuration's change"
git diff $B $H -- playwright.composer-experimental.config.ts | grep '^[-+]' | cut -c1-600
echo "== thresholds"
git show $H:e2e/composer-v5-drawing.spec.ts | grep -n "const LIMIT\|1\.40\|1\.70\|WATCH" | cut -c1-200
echo "== the N7 test's file: last commit touching it"
git log -1 --format='%h %s' $H -- e2e/composer-a6-3b-recovery.spec.ts
echo "== the tests' commit changes no source (178430a against baseline, outside docs)"
git diff --name-status $B 178430a -- . ':!docs'
echo "== head's tests against the tests' commit (should be the approval control's three lines only)"
git diff 178430a $H -- e2e/composer-a6-3b-corrections.spec.ts apps/composer/experimental/portability/a6-3b-corrections.test.ts | grep '^[-+]' | cut -c1-300
echo "(empty above: the committed tests are those of 178430a)"
echo "== the playwright configuration: removing the new spec's name gives the baseline file"
python3 - <<'PY'
import subprocess
g=lambda rev: subprocess.run(["git","show",f"{rev}:playwright.composer-experimental.config.ts"],capture_output=True,text=True).stdout
a=g("6c9f2fe7a9ef3bcce8a268b22b5740a54fda3852"); b=g("14d14c3293a0840213657921256ab9eaf4e8df95")
print("equal after removal:", b.replace(', "composer-a6-3b-corrections.spec.ts"','')==a, "| occurrences of the name:", b.count("composer-a6-3b-corrections.spec.ts"))
PY
echo "== N7's file (e2e/composer-a6-3b-tabs.spec.ts): last commit, and unchanged since the baseline"
git log -1 --format='%h %s' $H -- e2e/composer-a6-3b-tabs.spec.ts
echo "$(git diff --quiet $B $H -- e2e/composer-a6-3b-tabs.spec.ts && echo unchanged || echo CHANGED)  e2e/composer-a6-3b-tabs.spec.ts"
echo "== a6-3b-evidence/SHA256SUMS: lines removed from the baseline's manifest"
git diff $B $H -- $F/a6-3b-evidence/SHA256SUMS | grep '^-[^-]'
echo "== every file of the baseline's a6-3b-evidence other than README.md and SHA256SUMS is unchanged"
git diff --name-status $B $H -- $F/a6-3b-evidence | grep -v '^A' 
echo "== governing records (architecture, decisions, closure records): status against the baseline"
for f in $(git ls-tree --name-only $B $F/ | grep '\.md$'); do echo "$(git diff --quiet $B $H -- $f && echo unchanged || echo changed)  $f"; done | sort | uniq -c -w9 | cut -c1-200
git diff --name-status $B $H -- "$F" ":!$F/a6-3b-evidence" docs/repositioning/d1-publication/v6
