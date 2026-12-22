#!/usr/bin/env bash
# Interaction-readiness review: the candidate's spec, one run after another, through zz-review.playwright.config.ts.
# Usage: browser-runs.sh <worktree at the head, with head artifacts built> <artifact dir> <output dir> <scratch dir>
# Expects in the worktree: zz-review.playwright.config.ts at the root.
set -u
WT=$1; A=$2; OUT=$3; SCR=$4
cd "$WT"
run () { # label, then env assignments and playwright arguments
  local label=$1; shift
  echo "== $label: $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
  env REVIEW_JSON="$SCR/$label.json" REVIEW_RESULTS="$SCR/results-$label" "$@" > "$OUT/$label.txt" 2>&1
  echo "   exit $?; $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' "$OUT/$label.txt" | tr -s ' ' | tr '\n' ';')" | tee -a "$OUT/progress.txt"
}
PW="npx playwright test -c zz-review.playwright.config.ts --trace off"
SPEC=composer-interaction-readiness.spec.ts
# 1. Failing first: the candidate's spec as at the head, against the artifact built from main 697aa66.
rm -rf apps/composer/out-base && cp -r "$A/base-experimental" apps/composer/out-base
rm -f "$OUT/candidate-spec-at-base-observations.jsonl"
run candidate-spec-at-base-artifact REVIEW_OUT_DIR=out-base REVIEW_ONLY=$SPEC IR_OBS="$OUT/candidate-spec-at-base-observations.jsonl" $PW
# 2. The same spec as first committed (e593fc7, 29 tests) against the same artifact.
git show e593fc7:e2e/$SPEC > e2e/zz-review-ff-e593fc7.spec.ts
run candidate-spec-e593fc7-at-base-artifact REVIEW_OUT_DIR=out-base REVIEW_ONLY=none REVIEW_EXTRA=zz-review-ff-e593fc7.spec.ts $PW
rm -f e2e/zz-review-ff-e593fc7.spec.ts
# 3. The candidate's spec at the head's artifact: once with its observations, then three times over.
rm -f "$OUT/candidate-spec-at-head-observations.jsonl"
run candidate-spec-at-head REVIEW_ONLY=$SPEC IR_OBS="$OUT/candidate-spec-at-head-observations.jsonl" $PW
run candidate-spec-at-head-x3 REVIEW_ONLY=$SPEC $PW --repeat-each 3
echo "done $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
