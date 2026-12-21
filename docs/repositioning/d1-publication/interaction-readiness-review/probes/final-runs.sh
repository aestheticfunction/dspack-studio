#!/usr/bin/env bash
# Interaction-readiness review: the last runs, one after another with nothing else running, after timing-runs.sh ends.
#   1. This review's probe as published (zz-review-ir.spec.ts), every part but the timed A1 and the pairwise Q5, at the
#      head's artifact with its assertions on, and at the artifact built from main, observed only.
#   2. The complete experimental suite at the head (full-experimental.sh).
#   3. Composer's unit suite at the head, alone (the run in unit-regression.sh was made while two browser jobs ran).
# Usage: final-runs.sh <worktree at the head, artifacts built, out-base in place> <review dir> <scratch dir> <worktree for units>
set -u
WT=$1; R=$2; SCR=$3; UNIT=$4
while ! grep -q '^done' "$R/outputs/rl/progress.txt"; do sleep 10; done
OUT=$R/outputs/probe
cd "$WT"
run () { # label, then env assignments and playwright arguments
  local label=$1; shift
  echo "== $label: $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
  rm -f "$OUT/$label-observations.jsonl"
  env REVIEW_PORT=3316 REVIEW_WORKERS=2 REVIEW_ONLY=none REVIEW_EXTRA=zz-review-ir.spec.ts REVIEW_OBS="$OUT/$label-observations.jsonl" REVIEW_JSON="$SCR/$label.json" REVIEW_RESULTS="$SCR/results-$label" "$@" > "$OUT/$label.txt" 2>&1
  echo "   exit $?; $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' "$OUT/$label.txt" | tr -s ' ' | tr '\n' ';')" | tee -a "$OUT/progress.txt"
}
PW="npx playwright test -c zz-review.playwright.config.ts --trace off"
PARTS=Q1,Q2,Q3,Q4,R1,R2,R3,A2,A3
run probe-as-published-at-head REVIEW_ASSERT=1 REVIEW_PART=$PARTS $PW
run probe-as-published-at-base REVIEW_OUT_DIR=out-base REVIEW_PART=$PARTS $PW
echo "done $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
bash "$R/probes/full-experimental.sh" "$WT" "$R/outputs/regression" "$SCR"
cd "$UNIT/apps/composer"
{
  echo "Composer's unit suite at $(git rev-parse HEAD), alone; $(date -u +%H:%M:%S) UTC"
  npx vitest run 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | grep -E "Test Files|      Tests |FAIL|failed|×" | cut -c1-240
  echo "exit: ${PIPESTATUS[0]}; worktree: $(git status --porcelain | wc -l) changed or untracked files; $(date -u +%H:%M:%S) UTC"
} > "$R/outputs/regression/composer-units-alone-at-head.txt" 2>&1
echo "all done $(date -u +%H:%M:%S) UTC" >> "$R/outputs/regression/progress.txt"
