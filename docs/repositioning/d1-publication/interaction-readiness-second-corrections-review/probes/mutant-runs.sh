#!/usr/bin/env bash
# Interaction-readiness second corrections review: each mutant of mutants-r3.py applied to the head's source in a second
# worktree (the build worktree), the experimental artifact built there, the source restored from git, the artifact
# moved to apps/composer/out-mutant of the worktree the tests run from (whose own out-experimental, the head's, is never
# touched), and the candidate's tests named by the mutant run against it in BOTH A2UI versions. For m0, p4 and p4a the
# test P11 AS FIRST WRITTEN (the spec at 81f3af7, copied to e2e/zz-old-p11.spec.ts) is run as well (E-15).
# (The earlier reviews' mutant-runs.sh.)
# Usage: mutant-runs.sh <build worktree> <run worktree> <output dir> <scratch dir> <probes dir> [mutant names...]
set -u
BW=$1; WT=$2; OUT=$3; SCR=$4; PROBES=$5; shift 5
NAMES=${*:-$(python3 "$PROBES/mutants-r3.py" list | cut -f1)}
mkdir -p "$OUT/diffs" "$SCR"
(cd "$WT" && git show 81f3af7:e2e/composer-interaction-readiness.spec.ts > e2e/zz-old-p11.spec.ts)
tally () { echo "   $1: exit $2; $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' "$3" | tr -s ' ' | tr '\n' ';') failed: $(grep -E '^\s+✘' "$3" | sed -E 's/.*\[(composer-experimental[^]]*)\].*› ((P|K|A|S|U)[0-9a-z]*( touch)? ?[0-9x]*).*/\2@\1/' | sort | uniq -c | tr -s ' ' | tr '\n' ',')" | tee -a "$OUT/progress.txt"; }
for m in $NAMES; do
  grep_for=$(python3 "$PROBES/mutants-r3.py" list | awk -F'\t' -v m="$m" '$1==m{print $3}')
  echo "== $m: $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
  cd "$BW"
  python3 "$PROBES/mutants-r3.py" diff "$m" "$BW" > "$OUT/diffs/$m.diff"
  python3 "$PROBES/mutants-r3.py" apply "$m" "$BW"
  rm -rf apps/composer/out-experimental
  (cd apps/composer && NEXT_PUBLIC_COMPOSER_EXPERIMENTAL=1 COMPOSER_OUT_DIR=out-experimental npx next build 2>&1 | grep -E "rror|Compiled|Failed" | head -5 | sed "s/^/   build $m: /") | tee -a "$OUT/mutant-builds.txt"
  git checkout -q -- apps/composer/experimental
  if [ ! -f apps/composer/out-experimental/index.html ]; then echo "   NOT BUILT" | tee -a "$OUT/progress.txt"; continue; fi
  rm -rf "$WT/apps/composer/out-mutant" && mv apps/composer/out-experimental "$WT/apps/composer/out-mutant"
  echo "   source restored: $(git status --short apps/composer/experimental | wc -l) changed files" | tee -a "$OUT/progress.txt"
  cd "$WT"
  env REVIEW_PORT=3317 REVIEW_JSON="$SCR/$m.json" REVIEW_RESULTS="$SCR/results-$m" REVIEW_OUT_DIR=out-mutant REVIEW_ONLY=composer-interaction-readiness.spec.ts REVIEW_WORKERS=2 npx playwright test -c zz-review.playwright.config.ts --trace off -g "$grep_for" > "$OUT/spec-$m.txt" 2>&1
  tally "the head's tests ($grep_for)" $? "$OUT/spec-$m.txt"
  case "$m" in m0-*|p4-*|p4a-*)
    env REVIEW_PORT=3317 REVIEW_JSON="$SCR/$m-old.json" REVIEW_RESULTS="$SCR/results-$m-old" REVIEW_OUT_DIR=out-mutant REVIEW_ONLY=none REVIEW_EXTRA=zz-old-p11.spec.ts REVIEW_WORKERS=2 npx playwright test -c zz-review.playwright.config.ts --trace off -g "P11 " > "$OUT/old-p11-$m.txt" 2>&1
    tally "P11 as first written (81f3af7)" $? "$OUT/old-p11-$m.txt";;
  esac
done
rm -rf "$WT/apps/composer/out-mutant" "$WT/e2e/zz-old-p11.spec.ts"
echo "done $(date -u +%H:%M:%S) UTC; build worktree: $(cd "$BW" && git status --short | grep -v '^??' | wc -l) tracked files changed; run worktree: $(cd "$WT" && git status --short | grep -v '^??' | wc -l)" | tee -a "$OUT/progress.txt"
