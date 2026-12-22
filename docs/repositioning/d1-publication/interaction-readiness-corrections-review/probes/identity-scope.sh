#!/usr/bin/env bash
# Interaction-readiness corrections review: what changed between the head first reviewed (143e516) and the revised
# head (a520dda), per commit; what did not; the preserved review against the published one. Read-only (git only).
# Usage: identity-scope.sh <repository> <revised head> <first-reviewed head> <base (main)> <commit of the published review>
set -u
REPO=$1; cd "$1"; H=$2; P=$3; B=$4; R=$5
RD=docs/repositioning/d1-publication/interaction-readiness-review
echo "revised head $(git rev-parse $H)  tree $(git rev-parse $H^{tree})"
echo "first-reviewed head $(git rev-parse $P)  (an ancestor of the revised head: $(git merge-base --is-ancestor $P $H && echo yes || echo no))"
echo "base $(git rev-parse $B)  (an ancestor of the revised head: $(git merge-base --is-ancestor $B $H && echo yes || echo no); merge-base $(git merge-base $H $B))"
echo
echo "== commits after the first-reviewed head, each with the areas it changes (A added, M modified, D deleted)"
for c in $(git rev-list --reverse $P..$H); do
  echo "$(git log -1 --format='%h %cd %s' --date=format:'%Y-%m-%d %H:%M:%S %z' $c)   parents: $(git log -1 --format=%p $c)"
  git diff --name-status $c^ $c | awk '{s=$1; p=$NF; n=split(p,a,"/"); k=(a[1]=="docs")?"docs/":(a[1]=="apps"||a[1]=="packages")?a[1]"/"a[2]"/":a[1]; cnt[k" "substr(s,1,1)]++} END{for(k in cnt) printf "      %s %d\n", k, cnt[k]}' | sort
  git diff --numstat $c^ $c -- . ':!docs' | sed 's/^/      outside docs: /'
done
echo
echo "== every path outside docs/ changed between the first-reviewed head and the revised head"
git diff --stat $P $H -- . ':!docs' | cat
echo
echo "== the revised code head: the last commit that changes anything outside docs/"
git log -1 --format='%H %s' $H -- . ':!docs'
echo
echo "== the two comment-only files: the diff with comment lines removed (expect nothing)"
for f in apps/composer/experimental/shell/projects-home.tsx apps/composer/experimental/portability/interaction-readiness.test.ts; do
  echo "-- $f: changed lines that are not comment lines:"
  git diff -U0 $P $H -- $f | grep -E '^[+-]' | grep -vE '^(\+\+\+|---)' | grep -vE '^[+-]\s*(//|\*|/\*)' | sed 's/^/     /'
  echo "   (all changed lines: $(git diff -U0 $P $H -- $f | grep -E '^[+-]' | grep -vcE '^(\+\+\+|---)'))"
done
echo
echo "== unchanged since the first-reviewed head (blob or tree at 143e516 = at the revised head)"
for f in apps/composer/experimental/shell/focus-later.ts apps/composer/experimental/portability/words.ts apps/composer/experimental/workspace/library.tsx apps/composer/experimental/portability/restore.ts apps/composer/experimental/portability/locks.ts apps/composer/experimental/shell/restore-rows.tsx apps/composer/experimental/portability/report.ts apps/composer/experimental/portability/save-copy.ts apps/composer/experimental/workspace/element-inspector.tsx apps/composer/experimental/workspace/data-form.tsx apps/composer/scripts/check-default-artifact.mjs apps/composer/scripts/check-experimental-deploy.mjs apps/composer/next.config.mjs e2e/composer-v5-drawing.spec.ts e2e/serve-composer.mjs pnpm-lock.yaml package.json apps/composer/package.json; do
  a=$(git rev-parse $P:$f 2>/dev/null); b=$(git rev-parse $H:$f 2>/dev/null); echo "  $f  ${a:0:8} ${b:0:8} $([ -n "$a" ] && [ "$a" = "$b" ] && echo same || echo DIFFERENT-OR-MISSING)"
done
for d in apps/composer/app apps/composer/worker apps/composer/lib packages .github acceptance; do a=$(git rev-parse $P:$d 2>/dev/null); b=$(git rev-parse $H:$d 2>/dev/null); echo "  tree $d  ${a:0:8} ${b:0:8} $([ -n "$a" ] && [ "$a" = "$b" ] && echo same || echo DIFFERENT-OR-MISSING)"; done
echo "  playwright and wrangler configurations changed: $(git diff --name-only $P $H -- 'playwright*.ts' 'wrangler*' | wc -l)"
echo "  files changed in e2e/ other than the increment's spec: $(git diff --name-only $P $H -- e2e ':!e2e/composer-interaction-readiness.spec.ts' | wc -l)"
echo "  files changed under apps/composer/experimental other than the three: $(git diff --name-only $P $H -- apps/composer/experimental | grep -vcE 'sticky-clearance.ts|projects-home.tsx|interaction-readiness.test.ts')"
echo "  the performance thresholds as they stand at the revised head (e2e/composer-v5-drawing.spec.ts):"
git show $H:e2e/composer-v5-drawing.spec.ts | grep -nE 'toBeLessThan|1\.35|2\.1\b|1\.40|1\.70' | sed 's/^/     /' | cut -c1-200
echo
echo "== records that existed at the first-reviewed head: lines added and removed between it and the revised head"
git diff --numstat --diff-filter=M $P $H -- docs | cat
echo "deleted or renamed paths: $(git diff --name-status --diff-filter=DR $P $H | wc -l)"
echo "files added: $(git diff --name-status --diff-filter=A $P $H | wc -l)  (under the preserved review: $(git diff --name-only --diff-filter=A $P $H -- $RD | wc -l); under interaction-readiness-evidence/revisions: $(git diff --name-only --diff-filter=A $P $H -- docs/repositioning/d1-publication/functional/interaction-readiness-evidence/revisions | wc -l); elsewhere: $(git diff --name-only --diff-filter=A $P $H | grep -vcE "^$RD/|functional/interaction-readiness-evidence/revisions/"))"
echo
echo "== every removed line in those records: kept whole, with one insertion? (record-additions.py)"
python3 "$(dirname "$0")/record-additions.py" "$REPO" $P $H
echo
echo "== the preserved review in the pull request against the review as published ($R)"
echo "  tree of $RD at the revised head: $(git rev-parse $H:$RD)"
echo "  tree of $RD at $R:               $(git rev-parse $R:$RD)"
echo "  files: $(git ls-tree -r --name-only $H:$RD | wc -l); the commit that added it changes nothing else: $(git diff --name-only a27bce7^ a27bce7 | grep -vc "^$RD/")"
echo "  earlier preserved reviews, tree at 143e516 against the revised head:"
for d in recovery-ux-review a6-3b-corrections-review; do a=$(git rev-parse $P:docs/repositioning/d1-publication/$d 2>/dev/null); b=$(git rev-parse $H:docs/repositioning/d1-publication/$d 2>/dev/null); echo "     $d ${a:0:8} ${b:0:8} $([ -n "$a" ] && [ "$a" = "$b" ] && echo same || echo DIFFERENT-OR-MISSING)"; done
echo "  the original increment's evidence, files changed or removed since 143e516 (outside revisions/): $(git diff --name-status --diff-filter=MDR $P $H -- docs/repositioning/d1-publication/functional/interaction-readiness-evidence | wc -l)"
git diff --name-status --diff-filter=MDR $P $H -- docs/repositioning/d1-publication/functional/interaction-readiness-evidence | sed 's/^/     /'
