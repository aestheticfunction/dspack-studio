#!/usr/bin/env bash
# Interaction-readiness second corrections review: what changed between the head last reviewed (a520dda) and the head
# under review (eebbb07), per commit; what did not; the two preserved reviews against the reviews as published.
# Read-only (git only). (The previous review's script, for this pair of heads and two preserved reviews.)
# Usage: identity-scope.sh <repository> <head> <head last reviewed> <base (main)> <commit of the first published review> <commit of the second>
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
REPO=$1; cd "$1"; H=$2; P=$3; B=$4; R=$5; R2=$6
RD=docs/repositioning/d1-publication/interaction-readiness-review
RD2=docs/repositioning/d1-publication/interaction-readiness-corrections-review
echo "head under review $(git rev-parse $H)  tree $(git rev-parse $H^{tree})"
echo "head last reviewed $(git rev-parse $P)  (an ancestor of the head under review: $(git merge-base --is-ancestor $P $H && echo yes || echo no))"
echo "base $(git rev-parse $B)  (an ancestor of the head under review: $(git merge-base --is-ancestor $B $H && echo yes || echo no); merge-base $(git merge-base $H $B))"
echo
echo "== commits after the head last reviewed, each with the areas it changes (A added, M modified, D deleted)"
for c in $(git rev-list --reverse $P..$H); do
  echo "$(git log -1 --format='%h %cd %s' --date=format:'%Y-%m-%d %H:%M:%S %z' $c)   parents: $(git log -1 --format=%p $c)"
  git diff --name-status $c^ $c | awk '{s=$1; p=$NF; n=split(p,a,"/"); k=(a[1]=="docs")?"docs/":(a[1]=="apps"||a[1]=="packages")?a[1]"/"a[2]"/":a[1]; cnt[k" "substr(s,1,1)]++} END{for(k in cnt) printf "      %s %d\n", k, cnt[k]}' | sort
  git diff --numstat $c^ $c -- . ':!docs' | sed 's/^/      outside docs: /'
done
echo
echo "== every path outside docs/ changed between the head last reviewed and the head under review"
git diff --stat $P $H -- . ':!docs' | cat
echo
echo "== the revised code head: the last commit that changes anything outside docs/"
git log -1 --format='%H %s' $H -- . ':!docs'
echo
echo "== unchanged since the head last reviewed (blob or tree at the head last reviewed = at the head under review)"
for f in apps/composer/experimental/shell/projects-home.tsx apps/composer/experimental/portability/interaction-readiness.test.ts apps/composer/app/globals.css apps/composer/experimental/shell/focus-later.ts apps/composer/experimental/portability/words.ts apps/composer/experimental/workspace/library.tsx apps/composer/experimental/portability/restore.ts apps/composer/experimental/portability/locks.ts apps/composer/experimental/shell/restore-rows.tsx apps/composer/experimental/portability/report.ts apps/composer/experimental/portability/save-copy.ts apps/composer/experimental/workspace/element-inspector.tsx apps/composer/experimental/workspace/data-form.tsx apps/composer/scripts/check-default-artifact.mjs apps/composer/scripts/check-experimental-deploy.mjs apps/composer/next.config.mjs e2e/composer-v5-drawing.spec.ts e2e/serve-composer.mjs pnpm-lock.yaml package.json apps/composer/package.json; do
  a=$(git rev-parse $P:$f 2>/dev/null); b=$(git rev-parse $H:$f 2>/dev/null); echo "  $f  ${a:0:8} ${b:0:8} $([ -n "$a" ] && [ "$a" = "$b" ] && echo same || echo DIFFERENT-OR-MISSING)"
