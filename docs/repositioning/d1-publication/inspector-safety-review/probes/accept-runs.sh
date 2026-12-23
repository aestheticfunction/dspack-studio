#!/usr/bin/env bash
# Inspector Safety acceptance review: one labelled run of the reviewer's probe (zz-accept-is.spec.ts).
# Usage: accept-runs.sh <worktree at the head, artifacts placed> <review dir> <scratch dir> <label> [VAR=value ...] [-- playwright args]
# VAR: ACCEPT_PART, ACCEPT_ROUTES, ACCEPT_SIZES, ACCEPT_STEP, REVIEW_OUT_DIR, REVIEW_PROJECT, REVIEW_WORKERS, REVIEW_PORT.
set -u
WT=$1; D=$2; SCR=$3; label=$4; shift 4
envs=(); while [ $# -gt 0 ] && [ "$1" != "--" ]; do envs+=("$1"); shift; done; [ $# -gt 0 ] && shift
cd "$WT"; mkdir -p "$SCR" "$D/outputs/accept"
Q=$D/outputs/accept/progress.txt
echo "$(date -u +%H:%M:%S) UTC: $label [${envs[*]}] probe sha256 $(sha256sum e2e/zz-accept-is.spec.ts | cut -c1-16)" >> "$Q"
rm -f "$D/outputs/accept/$label-observations.jsonl"
env REVIEW_SCRATCH="$SCR/pw-$label" REVIEW_PORT=3340 REVIEW_WORKERS=2 REVIEW_ONLY=none REVIEW_EXTRA=zz-accept-is.spec.ts ACCEPT_OBS="$D/outputs/accept/$label-observations.jsonl" REVIEW_JSON="$SCR/$label.json" REVIEW_RESULTS="$SCR/results-$label" "${envs[@]}" npx playwright test -c zz-review.playwright.config.ts --trace off "$@" 2>&1 | sed 's/\x1b\[[0-9;]*m//g' > "$D/outputs/accept/$label.txt"
echo "   $(date -u +%H:%M:%S) UTC: $label exit ${PIPESTATUS[0]}; $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' "$D/outputs/accept/$label.txt" | tr -s ' ' | tr '\n' ';')" >> "$Q"
