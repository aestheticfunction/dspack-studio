#!/usr/bin/env bash
# Recovery UX review: the remaining browser runs, gathered here from the queue they were run from, with the same
# commands: E-6's first order (M10) measured with P5 and against the candidate's spec five times; P5 at the head again
# with each lost press's index, in both orders of the series; this review's whole probe against the silent-retry mutant.
# Usage: extra-runs.sh <worktree at the head, review files in place> <directory of out-<name> mutant artifacts> <outputs dir> <scratch dir>
set -u
WT=$1; M=$2; O=$3; SCR=$4
cd "$WT"; mkdir -p "$O/controls" "$O/rl" "$SCR"
PW="npx playwright test -c zz-review.playwright.config.ts --trace off"
tot () { grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' "$1" | tr -s ' ' | tr '\n' ';'; }
# 1. E-6's first order
rm -rf apps/composer/out-m10 && cp -r "$M/out-m10-e6-original-order" apps/composer/out-m10
echo "== p5-at-m10-e6-original-order (100 presses each way): $(date -u +%H:%M:%S) UTC" | tee -a "$O/controls/progress.txt"
rm -f "$O/controls/p5-at-m10-e6-original-order-observations.jsonl"
env REVIEW_PORT=3319 REVIEW_OUT_DIR=out-m10 REVIEW_ONLY=none REVIEW_EXTRA=zz-review-recovery-ux.spec.ts REVIEW_N=100 REVIEW_OBS="$O/controls/p5-at-m10-e6-original-order-observations.jsonl" REVIEW_JSON="$SCR/p5-m10.json" REVIEW_RESULTS="$SCR/results-p5-m10" $PW -g "P5 " > "$O/controls/p5-at-m10-e6-original-order.txt" 2>&1
echo "   exit $?; $(tot "$O/controls/p5-at-m10-e6-original-order.txt")" | tee -a "$O/controls/progress.txt"
echo "== spec-x5-at-m10-e6-original-order: $(date -u +%H:%M:%S) UTC" | tee -a "$O/controls/progress.txt"
env REVIEW_PORT=3319 REVIEW_OUT_DIR=out-m10 REVIEW_ONLY=composer-recovery-ux.spec.ts REVIEW_JSON="$SCR/spec-x5-m10.json" REVIEW_RESULTS="$SCR/results-spec-x5-m10" $PW --repeat-each 5 > "$O/controls/spec-x5-at-m10-e6-original-order.txt" 2>&1
echo "   exit $?; $(tot "$O/controls/spec-x5-at-m10-e6-original-order.txt")" | tee -a "$O/controls/progress.txt"
rm -rf apps/composer/out-m10
# 2. P5 at the head with indices, both orders
for order in enter-first click-first; do
  label=p5-at-head-$order-with-indices; rm -f "$O/rl/$label-observations.jsonl"
  echo "== $label: $(date -u +%H:%M:%S) UTC" | tee -a "$O/rl/progress.txt"
  env REVIEW_PORT=3317 REVIEW_P5_ORDER=$order REVIEW_OUT_DIR=out-experimental REVIEW_ONLY=none REVIEW_EXTRA=zz-review-recovery-ux.spec.ts REVIEW_N=100 REVIEW_OBS="$O/rl/$label-observations.jsonl" REVIEW_JSON="$SCR/$label.json" REVIEW_RESULTS="$SCR/results-$label" $PW -g "P5 " > "$O/rl/$label.txt" 2>&1
  echo "   exit $?; $(tot "$O/rl/$label.txt")" | tee -a "$O/rl/progress.txt"
done
# 3. the whole probe against the silent-retry mutant: mutant-runs.sh <worktree> <mutants> <outputs>/controls <scratch> probe m12-finish-catch-retries
