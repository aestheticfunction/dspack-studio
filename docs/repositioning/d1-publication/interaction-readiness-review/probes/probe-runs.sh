#!/usr/bin/env bash
# Interaction-readiness review: this review's own probe (zz-review-ir.spec.ts), at the head's artifact and at the
# artifact built from main, through zz-review.playwright.config.ts on its own port. The parts whose result depends on
# timing (A1) are run separately, with nothing else running (probe-timing.sh).
# Usage: probe-runs.sh <worktree at the head, artifacts built, out-base in place> <output dir> <scratch dir>
set -u
WT=$1; OUT=$2; SCR=$3
cd "$WT"
mkdir -p "$OUT"
run () { # label, then env assignments and playwright arguments
  local label=$1; shift
  echo "== $label: $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
  rm -f "$OUT/$label-observations.jsonl"
  env REVIEW_PORT=3316 REVIEW_WORKERS=2 REVIEW_ONLY=none REVIEW_EXTRA=zz-review-ir.spec.ts REVIEW_OBS="$OUT/$label-observations.jsonl" REVIEW_JSON="$SCR/$label.json" REVIEW_RESULTS="$SCR/results-$label" "$@" > "$OUT/$label.txt" 2>&1
  echo "   exit $?; $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' "$OUT/$label.txt" | tr -s ' ' | tr '\n' ';')" | tee -a "$OUT/progress.txt"
}
PW="npx playwright test -c zz-review.playwright.config.ts --trace off"
PARTS=Q1,Q2,Q3,Q4,R1,R2,R3,A2,A3
# 1. The head, both A2UI versions, with this review's assertions on.
run probe-at-head REVIEW_ASSERT=1 REVIEW_PART=$PARTS $PW
# 2. The head: the pairwise search, A2UI 0.9.1.
run probe-pairs-at-head REVIEW_PROJECT=composer-experimental REVIEW_PART=Q5 $PW
# 3. The artifact built from main 697aa66: the same parts, observed only.
run probe-at-base REVIEW_OUT_DIR=out-base REVIEW_PART=$PARTS $PW
# 4. The same artifact: the pairwise search at I4's two widths, A2UI 0.9.1.
run probe-pairs-at-base REVIEW_OUT_DIR=out-base REVIEW_PROJECT=composer-experimental REVIEW_PART=Q5 $PW -g "Q5 (360x800|390x844)"
echo "done $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
