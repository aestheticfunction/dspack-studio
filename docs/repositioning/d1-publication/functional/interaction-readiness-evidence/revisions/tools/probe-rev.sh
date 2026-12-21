#!/usr/bin/env bash
# Targeted revisions (TR1-AC4): the independent review's own probe (zz-review-ir.spec.ts and its configuration, copied
# unedited from interaction-readiness-review/probes/ for the run, not committed), parts Q1 and Q5, at the revised head's
# experimental artifact, at 143e516's and at 91315e9's (main's code), each served from its own directory.
# Usage: probe-rev.sh <output dir>
set -u
cd /home/user/dspack-studio
OUT=$1; SCR=/tmp/claude-0/s/888723837667/scratchpad/pw-review
mkdir -p "$OUT" "$SCR"
run () { # label, then env assignments and playwright arguments
  local label=$1; shift
  echo "== $label: $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
  rm -f "$OUT/$label-observations.jsonl"
  env REVIEW_SCRATCH="$SCR" REVIEW_PORT=3316 REVIEW_WORKERS=3 REVIEW_ONLY=none REVIEW_EXTRA=zz-review-ir.spec.ts REVIEW_OBS="$OUT/$label-observations.jsonl" REVIEW_JSON="$SCR/$label.json" REVIEW_RESULTS="$SCR/results-$label" "$@" > "$OUT/$label.txt" 2>&1
  echo "   exit $?; $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' "$OUT/$label.txt" | tr -s ' ' | tr '\n' ';')" | tee -a "$OUT/progress.txt"
}
PW="npx playwright test -c zz-review.playwright.config.ts --trace off"
# 1. Q1 at the revised head, both A2UI versions, with the review's assertion on (no stop under a sticky bar).
run q1-at-revised-head REVIEW_ASSERT=1 REVIEW_PART=Q1 $PW -g "Q1 "
# 2. Q1 at 143e516 and at main's code, observed only.
run q1-at-143e516 REVIEW_OUT_DIR=out-r143 REVIEW_PART=Q1 $PW -g "Q1 "
run q1-at-base REVIEW_OUT_DIR=out-rbase REVIEW_PART=Q1 $PW -g "Q1 "
# 3. Q5 at its four sizes, A2UI 0.9.1, at the revised head and at 143e516; at main's code at I4's two widths, as the review.
run q5-at-revised-head REVIEW_PROJECT=composer-experimental REVIEW_PART=Q5 $PW -g "Q5 "
run q5-at-143e516 REVIEW_OUT_DIR=out-r143 REVIEW_PROJECT=composer-experimental REVIEW_PART=Q5 $PW -g "Q5 "
run q5-at-base REVIEW_OUT_DIR=out-rbase REVIEW_PROJECT=composer-experimental REVIEW_PART=Q5 $PW -g "Q5 (360x800|390x844)"
echo "done $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
