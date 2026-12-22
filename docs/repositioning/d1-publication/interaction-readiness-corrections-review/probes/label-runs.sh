#!/usr/bin/env bash
# Interaction-readiness corrections review: the pointer probe's supplement (zz-review-tr-label.spec.ts), observed only,
# each case REVIEW_N times, one worker, nothing else running: at the revised head (both A2UI versions), at 143e516's
# artifact and at the artifact built from main (A2UI 0.9.1).
# Usage: label-runs.sh <worktree at the revised head; out-143 and out-base in place> <output dir> <scratch dir> [N]
set -u
WT=$1; OUT=$2; SCR=$3; N=${4:-5}
cd "$WT"; mkdir -p "$OUT" "$SCR"
run () { local label=$1; shift
  echo "== $label: $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/label-progress.txt"
  rm -f "$OUT/$label-observations.jsonl"
  env REVIEW_PORT=3321 REVIEW_WORKERS=1 REVIEW_N=$N REVIEW_ONLY=none REVIEW_EXTRA=zz-review-tr-label.spec.ts REVIEW_OBS="$OUT/$label-observations.jsonl" REVIEW_JSON="$SCR/$label.json" REVIEW_RESULTS="$SCR/results-$label" "$@" > "$OUT/$label.txt" 2>&1
  echo "   exit $?; $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' "$OUT/$label.txt" | tr -s ' ' | tr '\n' ';')" | tee -a "$OUT/label-progress.txt"
}
PW="npx playwright test -c zz-review.playwright.config.ts --trace off"
echo "worktree at $(git rev-parse HEAD); probe sha256 $(sha256sum e2e/zz-review-tr-label.spec.ts | cut -c1-64); N=$N" | tee -a "$OUT/label-progress.txt"
run label-at-revised-head $PW
run label-at-143e516 REVIEW_OUT_DIR=out-143 REVIEW_PROJECT=composer-experimental $PW
run label-at-main REVIEW_OUT_DIR=out-base REVIEW_PROJECT=composer-experimental $PW
echo "done $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/label-progress.txt"
