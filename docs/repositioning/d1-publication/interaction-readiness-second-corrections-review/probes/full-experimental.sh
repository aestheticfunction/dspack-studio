#!/usr/bin/env bash
# Interaction-readiness second corrections review (the Recovery UX review's script): the complete experimental suite at the head's artifact (both A2UI versions), once, through the wrapper.
# Usage: full-experimental.sh <worktree at the head, artifact built, wrapper in place> <output dir> <scratch dir>
set -u
WT=$1; OUT=$2; SCR=$3
cd "$WT"; mkdir -p "$OUT" "$SCR"
echo "== complete experimental suite at $(git rev-parse HEAD): $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
env REVIEW_PORT=3318 REVIEW_OUT_DIR=out-experimental REVIEW_JSON="$SCR/full-experimental.json" REVIEW_RESULTS="$SCR/results-full" npx playwright test -c zz-review.playwright.config.ts --trace off > "$OUT/experimental-complete-at-head.txt" 2>&1
echo "   exit $?; $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' "$OUT/experimental-complete-at-head.txt" | tr -s ' ' | tr '\n' ';'); done $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
