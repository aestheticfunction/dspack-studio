#!/usr/bin/env bash
# Interaction-readiness corrections review: the candidate's own spec (composer-interaction-readiness.spec.ts as at the
# revised head), both A2UI versions:
# 1. against 143e516's artifact (failing first for P6 and P7; everything else must pass as before);
# 2. against the revised head's artifact, once; 3. the same three times over (--repeat-each 3).
# Usage: candidate-spec-runs.sh <worktree at the revised head; out-143 in place> <output dir> <scratch dir>
set -u
WT=$1; OUT=$2; SCR=$3
cd "$WT"; mkdir -p "$OUT" "$SCR"
run () { local label=$1; shift
  echo "== $label: $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
  env REVIEW_PORT=3319 REVIEW_WORKERS=2 REVIEW_ONLY=composer-interaction-readiness.spec.ts REVIEW_JSON="$SCR/$label.json" REVIEW_RESULTS="$SCR/results-$label" "$@" > "$OUT/$label.txt" 2>&1
  echo "   exit $?; $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' "$OUT/$label.txt" | tr -s ' ' | tr '\n' ';') failed: $(grep -E '^\s+✘' "$OUT/$label.txt" | sed -E 's/.*\[(composer-experimental[^]]*)\].*› ((P|K|A|S|U)[0-9a-z]* [0-9x]*).*/\2@\1/' | sed 's/composer-experimental-a2ui-1.0/1.0/; s/composer-experimental/0.9.1/' | sort | uniq -c | tr -s ' ' | tr '\n' ',')" | tee -a "$OUT/progress.txt"
}
PW="npx playwright test -c zz-review.playwright.config.ts --trace off"
echo "worktree at $(git rev-parse HEAD); spec blob $(git hash-object e2e/composer-interaction-readiness.spec.ts) (at the revised head: $(git rev-parse HEAD:e2e/composer-interaction-readiness.spec.ts))" | tee -a "$OUT/progress.txt"
run candidate-spec-at-143e516-artifact REVIEW_OUT_DIR=out-143 $PW
run candidate-spec-at-revised-head $PW
run candidate-spec-at-revised-head-x3 $PW --repeat-each 3
echo "done $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
