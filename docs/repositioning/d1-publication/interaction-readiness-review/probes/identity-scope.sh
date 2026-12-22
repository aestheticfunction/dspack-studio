#!/usr/bin/env bash
# Interaction-readiness review: scope per commit, the code head, and what is preserved. Read-only (git only).
# Usage: identity-scope.sh <repository> <head sha> <base sha>
set -u
cd "$1"; H=$2; B=$3
echo "head $(git rev-parse $H)  tree $(git rev-parse $H^{tree})"
echo "base $(git rev-parse $B)  tree $(git rev-parse $B^{tree})"
echo "merge-base $(git merge-base $H $B)  (the base is an ancestor of the head: $(git merge-base --is-ancestor $B $H && echo yes || echo no))"
echo
echo "== commits base..head, each with the top-level areas it changes (files added/modified/deleted)"
for c in $(git rev-list --reverse $B..$H); do
  echo "$(git log -1 --format='%h %ad %s' --date=format:'%Y-%m-%d %H:%M:%S %z' $c)"
  git diff --name-status $c^ $c | awk '{s=$1; p=$NF; n=split(p,a,"/"); k=(a[1]=="docs")?"docs/":(a[1]=="apps"||a[1]=="packages")?a[1]"/"a[2]"/":a[1]; cnt[k" "substr(s,1,1)]++} END{for(k in cnt) printf "      %s %d\n", k, cnt[k]}' | sort
done
echo
echo "== code and tests: every path outside docs/ changed between base and head"
git diff --stat $B $H -- . ':!docs' | cat
echo
echo "== the code head: the last commit that changes anything outside docs/"
git log -1 --format='%H %s' $H -- . ':!docs'
echo "paths outside docs/ changed after it: $(git diff --name-only $(git log -1 --format=%H $H -- . ':!docs') $H -- . ':!docs' | wc -l)"
echo
echo "== files said to be unchanged by design (blob at base = blob at head)"
for f in apps/composer/experimental/portability/restore.ts apps/composer/experimental/portability/locks.ts apps/composer/experimental/shell/restore-rows.tsx apps/composer/experimental/portability/report.ts apps/composer/experimental/portability/save-copy.ts apps/composer/experimental/workspace/runtime.ts apps/composer/experimental/workspace/storage.ts apps/composer/app/project-registry.ts pnpm-lock.yaml; do
  a=$(git rev-parse $B:$f 2>/dev/null); b=$(git rev-parse $H:$f 2>/dev/null); echo "  $f  ${a:0:8} ${b:0:8} $([ "$a" = "$b" ] && echo same || echo DIFFERENT)"
done
for d in apps/composer/app packages .github; do echo "  tree $d  $(git rev-parse $B:$d | cut -c1-8) $(git rev-parse $H:$d | cut -c1-8) $([ "$(git rev-parse $B:$d)" = "$(git rev-parse $H:$d)" ] && echo same || echo DIFFERENT)"; done
echo "  playwright configurations changed: $(git diff --name-only $B $H -- 'playwright*.ts' | tr '\n' ' ')"
echo "  thresholds: lines changed in e2e/ outside the new spec: $(git diff --numstat $B $H -- e2e ':!e2e/composer-interaction-readiness.spec.ts' | wc -l)"
echo
echo "== RU-RL-1 and RU-RL-1a code at e7d8ec5 (where the repeated runs and their controls were made) against the head"
for f in apps/composer/experimental/shell/projects-home.tsx apps/composer/experimental/shell/focus-later.ts apps/composer/experimental/portability/words.ts; do
  echo "  $f  $([ "$(git rev-parse e7d8ec5:$f)" = "$(git rev-parse $H:$f)" ] && echo same || echo DIFFERENT)"; done
echo "  sticky-clearance.ts at d13dad2 against the head: $([ "$(git rev-parse d13dad2:apps/composer/experimental/workspace/sticky-clearance.ts)" = "$(git rev-parse $H:apps/composer/experimental/workspace/sticky-clearance.ts)" ] && echo same || echo DIFFERENT)"
echo
echo "== records that existed at the base: lines added and removed (a removal is a change to an accepted record)"
git diff --numstat --diff-filter=M $B $H -- docs | cat
echo "deleted or renamed paths under docs/: $(git diff --name-status --diff-filter=DR $B $H -- docs | wc -l)"
echo
echo "== the same, for this increment's own commits only (1620e73^..head)"
git diff --numstat --diff-filter=M 1620e73^ $H -- docs | cat
echo "deleted or renamed: $(git diff --name-status --diff-filter=DR 1620e73^ $H | wc -l)"
echo
echo "== the preserved Recovery UX review"
echo "  tree at head: $(git rev-parse $H:docs/repositioning/d1-publication/recovery-ux-review)"
echo "  tree at 66092bd: $(git rev-parse 66092bd:docs/repositioning/d1-publication/recovery-ux-review 2>/dev/null || echo 'commit not fetched')"