done
for d in apps/composer/app apps/composer/worker apps/composer/lib packages .github acceptance; do a=$(git rev-parse $P:$d 2>/dev/null); b=$(git rev-parse $H:$d 2>/dev/null); echo "  tree $d  ${a:0:8} ${b:0:8} $([ -n "$a" ] && [ "$a" = "$b" ] && echo same || echo DIFFERENT-OR-MISSING)"; done
echo "  playwright and wrangler configurations changed: $(git diff --name-only $P $H -- 'playwright*.ts' 'wrangler*' | wc -l)"
echo "  files changed in e2e/ other than the increment's spec: $(git diff --name-only $P $H -- e2e ':!e2e/composer-interaction-readiness.spec.ts' | wc -l)"
echo "  files changed under apps/composer/experimental other than sticky-clearance.ts: $(git diff --name-only $P $H -- apps/composer/experimental | grep -vc 'sticky-clearance.ts')"
echo "  the performance thresholds as they stand at the head under review (e2e/composer-v5-drawing.spec.ts):"
git show $H:e2e/composer-v5-drawing.spec.ts | grep -nE 'toBeLessThan|1\.35|2\.1\b|1\.40|1\.70' | sed 's/^/     /' | cut -c1-200
echo
echo "== records that existed at the head last reviewed: lines added and removed between it and the head under review"
git diff --numstat --diff-filter=M $P $H -- docs | cat
echo "deleted or renamed paths: $(git diff --name-status --diff-filter=DR $P $H | wc -l)"
echo "files added: $(git diff --name-status --diff-filter=A $P $H | wc -l)  (under the newly preserved review: $(git diff --name-only --diff-filter=A $P $H -- $RD2 | wc -l); under interaction-readiness-evidence/revisions-2: $(git diff --name-only --diff-filter=A $P $H -- docs/repositioning/d1-publication/functional/interaction-readiness-evidence/revisions-2 | wc -l); elsewhere: $(git diff --name-only --diff-filter=A $P $H | grep -vcE "^$RD2/|functional/interaction-readiness-evidence/revisions-2/"))"
echo
echo "== every removed line in those records: kept whole, with one insertion? (record-additions.py)"
python3 "$HERE/record-additions.py" "$REPO" $P $H
echo
echo "== the preserved reviews in the pull request against the reviews as published"
echo "  tree of $RD at the head under review: $(git rev-parse $H:$RD)"
echo "  tree of $RD at $R:               $(git rev-parse $R:$RD)"
echo "  tree of $RD2 at the head under review: $(git rev-parse $H:$RD2)"
echo "  tree of $RD2 at $R2:               $(git rev-parse $R2:$RD2)"
echo "  files: $(git ls-tree -r --name-only $H:$RD2 | wc -l); the commit that added it (63a2b52) changes nothing else: $(git diff --name-only 63a2b52^ 63a2b52 | grep -vc "^$RD2/")"
echo "  earlier preserved reviews, tree at the head last reviewed against the head under review:"
for d in recovery-ux-review a6-3b-corrections-review interaction-readiness-review; do a=$(git rev-parse $P:docs/repositioning/d1-publication/$d 2>/dev/null); b=$(git rev-parse $H:docs/repositioning/d1-publication/$d 2>/dev/null); echo "     $d ${a:0:8} ${b:0:8} $([ -n "$a" ] && [ "$a" = "$b" ] && echo same || echo DIFFERENT-OR-MISSING)"; done
E=docs/repositioning/d1-publication/functional/interaction-readiness-evidence
echo "  the increment's evidence, files changed or removed since the head last reviewed: $(git diff --name-status --diff-filter=MDR $P $H -- $E | wc -l)"
git diff --name-status --diff-filter=MDR $P $H -- $E | sed 's/^/     /'
echo "  its README: lines added $(git diff --numstat $P $H -- $E/README.md | cut -f1), removed $(git diff --numstat $P $H -- $E/README.md | cut -f2)"
echo "  its manifest: lines added $(git diff --numstat $P $H -- $E/SHA256SUMS | cut -f1), removed $(git diff --numstat $P $H -- $E/SHA256SUMS | cut -f2); removed lines:"
git diff -U0 $P $H -- $E/SHA256SUMS | grep '^-[^-]' | sed 's/^/     /'
echo "  manifest lines at the head last reviewed still present, hash and path, at the head under review: $(comm -12 <(git show $P:$E/SHA256SUMS | sort) <(git show $H:$E/SHA256SUMS | sort) | wc -l) of $(git show $P:$E/SHA256SUMS | wc -l)"
