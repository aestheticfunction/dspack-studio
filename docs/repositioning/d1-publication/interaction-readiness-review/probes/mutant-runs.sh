#!/usr/bin/env bash
# Interaction-readiness review: each mutant of mutants.py applied to the head's source in a second worktree at the
# head (the build worktree), the experimental artifact built there (the application's build only writes to its own
# three directories), the source restored from git, the artifact moved to apps/composer/out-mutant of the worktree the
# tests run from (whose own out-experimental, the head's, is never touched), and the candidate's tests of the mutant's
# area run against it (A2UI 0.9.1; m0, the unchanged control, runs the whole spec at both versions). Records each
# diff, each build's result and each run.
# Usage: mutant-runs.sh <build worktree at the head> <run worktree at the head> <output dir> <scratch dir> <probes dir> [mutant names...]
set -u
BW=$1; WT=$2; OUT=$3; SCR=$4; PROBES=$5; shift 5
NAMES=${*:-$(python3 "$PROBES/mutants.py" list | cut -f1)}
mkdir -p "$OUT/diffs"
for m in $NAMES; do
  grep_for=$(python3 "$PROBES/mutants.py" list | awk -F'\t' -v m="$m" '$1==m{print $3}')
  echo "== $m: $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
  cd "$BW"
  python3 "$PROBES/mutants.py" diff "$m" "$BW" > "$OUT/diffs/$m.diff"
  python3 "$PROBES/mutants.py" apply "$m" "$BW"
  rm -rf apps/composer/out-experimental
  (cd apps/composer && NEXT_PUBLIC_COMPOSER_EXPERIMENTAL=1 COMPOSER_OUT_DIR=out-experimental npx next build 2>&1 | grep -E "rror|Compiled|Failed" | head -5 | sed "s/^/   build $m: /") | tee -a "$OUT/mutant-builds.txt"
  git checkout -q -- apps/composer/experimental
  if [ ! -f apps/composer/out-experimental/index.html ]; then echo "   NOT BUILT" | tee -a "$OUT/progress.txt"; continue; fi
  rm -rf "$WT/apps/composer/out-mutant" && mv apps/composer/out-experimental "$WT/apps/composer/out-mutant"
  echo "   source restored: $(git status --short apps/composer/experimental | wc -l) changed files" | tee -a "$OUT/progress.txt"
  cd "$WT"
  if [ -n "$grep_for" ]; then
    env REVIEW_JSON="$SCR/$m.json" REVIEW_RESULTS="$SCR/results-$m" REVIEW_OUT_DIR=out-mutant REVIEW_ONLY=composer-interaction-readiness.spec.ts REVIEW_PROJECT=composer-experimental REVIEW_WORKERS=2 npx playwright test -c zz-review.playwright.config.ts --trace off -g "$grep_for" > "$OUT/spec-$m.txt" 2>&1
  else
    env REVIEW_JSON="$SCR/$m.json" REVIEW_RESULTS="$SCR/results-$m" REVIEW_OUT_DIR=out-mutant REVIEW_ONLY=composer-interaction-readiness.spec.ts REVIEW_WORKERS=2 npx playwright test -c zz-review.playwright.config.ts --trace off > "$OUT/spec-$m.txt" 2>&1
  fi
  echo "   exit $?; $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' "$OUT/spec-$m.txt" | tr -s ' ' | tr '\n' ';') failed: $(grep -E '^\s+✘' "$OUT/spec-$m.txt" | sed -E 's/.*› ([A-Z][0-9]+ [^ ]+).*/\1/' | sort -u | tr '\n' ',')" | tee -a "$OUT/progress.txt"
done
rm -rf "$WT/apps/composer/out-mutant"
echo "done $(date -u +%H:%M:%S) UTC; build worktree: $(cd "$BW" && git status --short | grep -v '^??' | wc -l) tracked files changed; run worktree: $(cd "$WT" && git status --short | grep -v '^??' | wc -l)" | tee -a "$OUT/progress.txt"
