#!/usr/bin/env bash
# Interaction-readiness corrections review: the runs that are sensitive to load, one after another with nothing else of
# this review running (it first waits for the two search runs to end):
#   1. the candidate's spec against 143e516's artifact, then the revised head's once and three times over;
#   2. the mutants of mutants-tr.py;
#   3. RU-RL-1a (the original probe's part A1) at the revised head, both A2UI versions;
#   4. the V5 drawing budget, 143e516's artifact and the revised head's alternately, three times each, one worker;
#   5. the pointer probe again, alone, five times a case;
#   6. the complete experimental suite; 7. CI's unit and type steps in a worktree of their own.
# Usage: final-runs.sh <run worktree> <build worktree> <unit worktree> <review dir> <scratch dir> [pids to wait for]
set -u
WT=$1; BW=$2; UW=$3; D=$4; SCR=$5; shift 5
for p in "$@"; do while kill -0 "$p" 2>/dev/null; do sleep 20; done; done
P=$D/probes; Q=$D/outputs/queue-progress.txt
say () { echo "$(date -u +%H:%M:%S) UTC: $*" | tee -a "$Q"; }
say "1 candidate spec";   bash $P/candidate-spec-runs.sh "$WT" "$D/outputs/regression" "$SCR"
say "2 mutants";          bash $P/mutant-runs.sh "$BW" "$WT" "$D/outputs/controls" "$SCR" "$P"
say "3 RU-RL-1a, part A1"
cd "$WT"; PW="npx playwright test -c zz-review.playwright.config.ts --trace off"; OUT=$D/outputs/rl; mkdir -p "$OUT"
rm -f "$OUT/rl1a-at-revised-head-observations.jsonl"
env REVIEW_PORT=3316 REVIEW_N=100 REVIEW_PART=A1 REVIEW_ONLY=none REVIEW_EXTRA=zz-review-ir.spec.ts REVIEW_OBS="$OUT/rl1a-at-revised-head-observations.jsonl" REVIEW_JSON="$SCR/rl1a.json" REVIEW_RESULTS="$SCR/results-rl1a" $PW > "$OUT/rl1a-at-revised-head.txt" 2>&1
say "  exit $?; $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' "$OUT/rl1a-at-revised-head.txt" | tr -s ' ' | tr '\n' ';')"
say "4 V5 budget"
: > "$D/outputs/regression/v5-budget-143e516-and-revised-head.txt"
for i in 1 2 3; do
  for which in 143e516 revised; do
    dir=out-experimental; [ $which = 143e516 ] && dir=out-143
    line=$(env REVIEW_PORT=3316 REVIEW_OUT_DIR=$dir REVIEW_WORKERS=1 REVIEW_PROJECT=composer-experimental REVIEW_ONLY=composer-v5-drawing.spec.ts REVIEW_JSON="$SCR/v5-$which-$i.json" REVIEW_RESULTS="$SCR/results-v5" $PW -g "the budget for long journeys" 2>&1 | grep -E "V5 budget:|passed|failed" | tr '\n' ' ')
    echo "$which $i: $line" >> "$D/outputs/regression/v5-budget-143e516-and-revised-head.txt"
  done
done
say "5 pointer probe alone"; bash $P/pointer-runs.sh "$WT" "$D/outputs/i4/alone" "$SCR/alone" 5
say "6 complete experimental suite"; bash $P/full-experimental.sh "$WT" "$D/outputs/regression" "$SCR"
say "7 units and types"; bash $P/unit-regression.sh "$UW" "$D/outputs/regression"
say "all done"
