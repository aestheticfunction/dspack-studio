#!/usr/bin/env bash
# Interaction-readiness review: the runs whose result depends on timing, one after another with nothing else running.
#   1. RU-RL-1a (probe part A1): Finish restoring after a returned refusal, pressed again and again, at the head's
#      artifact and at the artifact built from main; both design systems, both A2UI versions, two workers as in CI.
#   2. The V5 drawing budget (e2e/composer-v5-drawing.spec.ts, unchanged, limits strip 1.35 and overview 2.1): the
#      artifact built from main and the head's, alternately, four times each, one worker.
# Usage: timing-runs.sh <worktree at the head, artifacts built, out-base in place> <output dir> <scratch dir> [N at head] [N at base]
set -u
WT=$1; OUT=$2; SCR=$3; NH=${4:-200}; NB=${5:-100}
cd "$WT"; mkdir -p "$OUT"
PW="npx playwright test -c zz-review.playwright.config.ts --trace off"
a1 () { # label, out dir, N
  echo "== $1: $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
  rm -f "$OUT/$1-observations.jsonl"
  env REVIEW_PORT=3316 REVIEW_OUT_DIR=$2 REVIEW_N=$3 REVIEW_PART=A1 REVIEW_ONLY=none REVIEW_EXTRA=zz-review-ir.spec.ts REVIEW_OBS="$OUT/$1-observations.jsonl" REVIEW_JSON="$SCR/$1.json" REVIEW_RESULTS="$SCR/results-$1" $PW > "$OUT/$1.txt" 2>&1
  echo "   exit $?; $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' "$OUT/$1.txt" | tr -s ' ' | tr '\n' ';')" | tee -a "$OUT/progress.txt"
}
a1 rl1a-at-head out-experimental "$NH"
a1 rl1a-at-base out-base "$NB"
echo "== V5 budget, base and head alternately: $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
: > "$OUT/v5-budget-base-and-head.txt"
for i in 1 2 3 4; do
  for which in base head; do
    dir=out-experimental; [ $which = base ] && dir=out-base
    line=$(env REVIEW_PORT=3316 REVIEW_OUT_DIR=$dir REVIEW_WORKERS=1 REVIEW_PROJECT=composer-experimental REVIEW_ONLY=composer-v5-drawing.spec.ts REVIEW_JSON="$SCR/v5-$which-$i.json" REVIEW_RESULTS="$SCR/results-v5" $PW -g "the budget for long journeys" 2>&1 | grep -E "V5 budget:|passed|failed" | tr '\n' ' ')
    echo "$which $i: $line" >> "$OUT/v5-budget-base-and-head.txt"
  done
done
echo "done $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
