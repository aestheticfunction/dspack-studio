#!/usr/bin/env bash
# Recovery UX review: RU-RL-1a measured. P5 of zz-review-recovery-ux.spec.ts, REVIEW_N presses each way, at the head's
# artifact (both paths) and at the artifact built from main (the existing path alone: the corrected one is not there).
# Usage: rl-1a-runs.sh <worktree at the head, review files in place> <base experimental artifact> <output dir> <scratch dir> <presses>
set -u
WT=$1; BASEART=$2; OUT=$3; SCR=$4; N=$5
cd "$WT"; mkdir -p "$OUT" "$SCR"
rm -rf apps/composer/out-base && cp -r "$BASEART" apps/composer/out-base
for at in head base; do
  label="p5-at-$at"; rm -f "$OUT/$label-observations.jsonl"
  echo "== $label: $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
  if [ $at = head ]; then extra=(REVIEW_OUT_DIR=out-experimental); else extra=(REVIEW_OUT_DIR=out-base REVIEW_P5=existing); fi
  env REVIEW_PORT=3317 "${extra[@]}" REVIEW_ONLY=none REVIEW_EXTRA=zz-review-recovery-ux.spec.ts REVIEW_N=$N REVIEW_OBS="$OUT/$label-observations.jsonl" REVIEW_JSON="$SCR/$label.json" REVIEW_RESULTS="$SCR/results-$label" \
    npx playwright test -c zz-review.playwright.config.ts --trace off -g "P5 " > "$OUT/$label.txt" 2>&1
  echo "   exit $?; $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' "$OUT/$label.txt" | tr -s ' ' | tr '\n' ';')" | tee -a "$OUT/progress.txt"
done
echo "done $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
