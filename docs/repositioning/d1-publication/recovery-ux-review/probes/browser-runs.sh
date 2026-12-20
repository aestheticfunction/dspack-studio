#!/usr/bin/env bash
# Recovery UX review: the browser runs, one after another, through zz-review.playwright.config.ts.
# Usage: browser-runs.sh <worktree at the head, with head artifacts built> <artifact dir> <output dir> <scratch dir>
# Expects in the worktree: zz-review.playwright.config.ts at the root and zz-review-recovery-ux.spec.ts in e2e/.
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
# 1. This review's probe, at the head's artifact, both A2UI versions and both design systems.
rm -f "$OUT/probe-observations.jsonl"
run probe-at-head REVIEW_ONLY=none REVIEW_EXTRA=zz-review-recovery-ux.spec.ts REVIEW_OBS="$OUT/probe-observations.jsonl" REVIEW_N=25 REVIEW_SHOTS="$SCR/shots" $PW
# 2. The candidate's spec at the head's artifact, three times.
run candidate-spec-at-head-x3 REVIEW_ONLY=composer-recovery-ux.spec.ts $PW --repeat-each 3
# 3. Failing first: the candidate's spec as at the head (F4 included), and as first committed (35e6319), against the
#    artifact built from main 0f6dd7b.
rm -rf apps/composer/out-base && cp -r "$A/base-experimental" apps/composer/out-base
git show 35e6319:e2e/composer-recovery-ux.spec.ts > e2e/zz-review-ff-35e6319.spec.ts
run candidate-spec-at-base-artifact REVIEW_OUT_DIR=out-base REVIEW_ONLY=composer-recovery-ux.spec.ts $PW
run candidate-spec-35e6319-at-base-artifact REVIEW_OUT_DIR=out-base REVIEW_ONLY=none REVIEW_EXTRA=zz-review-ff-35e6319.spec.ts $PW
rm -f e2e/zz-review-ff-35e6319.spec.ts
echo "done $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
